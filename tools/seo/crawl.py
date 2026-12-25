"""Public HTTP inventory. Never follow third-party links beyond their redirects."""

import collections, concurrent.futures, hashlib, ipaddress, json, re, socket, subprocess
import tempfile, threading, time
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from lxml import etree, html

ROOT = Path(__file__).resolve().parents[2]
BASE = "https://underpressureusa.us"
BOT = "UPUSA-SiteAudit"
locks = collections.defaultdict(lambda: threading.Semaphore(2))


def internal(url):
    return urlsplit(url).hostname in ("underpressureusa.us", "www.underpressureusa.us")


def link(base, raw):
    try:
        u = urlsplit(urljoin(base, raw.strip()))
        if (
            u.scheme not in ("http", "https")
            or not u.hostname
            or u.username
            or u.password
        ):
            return ""
        if u.port not in (None, 80, 443):
            return ""
        if u.query and all(
            k.startswith(("utm_", "fbclid=", "gclid=")) for k in u.query.split("&")
        ):
            u = u._replace(query="")
        return u._replace(
            fragment="", netloc=u.netloc.lower(), path=u.path or "/"
        ).geturl()
    except ValueError:
        return ""


def fetch(url, head=False):
    host = urlsplit(url).hostname
    with locks[host], tempfile.TemporaryDirectory() as tmp:
        try:
            ips = [r[4][0] for r in socket.getaddrinfo(host, None, socket.AF_INET)]
            if not all(
                ipaddress.ip_address(i).is_global
                and not ipaddress.ip_address(i).is_multicast
                for i in ips
            ):
                return 0, {}, b"", "non-public address"
            port = urlsplit(url).port or (443 if url.startswith("https:") else 80)
            path = Path(tmp)
            args = [
                "curl",
                "-q",
                "-gsS",
                "--proto",
                "=http,https",
                "--resolve",
                f"{host}:{port}:{ips[0]}",
                "--max-time",
                "12",
                "--connect-timeout",
                "5",
                "-A",
                BOT,
                "-D",
                str(path / "headers"),
                "-o",
                str(path / "body"),
                "-w",
                "%{http_code}",
            ]
            if head:
                args.append("-I")
            else:
                args += ["--max-filesize", "8388608" if internal(url) else "131072"]
            time.sleep(0.12 if internal(url) else 0.3)
            p = subprocess.run(args + ["--", url], capture_output=True, timeout=16)
            status = int(p.stdout or 0)
            headers = {}
            for line in (path / "headers").read_text(errors="replace").splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    headers[k.lower()] = headers.get(k.lower(), "") + " " + v.strip()
            if p.returncode and not (p.returncode == 63 and status):
                return 0, {}, b"", f"curl {p.returncode}"
            data = (
                (path / "body").read_bytes()
                if not head and (path / "body").exists()
                else b""
            )
            return (
                status,
                {k: v.strip() for k, v in headers.items()},
                data,
                ("size limit" if p.returncode else ""),
            )
        except (OSError, ValueError, subprocess.TimeoutExpired) as e:
            return 0, {}, b"", type(e).__name__


