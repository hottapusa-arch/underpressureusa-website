"""Offline analysis of a crawl snapshot. Only the output directory is written."""

from collections import Counter, defaultdict, deque
from datetime import datetime, timezone
from itertools import combinations
from pathlib import Path
import argparse, hashlib, json, re
from urllib.parse import quote, unquote, urlsplit
from lxml import html
from crawl import BASE, internal, link

TOPICS = {
    "Hot taps": r"hot tap|tapping (sleeve|valve|machine)",
    "Line stops": r"line stop|linestop",
    "Valve inserts": r"insert(ion)? valve|valve insert",
    "Wastewater": r"sewer|wastewater|wet well|lift station|force main",
    "Water infrastructure": r"water|hydrant|pipe|valve|pump|aqueduct",
}
STOP = set(
    "the and a of an to is why it in with does on how what for at or your from when can are under pressure usa".split()
)


def clean(s):
    return " ".join(s.split())


def words(s):
    return re.findall("[a-z0-9]+", s.lower())


def schema_errors(raw):
    try:
        data = json.loads(raw)
    except ValueError:
        return ["invalid JSON"]
    errors = []
    for obj in data if isinstance(data, list) else [data]:
        if not isinstance(obj, dict) or not obj.get("@context"):
            errors.append("missing context or object")
            continue
        graph = obj.get("@graph", [obj])
        if not isinstance(graph, list) or not graph:
            errors.append("invalid graph")
            continue
        for node in graph:
            if not isinstance(node, dict) or not node.get("@type"):
                errors.append("missing type")
                continue
            typ = node["@type"]
            for field in {
                "Article": ["headline"],
                "NewsArticle": ["headline"],
                "FAQPage": ["mainEntity"],
                "BreadcrumbList": ["itemListElement"],
                "VideoObject": ["name", "thumbnailUrl", "uploadDate"],
                "Organization": ["name"],
            }.get(str(typ), []):
                if not node.get(field):
                    errors.append(f"{typ} missing {field}")
    return errors


def depths(edges):
    q = deque([BASE + "/"])
    depth = {BASE + "/": 0}
    while q:
        u = q.popleft()
        for v in edges.get(u, ()):
            if v not in depth:
                depth[v] = depth[u] + 1
                q.append(v)
    return depth


def changes(history, ids):
    old = set(history.get("active", []))
    seen = set(history.get("seen", []))
    return dict(
        active=sorted(ids),
        seen=sorted(seen | ids),
        resolved=sorted(old - ids),
        recurring=sorted((seen - old) & ids),
        new=sorted(ids - seen),
    )


