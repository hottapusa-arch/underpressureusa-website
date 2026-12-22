#!/usr/bin/env python3
"""Run from any directory with Python 3 and lxml to refresh Knowledge Center search.

Add published articles to sitemap.xml as usual, then run this script before
uploading. It refreshes the local index and adds the search assets to new pages.
"""
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from lxml import html

ROOT = Path(__file__).resolve().parents[1]
SITE = "underpressureusa.us"
EXCLUDED = {"/", "/learn", "/shop", "/partner"}
ALIASES = {
    "/how-to-find-a-utility-construction-internship": ["utility internship", "construction co-op", "estimating intern", "public works internship"],
    "/how-to-find-a-water-wastewater-apprenticeship": ["utility apprentice", "water operator apprenticeship", "wastewater apprenticeship", "earn while you learn"],
    "/how-to-work-in-water-distribution": ["distribution operator", "hydrant maintenance jobs", "water utility technician"],
    "/how-to-work-in-wastewater-collection": ["sewer maintenance jobs", "collection system operator", "wastewater collections trainee"],
    "/how-to-become-a-cctv-sewer-technician": ["sewer camera operator", "CCTV sewer inspection jobs", "camera truck technician"],
    "/how-to-become-a-water-meter-technician": ["meter technician jobs", "water meter installer", "municipal meter services"],
    "/how-to-become-an-underground-utility-locator": ["utility locator jobs", "811 locator", "water sewer locator trainee"],
    "/field-to-utility-estimating": ["utility estimator", "takeoff technician", "estimating trainee", "field to office"],
    "/crew-lead-to-utility-foreman": ["leadman to foreman", "utility foreman promotion", "first time supervisor"],
    "/superintendent-to-utility-project-manager": ["superintendent to PM", "utility construction project manager", "assistant project manager"],
    "/pipe-crew-to-utility-construction-inspector": ["water sewer inspector", "engineering inspector", "CIP inspector", "development inspector"],
    "/utility-contractor-to-city-county-utility": ["municipal utility jobs", "contractor to public works", "county water jobs", "public utility careers"],
    "/utility-career-paths": ["utility careers", "water and sewer jobs", "utility construction career path"],
    "/get-hired-underground-utility-laborer": ["pipe crew jobs", "utility helper", "entry-level utility construction"],
    "/how-to-become-a-utility-pipelayer": ["pipe layer", "pipelayer training", "pipe crew advancement"],
    "/how-to-become-a-utility-crew-lead": ["leadman", "lead hand", "lead worker"],
    "/how-to-become-a-utility-foreman": ["pipe foreman", "pipeline foreman", "utility crew supervisor"],
    "/how-to-become-a-utility-superintendent": ["utility construction superintendent", "pipeline superintendent", "foreman to superintendent"],
    "/water-main-valve-box-access": ["valve box", "valve key won’t reach", "operating nut", "valve box alignment"],
    "/insertion-valve-first-operation": ["valve insert first shutdown", "valve turn count", "insertion valve torque"],
    "/insertion-valve-handover": ["insertion valve handover", "valve insert closeout"],
    "/when-a-hot-tap-coupon-is-not-recovered": ["missing hot tap coupon", "lost tapping coupon"],
    "/hot-tap-cutter-and-valve-clearance": ["hot tap cutter clearance", "hot tap machine travel"],
    "/hot-tap-location-field-checks": ["hot tap location", "where to put a hot tap"],
    "/valve-insert-location-field-checks": ["valve insert location", "insertion valve location", "valve insertion site checks"],
    "/single-double-line-stop-or-bypass": ["one line stop", "two line stops", "single line stop", "double line stop", "line stop bypass"],
    "/why-tapping-sleeves-leak-during-a-tap": ["tapping sleeve leaks during a tap", "sleeve alignment ring"],
    "/what-a-hot-tap-coupon-can-tell-you": ["hot tap coupon", "spring ring", "recovered coupon"],
    "/pressure-equalization-water-mains": ["pressure equalization", "jumper hose"],
    "/line-stop-completion-plug": ["completion plug", "line stop completion plug", "line stop fitting closure"],
    "/fire-hydrant-repair": ["fire hydrant repair", "hydrant replacement", "repair or replace a hydrant"],
    "/water-pressure-surges": ["surge pressure", "surge pressures", "pressure surge investigation"],
    "/water-main-breaks-and-repairs": ["water main break", "broken water main"],
    "/fire-hydrant-flow-test-report": ["fire hydrant flow test report", "hydrant flow test report"],
    "/folding-line-stop-head-setup": [
        "cheater plate", "cheaters", "back plate", "backplate", "folding head setup",
        "line stop cup", "folding head cup",
    ],
    "/why-a-line-stop-head-can-pass-water": [
        "bleed by", "bleedby", "bleeding by", "leak by", "leakby", "passing water",
        "line stop leak", "line stop head leaking",
    ],
    "/line-stop-head-types": ["pivot head", "folding head", "line stop head type"],
    "/line-stops": ["line stop", "linestop", "line stopping", "pipeline isolation"],
    "/hot-tapping-water-mains": ["hot tap", "hottap", "wet tap", "wet tapping", "live tap"],
    "/valve-inserts": ["valve insert", "insertion valve", "insert valve", "valve insertion"],
    "/measure-pipe-outside-diameter": ["pipe od", "outside diameter", "od tape", "pi tape"],
    "/hot-tap-cutter-types": ["hot tap bit", "annular cutter", "hole saw", "tapping cutter"],
    "/troubleshooting-water-main-fitting-leaks": ["leak sleeve", "sleeve leak", "fitting leak"],
    "/anatomy-of-a-stainless-steel-tapping-sleeve": ["throat gasket", "sleeve seal"],
    "/testing-a-pccp-tapping-sleeve": ["pccp sleeve test", "test pressure versus line pressure"],
    "/temporary-water-bypass-systems": ["temporary bypass", "bypass piping", "bypass line"],
    "/temporary-water-storage-and-hydropneumatic-trailers": [
        "temporary water storage", "water tank trailer", "hydropneumatic trailer",
    ],
    "/fire-hydrant-pressure": ["fire hydrant pressure", "hydrant psi", "fire hydrant water pressure"],
    "/sewer-lift-stations": ["lift station", "sewage pump station"],
    "/sewer-force-mains": ["force main", "sewer pressure main"],
    "/tapping-sleeve-manufacturers": ["jcm", "smith blair", "tapping sleeve brands"],
}
ASSETS = (
    '<link rel="stylesheet" href="/assets/knowledge-search.css" data-knowledge-search>\n'
    '<script defer src="/assets/knowledge-search.js"></script>\n'
)