def crawl(out):
    out.mkdir(parents=True, exist_ok=True)
    cache = out / "html"
    cache.mkdir(exist_ok=True)
    robots = RobotFileParser()
    records = {}
    issues = []

    def visit(start):
        url = start
        chain = []
        external = not internal(start)
        for _ in range(10):
            if not url or any(h[0] == url for h in chain):
                return dict(
                    status=0, error="redirect loop or invalid location", chain=chain
                )
            if (
                internal(url)
                and url != BASE + "/robots.txt"
                and not robots.can_fetch(BOT, url)
            ):
                return dict(status=0, error="robots disallowed", chain=chain)
            head = (
                external
                or not internal(url)
                or bool(
                    re.search(
                        r"\.(pdf|jpg|zip|mp4|png|webp)$", urlsplit(url).path, re.I
                    )
                )
            )
            code, h, body, error = fetch(url, head)
            if code in (0, 404, 410, 500, 502, 503, 504) or (
                head and code in (400, 403, 405, 501)
            ):
                code, h, body, error = fetch(url)
            if code in (301, 302, 303, 307, 308):
                chain.append([url, code])
                url = link(url, h["location"]) if h.get("location") else ""
                continue
            r = dict(
                status=code,
                final=url,
                chain=chain,
                error=error,
                mime=h.get("content-type", ""),
                robots=h.get("x-robots-tag", ""),
            )
            if (
                not external
                and internal(url)
                and body
                and code == 200
                and ("html" in r["mime"] or url.endswith((".xml", "robots.txt")))
            ):
                key = hashlib.sha256(start.encode()).hexdigest()
                (cache / key).write_bytes(body)
                r["key"] = key
            return r
        return dict(status=0, error="redirect limit", chain=chain)

    robots.allow_all = True

    def read(url):
        r = records[url] = visit(url)
        if "key" not in r:
            issues.append([url, "unreadable", r["status"]])
            return b""
        return (cache / r["key"]).read_bytes()

    raw = read(BASE + "/robots.txt").decode(errors="replace")
    robots.allow_all = False
    robots.parse(raw.splitlines())
    if raw and "<html" in raw.lower():
        raise RuntimeError("Unexpected HTML at robots.txt")
    if not raw and records[BASE + "/robots.txt"]["status"] != 404:
        raise RuntimeError("Cannot verify robots rules")
    sitemap = []
    maps = set(robots.site_maps() or [])
    for f in ROOT.glob("*sitemap.xml"):
        u = BASE + "/" + f.name
        if u not in maps:
            issues.append([u, "missing robots sitemap declaration"])
        maps.add(u)
    seen = set()
    while maps:
        u = maps.pop()
        if u in seen:
            continue
        if len(seen) > 100:
            raise RuntimeError("Sitemap limit")
        seen.add(u)
        if link(BASE, u) != u or not internal(u):
            issues.append([u, "unexpected sitemap location"])
            continue
        try:
            tree = etree.fromstring(
                read(u), etree.XMLParser(resolve_entities=False, no_network=True)
            )
            kind = etree.QName(tree).localname
            if kind not in ("urlset", "sitemapindex"):
                raise ValueError
            for loc in tree.findall("./*/{*}loc"):
                v = link(u, loc.text or "")
                if (
                    not v
                    or not internal(v)
                    or not (loc.text or "").startswith(BASE + "/")
                ):
                    issues.append([u, "invalid location", loc.text])
                elif kind == "sitemapindex":
                    maps.add(v)
                else:
                    sitemap.append(v)
        except (ValueError, etree.XMLSyntaxError):
            issues.append([u, "invalid XML sitemap"])
    for mapfile in ROOT.glob("*sitemap.xml"):
        expected = {
            x.text
            for x in etree.parse(
                str(mapfile), etree.XMLParser(resolve_entities=False, no_network=True)
            ).findall("./{*}url/{*}loc")
        }
        for missing in expected - set(sitemap):
            issues.append(
                [BASE + "/" + mapfile.name, "repository entry missing live", missing]
            )
    repo = {
        BASE
        + (
            "/"
            if p.name == "index.html" and p.parent == ROOT
            else "/" + str(p.relative_to(ROOT).with_suffix(""))
        )
        for p in ROOT.rglob("*.html")
        if not set(p.relative_to(ROOT).parts) & {".git", "node_modules", "404.html"}
    }
    queue = set(sitemap) | repo | {BASE + "/"}
    if (ROOT / "_redirects").exists():
        for line in (ROOT / "_redirects").read_text().splitlines():
            if line.startswith("/") and "*" not in line:
                queue.add(link(BASE, line.split()[0]))
    outside = set()

    def save():
        (out / "inventory.json").write_text(
            json.dumps(
                dict(
                    repo=sorted(repo),
                    sitemap=sitemap,
                    issues=issues,
                    records=records,
                    external=sorted(outside),
                )
            )
        )

    with concurrent.futures.ThreadPoolExecutor(12) as pool:
        locks["underpressureusa.us"] = threading.Semaphore(7)
        while queue:
            batch = sorted(queue - records.keys())
            queue.clear()
            jobs = {pool.submit(visit, u): u for u in batch}
            for job in concurrent.futures.as_completed(jobs):
                u = jobs[job]
                r = records[u] = job.result()
                if len(records) % 300 == 0:
                    print("Fetched", len(records), flush=True)
                if "key" not in r or "html" not in r["mime"]:
                    continue
                doc = html.fromstring(
                    (cache / r["key"]).read_bytes(),
                    parser=html.HTMLParser(encoding="utf-8"),
                )
                for href in doc.xpath(
                    '//a/@href|//link[@rel="canonical"]/@href|//img/@src'
                ):
                    v = link(r["final"], href)
                    if v and v != BASE + "/cdn-cgi/l/email-protection":
                        (queue if internal(v) else outside).add(v)
                if len(records) + len(queue) > 12000:
                    raise RuntimeError("URL limit, inspect crawl trap")
            save()
        print("External targets", len(outside), flush=True)
        # Mix hosts so one slow publisher cannot occupy every worker.
        hosts = collections.defaultdict(list)
        for u in sorted(outside):
            hosts[urlsplit(u).hostname].append(u)
        jobs = {}
        while hosts:
            for host in list(hosts):
                u = hosts[host].pop()
                jobs[pool.submit(visit, u)] = u
                if not hosts[host]:
                    del hosts[host]
        for job in concurrent.futures.as_completed(jobs):
            records[jobs[job]] = job.result()
            if len(records) % 300 == 0:
                save()
    save()


if __name__ == "__main__":
    import sys

    crawl(Path(sys.argv[1]))