def analyze(folder, signals, history):
    data = json.loads((folder / "inventory.json").read_text())
    rec = data["records"]
    site = set(data["sitemap"])
    repo = set(data["repo"])
    pages = {}
    incoming = defaultdict(set)
    context = defaultdict(set)
    edges = defaultdict(set)
    refs = defaultdict(set)
    fragments = []
    ids = {}
    issues = []
    bodies = {}
    keys = defaultdict(list)
    seen = set()
    query = defaultdict(Counter)
    views = Counter()
    impressions = Counter()

    def final(u):
        return rec.get(u, {}).get("final", u)

    for row in signals.get("queries", []):
        url = final(row["page"])
        query[row["query"].casefold()][url] += row["impressions"]
        impressions[url] += row["impressions"]
    for row in signals.get("ga", []):
        views[final(link(BASE, row["page_path"]))] += row["screen_page_views"]

    def flag(kind, u, detail="", impact=2, confidence=3, effort=1, subject=""):
        uid = hashlib.sha256(json.dumps([kind, u, subject]).encode()).hexdigest()[:16]
        if uid in seen:
            return
        seen.add(uid)
        issues.append(
            dict(
                id=uid,
                kind=kind,
                url=u,
                evidence=detail,
                impact=impact,
                confidence=confidence,
                effort=effort,
            )
        )

    for item in data["issues"]:
        flag("Sitemap or robots error", item[0], item[1:], 3, subject=str(item))
    for u, n in Counter(data["sitemap"]).items():
        if n > 1:
            flag("Repeated sitemap URL", u, n, 1)
    for u in site - repo:
        flag("Sitemap URL without repository page", u, "Check dynamic route", 2, 2)
    for u, r in rec.items():
        if not internal(u):
            continue
        if u in site and r["chain"]:
            flag("Sitemap redirect", u, final(u))
        if u in repo and u not in site and r.get("chain"):
            flag("Repository redirect outside sitemap", u, final(u), 1)
        if (
            r["status"] != 200
            or not internal(final(u))
            or "html" not in r.get("mime", "")
            or "key" not in r
        ):
            if u in site and r["status"] == 200:
                flag("Sitemap response needs review", u, r["mime"], 2, 2)
            continue
        v = final(u)
        if v in pages or (u != v and v in rec and "key" in rec[v]):
            continue
        d = html.fromstring(
            (folder / "html" / r["key"]).read_bytes(),
            parser=html.HTMLParser(encoding="utf-8"),
        )
        ids[v] = set(d.xpath("//@id|//a/@name"))

        def meta(name):
            return d.xpath(
                '//meta[translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")=$name]/@content',
                name=name,
            )

        rules = " ".join([r["robots"]] + meta("robots") + meta("googlebot")).lower()
        excluded = bool(re.search(r"\b(noindex|none)\b", rules))
        cans = d.xpath(
            '//link[translate(@rel,"CANONICAL","canonical")="canonical"]/@href'
        )
        can = link(v, cans[0]) if cans else ""
        title = clean(d.xpath("string(//head/title)"))
        desc = clean(" ".join(meta("description")))
        h1 = [clean(e.text_content()) for e in d.xpath("//h1")]
        topic = next(
            (
                name
                for name, p in TOPICS.items()
                if re.search(p, (title + " " + " ".join(h1)).lower().replace("-", " "))
            ),
            "Other",
        )
        pages[v] = dict(
            title=title,
            description=desc,
            h1=h1,
            topic=topic,
            canonical=can,
            directives=rules,
            eligible=not excluded and can in ("", v),
            sitemap=v in site,
            repository=v in repo,
            query_impressions=impressions[v],
            views=views[v],
        )
        for a in d.xpath("//a[@href]|//img[@src]"):
            raw = a.get("href", a.get("src"))
            dest = link(v, raw)
            if not dest or dest == BASE + "/cdn-cgi/l/email-protection":
                continue
            refs[dest].add(v)
            target = final(dest)
            if a.tag != "a" or not internal(target):
                continue
            frag = unquote(urlsplit(raw).fragment)
            if frag and not frag.startswith(":~:"):
                fragments.append((v, target, frag))
            if (
                target == v
                or "nofollow" in a.get("rel", "")
                or re.search(r"\b(nofollow|none)\b", rules)
            ):
                continue
            edges[v].add(target)
            incoming[target].add(v)
            if a.xpath("ancestor::main|ancestor::article") and not a.xpath(
                "ancestor::nav|ancestor::footer"
            ):
                context[target].add(v)
        if excluded:
            if v in site:
                flag("Noindex in sitemap", v, rules, 3)
            continue
        if "?" in v and can == v.split("?")[0] and len(cans) == 1:
            continue
        if len(cans) != 1 or can != v or not cans[0].startswith("https://"):
            flag("Check canonical", v, cans, 3 if can and v in site and can != v else 2)
        if can and can != v and final(can) != v:
            continue
        if v not in site and "?" not in v:
            flag("Absent from sitemap", v, "Confirm publishing intent", 2, 2)
        if v not in repo and "?" not in v:
            flag("Live only", v, "Check dynamic route or deployment", 1, 2)
        if len(h1) != 1 or not all(h1):
            flag("H1 count or empty", v, h1)
        prev = 0
        for h in d.xpath(
            "//main//*[self::h1 or self::h2 or self::h3 or self::h4 or self::h5 or self::h6]"
        ):
            level = int(h.tag[1])
            if level > prev + 1:
                flag("Heading jump", v, [prev, level, clean(h.text_content())], 1, 2)
            prev = level
        for k, t in [("title", title), ("description", desc)]:
            if (
                len(d.xpath("//head/title") if k == "title" else meta("description"))
                > 1
            ):
                flag("Multiple " + k, v, t)
            if not t:
                flag("Missing " + k, v, "", 3 if k == "title" else 2)
            else:
                keys[k, t.casefold()].append(v)
                if (
                    t.lower()
                    in ("home", "untitled", "page", "under pressure usa", "index")
                    or len(words(t)) < (2 if k == "title" else 6)
                    or len(t) > (100 if k == "title" else 240)
                ):
                    flag("Review specificity of " + k, v, t, 1, 1)
        missing = d.xpath("//img[not(@alt)]/@src")
        if missing:
            flag("Missing alt attribute", v, missing, 1)
        for script in d.xpath('//script[@type="application/ld+json"]'):
            errors = schema_errors(script.text or "")
            if errors:
                flag("JSON-LD review", v, errors, 2, 2)
        for el in d.xpath("//script|//style|//nav|//aside|//footer|//header|//form"):
            el.drop_tree()
        main = (d.xpath("//article") or d.xpath("//main") or [d])[0]
        tokens = words(" ".join(main.xpath(".//p//text()|.//li//text()")))
        if len(tokens) >= 90:
            keys["content", " ".join(tokens)].append(v)
            bodies[v] = set(zip(*(tokens[i:] for i in range(5))))
    for u, r in rec.items():
        code = r["status"]
        sources = sorted(refs[u])
        ext = not internal(u)
        if u == BASE + "/cdn-cgi/l/email-protection":
            continue
        if u in site and (
            r.get("error") == "robots disallowed"
            or re.search(r"\b(noindex|none)\b", r.get("robots", "").lower())
        ):
            flag(
                "Indexing conflict in sitemap", u, r.get("error") or r.get("robots"), 3
            )
        if code in (404, 410):
            flag(
                "External 404/410" if ext else "Internal 404/410",
                u,
                [code, sources],
                2 if ext else 3,
                2 if ext else 3,
            )
        elif code >= 400 or code == 0:
            flag(
                "External unverified" if ext else "Internal unavailable",
                u,
                [code, r["error"], sources],
                1 if ext else 3,
                1 if ext or not code else 2,
                2,
            )
        if not ext and r["chain"] and (sources or len(r["chain"]) > 1):
            flag(
                "Redirect chain" if len(r["chain"]) > 1 else "Linked redirect",
                u,
                [final(u), sources],
                2 if len(r["chain"]) > 1 else 1,
            )
    for v, t, f in fragments:
        if t in ids and f not in ids[t]:
            flag("Check fragment", v, t + "#" + f, 2, 2, subject=t + "#" + f)
    depth = depths(edges)
    topics = defaultdict(Counter)
    for v, p in pages.items():
        same = sum(pages.get(a, {}).get("topic") == p["topic"] for a in context[v])
        p.update(
            depth=depth.get(v),
            incoming=sorted(incoming[v]),
            contextual=len(context[v]),
            same_topic=same,
        )
        if not p["eligible"]:
            continue
        group = topics[p["topic"]]
        group["pages"] += 1
        if not same:
            group["without_same_topic_inlink"] += 1
        if v == BASE + "/":
            continue
        if same == 0 and p["topic"] in list(TOPICS)[:3] and context[v]:
            flag("Topic link opportunity", v, p["topic"], 1, 2)
        if not incoming[v]:
            flag(
                "No incoming HTML link",
                v,
                "Check JS navigation and intended audience",
                3,
                2,
            )
        elif v not in depth:
            flag("Unreachable from home", v, sorted(incoming[v])[:4], 2, 2)
        elif depth[v] > 4:
            flag("Deep page", v, depth[v], 1, 2)
        if not context[v] and p["topic"] != "Other":
            flag("No contextual inlink", v, p["topic"], 1, 2)
    for (kind, _), urls in keys.items():
        if len(urls) > 1:
            flag(
                "Duplicate " + kind,
                min(urls),
                sorted(urls),
                2 if kind != "description" else 1,
                3,
                2,
            )
    titles = {
        u: set(words(p["title"])) - STOP for u, p in pages.items() if p["eligible"]
    }
    for a, b in combinations(sorted(titles), 2):
        x, y = titles[a], titles[b]
        if len(x & y) >= 4 and len(x & y) / len(x | y) >= 0.75:
            flag("Possible shared intent", a, b, 1, 1, 2, b)
        if a in bodies and b in bodies:
            x, y = bodies[a], bodies[b]
            if min(len(x), len(y)) < 0.75 * max(len(x), len(y)):
                continue
            common = len(x & y)
            ratio = common / (len(x) + len(y) - common)
            if 0.75 <= ratio < 1:
                flag("Similar content", a, [b, round(ratio, 3)], 2, 2, 2, b)
    for q, counts in query.items():
        ranked = [(u, n) for u, n in counts.most_common() if n >= 3 and u in pages]
        if len(ranked) > 1:
            flag("Shared Google query", ranked[0][0], [q, ranked], 2, 2, 2, q)
    if set(data["external"]).difference(rec):
        raise ValueError("External checks still running")
    delta = changes(history, seen)
    labels = history.get("labels", {})
    labels.update({f["id"]: [f["kind"], f["url"]] for f in issues})
    delta["labels"] = labels
    delta["runs"] = (
        history.get("runs", [])
        + [
            dict(
                date=datetime.now(timezone.utc).isoformat(),
                pages=len(pages),
                counts=Counter(f["kind"] for f in issues),
            )
        ]
    )[-53:]
    for f in issues:
        p = pages.get(f["url"], {})
        boost = (p.get("topic") in list(TOPICS)[:3]) + bool(
            p.get("query_impressions") or p.get("views")
        )
        f["rank"] = f["impact"] * f["confidence"] * 3 - f["effort"] + boost
        if f["kind"] == "Linked redirect" and len(f["evidence"][1]) >= 100:
            f["effort"] = 3
            f["rank"] = 11
    issues.sort(key=lambda f: (-f["rank"], f["kind"], f["url"]))
    return dict(
        date=datetime.now(timezone.utc).isoformat(),
        period=signals.get("period"),
        pages=pages,
        topics=topics,
        findings=issues,
        history=delta,
        inventory=data,
    )


