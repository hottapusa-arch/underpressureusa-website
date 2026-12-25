import json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import crawl
from crawl import BASE, link
from report import analyze, changes, depths, schema_errors, markdown


class AuditTests(unittest.TestCase):
    def test_links(self):
        self.assertEqual(link(BASE + "/guide", "next.html#test"), BASE + "/next.html")
        self.assertEqual(link(BASE, "/article?utm_source=social"), BASE + "/article")
        self.assertEqual(
            link(BASE, "/article?topic=test"), BASE + "/article?topic=test"
        )
        for value in (
            "javascript:void(0)",
            "mailto:user@example.com",
            "https://x@example.com/",
            "file:///tmp/test",
        ):
            self.assertFalse(link(BASE, value))

    def test_private_destination(self):
        with patch(
            "crawl.socket.getaddrinfo", return_value=[(0, 0, 0, 0, ("127.0.0.1", 0))]
        ):
            self.assertEqual(crawl.fetch("http://localhost/")[0], 0)

    def test_shortest_depth(self):
        self.assertEqual(
            depths({BASE + "/": {"a", "b"}, "a": {"b"}, "b": {"a", "c"}})["c"], 2
        )

    def test_history(self):
        old = changes({}, {"a", "b"})
        second = changes(old, {"a"})
        self.assertEqual(second["resolved"], ["b"])
        self.assertEqual(changes(second, {"b"})["recurring"], ["b"])

    def test_schema(self):
        self.assertTrue(schema_errors("{"))
        self.assertTrue(
            schema_errors('{"@context":"https://schema.org","@type":"Article"}')
        )
        self.assertFalse(
            schema_errors(
                '{"@context":"https://schema.org","@graph":[{"@type":"Article","headline":"Water"}]}'
            )
        )

    def test_fixture(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / "index.html").touch()
            (root / "sitemap.xml").write_text("<urlset/>")
            home = BASE + "/"
            article = BASE + "/tap"
            orphan = BASE + "/alone"
            mapping = {home, article, orphan}
            calls = []

            def mock(u, head=False):
                calls.append(u)

                def ok(s, mime="text/html"):
                    return 200, {"content-type": mime}, s.encode(), ""

                if u.endswith("robots.txt"):
                    return ok(
                        "User-agent: *\nDisallow: /blocked\nSitemap: "
                        + BASE
                        + "/sitemap.xml",
                        "text/plain",
                    )
                if u.endswith(".xml"):
                    return ok(
                        "<urlset>"
                        + "".join("<url><loc>" + v + "</loc></url>" for v in mapping)
                        + "</urlset>",
                        "application/xml",
                    )
                if u.endswith("/old"):
                    return 301, {"location": "/tap"}, b"", ""
                if u.endswith("/bad"):
                    return 404, {}, b"", ""
                if u.endswith("/deny"):
                    return 403, {}, b"", ""
                return ok(
                    f'<title>Water testing</title><link rel="canonical" href="{u}"><main><h1>Test</h1><svg><title>Illustration</title></svg><h3>Gap</h3><p>'
                    + ("water pipe testing valve size pump " * 30)
                    + '</p><img src="/bad"><a href="/old#missing">tap</a><a href="/blocked">blocked</a><a href="https://example.org/deny">External</a></main>'
                )

            folder = root / "scan"
            with patch("crawl.ROOT", root), patch("crawl.fetch", mock):
                crawl.crawl(folder)
            self.assertNotIn(BASE + "/blocked", calls)
            result = analyze(folder, {}, {})
            self.assertEqual(result["pages"][article]["depth"], 1)
            kinds = {x["kind"] for x in result["findings"]}
            for check in [
                "Check fragment",
                "Heading jump",
                "Missing alt attribute",
                "Linked redirect",
                "Duplicate content",
                "No incoming HTML link",
                "Internal 404/410",
                "External unverified",
            ]:
                self.assertIn(check, kinds)
            self.assertNotIn("External 404/410", kinds)
            self.assertNotIn("Multiple title", kinds)
            self.assertIn("Review first", markdown(result))
