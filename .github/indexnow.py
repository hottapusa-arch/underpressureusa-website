"""From repo root: python .github/indexnow.py BASE_SHA [--send]."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET

HOST = 'underpressureusa.us'
ROOT = 'https://' + HOST + '/'
KEY = '88d87c8515b5950419d2f6fa4805af48'
ENDPOINT = 'https://api.indexnow.org/indexnow'


def git(*args):
    return subprocess.check_output(['git', *args])


def catalog(ref):
    urls = {}
    for name in ('sitemap.xml', 'kids-sitemap.xml'):
        xml = git('show', f'{ref}:{name}')
        for loc in ET.fromstring(xml).findall('.//{*}loc'):
            url = loc.text
            if not re.fullmatch(re.escape(ROOT) + r'[a-zA-Z0-9_-]*', url):
                raise ValueError(f'Unexpected sitemap URL: {url}')
            urls[(url[len(ROOT):] or 'index') + '.html'] = url
    return urls


def changes(base):
    if not re.fullmatch('[0-9a-f]{7,40}', base) or not int(base, 16):
        raise ValueError('Use the commit SHA immediately before publication')
    before, after = catalog(base), catalog('HEAD')
    changed = set(git('diff', '--no-renames', '--name-only', base, 'HEAD').decode().splitlines())
    urls = {after[p]: p for p in after if p in changed or p not in before}
    for p in before.keys() - after.keys():
        if not Path(p).exists():
            urls[before[p]] = None
    return urls


def restore_email_markup(data):
    """Reverse only Cloudflare's email protection when comparing the live body."""
    def address(match):
        raw = bytes.fromhex(match[1].decode())
        return bytes(byte ^ raw[0] for byte in raw[1:])

    data = re.sub(rb'/cdn-cgi/l/email-protection#([a-fA-F0-9]+)',
                  lambda m: b'mailto:' + address(m), data)
    data = re.sub(rb'<(?:span|a href="/cdn-cgi/l/email-protection") class="__cf_email__" '
                  rb'data-cfemail="([a-fA-F0-9]+)">[^<]*</(?:span|a)>', address, data)
    return re.sub(rb'<script[^>]*src="/cdn-cgi/scripts/[a-f0-9]+/cloudflare-static/email-decode.min.js"></script>', b'', data)


def ready(item):
    url, path = item
    result = subprocess.run(['curl', '-sS', '--max-time', '20', '-w', '%{http_code}', url],
                            capture_output=True)
    if result.returncode:
        return False
    data, status = result.stdout[:-3], result.stdout[-3:]
    if not path:
        return status in (b'301', b'308', b'404', b'410')
    if status != b'200':
        return False
    if path == KEY + '.txt':
        return data.strip() == KEY.encode()
    # Hosting may inject metadata into the HTML head.
    return (b'<body' in data and restore_email_markup(data).split(b'<body', 1)[1] ==
            Path(path).read_bytes().split(b'<body', 1)[1])


def send(urls):
    pending = dict(urls)
    pending[ROOT + KEY + '.txt'] = KEY + '.txt'
    for delay in (0, 10, 20, 40, 60, 90):
        time.sleep(delay)
        with concurrent.futures.ThreadPoolExecutor(5) as pool:
            pending = {url: path for (url, path), ok in
                       zip(pending.items(), pool.map(ready, pending.items())) if not ok}
        if not pending:
            break
        print('Waiting for deployment:', len(pending), flush=True)
    if pending:
        raise RuntimeError(f'Live version unconfirmed: {list(pending)[:5]}')
    payload = json.dumps(dict(host=HOST, key=KEY, urlList=sorted(urls))).encode()
    status = subprocess.check_output([
        'curl', '-sS', '--max-time', '30', '-w', '%{http_code}', '-o', '/dev/null',
        '-H', 'Content-Type: application/json; charset=utf-8', '--data-binary', '@-', ENDPOINT
    ], input=payload).decode()
    print(f'IndexNow HTTP {status}, {len(urls)} URLs')
    if status not in ('200', '202'):
        raise RuntimeError(status)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('--send', action='store_true')
    args = parser.parse_args()
    urls = changes(args.base)
    print(len(urls), 'changed URLs', *sorted(urls)[:10], sep='\n', flush=True)
    if urls and args.send:
        send(urls)