def markdown(result):
    pages = result["pages"]
    findings = result["findings"]
    inv = result["inventory"]
    delta = result["history"]
    counts = Counter(f["kind"] for f in findings)
    coverage = set(inv["sitemap"])
    healthy = sum(
        inv["records"].get(u, {}).get("status") == 200
        and pages.get(u, {}).get("eligible", False)
        for u in coverage
    )
    lines = [
        "# UPUSA weekly search audit",
        result["date"][:10] + " UTC",
        f"**{len(pages)} live HTML pages** · {len(inv['repo'])} repository routes · {len(inv['sitemap'])} sitemap entries · {len(inv['external'])} external targets",
        f"**{healthy} of {len(coverage)} unique sitemap URLs** returned 200 with no observed indexability conflict. Parameter views and previews can increase the live HTML count.",
        "Analytics period — "
        + (result["period"] or "No optional analytics snapshot supplied"),
        "## Movement",
        f"{len(delta['new'])} first seen · {len(delta['resolved'])} no longer observed · {len(delta['recurring'])} returned",
        "A first run sets the baseline. Check crawl coverage before treating a disappearance as a fix.",
        "## Review first",
    ]
    shown = Counter()
    for f in findings:
        kind = f["kind"]
        if shown[kind] >= 3 or sum(shown.values()) >= 15 or f["rank"] < 9:
            continue
        shown[kind] += 1
        safe = lambda x: clean(str(x)).replace(chr(96), "'").replace("<", "&lt;")[:260]
        lines.extend(
            [
                f"### {kind}",
                f"**Impact {f['impact']} · confidence {f['confidence']} · effort {f['effort']}**",
                f"\x60{safe(f['url'])}\x60",
                f"\x60{safe(f['evidence']) or 'See page'}\x60",
            ]
        )
    for category in ["resolved", "recurring"]:
        if delta[category]:
            lines += [
                "## "
                + ("Returned" if category == "recurring" else "No longer observed")
            ]
            for uid in delta[category][:8]:
                kind, url = delta["labels"].get(uid, ["Unknown", uid])
                lines.append(
                    "- "
                    + kind
                    + " — "
                    + url.replace("<", "").replace(chr(96), "")[:175]
                )
    lines += ["## Counts by check"] + [f"- {k} — {n}" for k, n in counts.most_common()]
    broken = [
        f for f in findings if f["kind"] in ("Internal 404/410", "External 404/410")
    ]
    if broken:
        lines.append("## Broken destinations by referring page")
        lines.append(
            "Filtered URLs count once per page here. Open the source and check its citation before making a change. Up to 50 destinations appear below."
        )
        for f in broken[:50]:
            status, sources = f["evidence"]
            unique = sorted({urlsplit(u).path for u in sources})
            target = f["url"]
            label = (
                urlsplit(target).hostname
                + " / "
                + urlsplit(target).path.split("/")[-1][:72]
            )
            label = re.sub(r"[^a-zA-Z0-9 ./_-]", "", label)
            lines.append(f"**{status}** [{label}]({quote(target, safe=':/?&=%')})")
            if unique:
                paths = [f"[{quote(u)}]({BASE}{quote(u)})" for u in unique[:4]]
                lines.append(f"{len(unique)} source page(s) · " + " · ".join(paths))
    lines += ["## Priority guides"]
    for slug in (
        "hot-tapping-water-mains",
        "line-stops",
        "line-stopping-water-mains",
        "valve-inserts",
        "valve-insertion-in-the-field",
        "how-water-distribution-systems-work",
        "how-sewer-systems-work",
    ):
        page = pages.get(BASE + "/" + slug)
        if not page:
            continue
        stats = f"Depth {page['depth']} · {page['contextual']} contextual sources"
        if result["period"]:
            stats += f" · {page['query_impressions']:.0f} reported query impressions · {page['views']:.0f} views"
        lines.append(f"- [{slug}]({BASE}/{slug}) — {stats}")
    lines += ["## Frequent redirect paths"]
    redirects = sorted(
        (f for f in findings if f["kind"] == "Linked redirect"),
        key=lambda f: -len(f["evidence"][1]),
    )
    for f in redirects[:5]:
        lines.append(
            f"- {len(f['evidence'][1])} sources link to {f['url'].removeprefix(BASE)}. Prefer {f['evidence'][0].removeprefix(BASE)} when updating navigation."
        )
    lines += [
        "## Topic coverage",
        "Counts use contextual HTML links between pages in the same topic. Check coverage manually before adding links.",
    ]
    for k, c in result["topics"].items():
        lines.append(
            f"- {k} — {c['pages']} pages, {c['without_same_topic_inlink']} without an incoming link from this topic"
        )
    lines += [
        "## How to use the results",
        "Scores run from 1 to 3. Start with high-impact, well-supported, low-effort findings. Confirm missing links in a browser. Keep distinct audiences and search intents separate.",
        "External timeouts, access denials and rate limits remain unverified. Shared queries and similar text are review leads. No pages are modified. Download the artifact for every URL, source page and redirect hop.",
    ]
    return "\n\n".join(lines) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--signals", type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    read = lambda p: json.loads(p.read_text()) if p and p.exists() else {}
    result = analyze(args.folder, read(args.signals), read(args.previous))
    args.output.mkdir(parents=True, exist_ok=True)
    for name, obj in [("audit", result), ("history", result["history"])]:
        (args.output / (name + ".json")).write_text(
            json.dumps(obj, ensure_ascii=False, indent=2)
        )
    (args.output / "report.md").write_text(markdown(result))
    if (
        len(set(result["pages"]) & set(result["inventory"]["repo"]))
        < 0.85 * len(result["inventory"]["repo"])
        or not result["inventory"]["sitemap"]
    ):
        raise SystemExit("Incomplete crawl. Do not advance the history baseline.")