def clean(value):
    return " ".join(value.split())


def read_page(path):
    return html.fromstring(path.read_text(encoding="utf-8"))


def make_record(url, doc):
    headline = clean(doc.xpath("string(//main//h1[1])"))
    main = doc.find(".//main")
    if not headline or main is None or doc.xpath(
        '//meta[translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="robots" and contains(@content,"noindex")]'
    ):
        return None

    for node in main.xpath(
        './/script | .//style | .//header | .//footer | .//nav | '
        './/*[contains(concat(" ",normalize-space(@class)," ")," upusa-related-reading ")]'
    ):
        node.drop_tree()

    desc = clean(doc.xpath('string(//meta[@name="description"]/@content)'))
    if not desc:
        desc = clean(main.xpath("string(.//p[1])"))[:180]
    headings = clean(" ".join(node.text_content() for node in main.xpath(".//h2 | .//h3")))
    body = clean(" ".join(main.itertext()))
    return {"url": url, "title": headline, "description": desc, "headings": headings,
            "body": body, "aliases": ALIASES.get(url, [])}


def install_assets(path):
    original = path.read_bytes()
    if b'data-knowledge-search' in original:
        return
    match = re.search(br"</head\s*>", original, re.IGNORECASE)
    if not match:
        raise ValueError(f"No closing head tag in {path}")
    newline = "\r\n" if b"\r\n" in original else "\n"
    addition = newline + ASSETS.replace("\n", newline)
    path.write_bytes(original[:match.start()] + addition.encode() + original[match.start():])


def build():
    records = []
    pages = {ROOT / "index.html", ROOT / "learn.html"}
    urls = {
        parsed.path
        for node in ET.parse(ROOT / "sitemap.xml").findall(".//{*}loc")
        if node.text and (parsed := urlsplit(node.text.strip())).hostname == SITE
    }
    for url in sorted(urls - EXCLUDED):
        path = ROOT / (url.lstrip("/").removesuffix(".html") + ".html")
        if not path.is_file():
            continue
        doc = read_page(path)
        record = make_record(url, doc)
        if record:
            records.append(record)
            pages.add(path)

    for path in sorted(pages):
        install_assets(path)
    output = ROOT / "assets/knowledge-search-index.json"
    output.write_text(json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n",
                      encoding="utf-8")
    print(f"Indexed {len(records)} pages and enabled search on {len(pages)} pages.")


if __name__ == "__main__":
    build()
