"""Run with Python 3 from the website root after adding history articles."""
import json
import re
from pathlib import Path
from xml.etree import ElementTree

hub = Path("history-and-evolution.html").read_text()
pages = re.findall(r'href="([^"]+\.html)"><span>INFRASTRUCTURE HISTORY</span>', hub)
assert pages and len(pages) == len(set(pages)), "Missing or duplicate history cards"
search = [entry["url"] for entry in json.loads(Path("assets/knowledge-search-index.json").read_text())]
sitemap = [node.text for node in ElementTree.parse("sitemap.xml").findall(".//{*}loc")]
sources = set()
for page in pages:
    text = Path(page).read_text()
    slug = "/" + Path(page).stem
    assert search.count(slug) == sitemap.count("https://underpressureusa.us" + slug) == 1, page
    for heading, external in [("Historical sources", True), ("Related articles", False)]:
        section = text.split(f"<h2>{heading}</h2>", 1)[1].split("</ul>", 1)[0]
        links = re.findall(r'href="([^"]+)"', section)
        assert len(links) >= 2 and len(set(links)) == len(links), (page, heading)
        for link in links:
            if external:
                assert link.startswith("https://") and "underpressureusa.us/" not in link, (page, link)
                sources.add(link.partition("#")[0])
            else:
                assert link != page and Path(link).is_file(), (page, link)
print(f"{len(pages)} articles, {len(sources)} distinct source documents")
