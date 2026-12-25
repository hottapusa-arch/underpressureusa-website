# UPUSA search audit

Open [Actions on a phone](https://github.com/hottapusa-arch/underpressureusa-website/actions/workflows/seo-audit.yml), choose a run and read Summary. For a manual check choose Run workflow on main. Wednesday 10:23 UTC is 5:23 a.m. Eastern in winter and 6:23 in summer. GitHub may queue scheduled runs. Check that scheduled workflows stay enabled during long periods without commits.

The job has read-only repository permissions. It never edits a page, submits a form, changes analytics or writes to the deployment branch. It uploads the Markdown summary and JSON inventory for 35 days. A smaller history artifact lasts 90 days and carries forward 53 run counts, issue identifiers and their labels. Every successful run reads the last successful baseline. Expired history starts a new baseline. A missing observation may reflect incomplete access. Check the response before marking anything fixed.

## Run outside Actions

Use Python 3.12, lxml 5 or 6 and curl on Linux. From the repository root run

```sh
python -m unittest discover -s tools/seo
python tools/seo/crawl.py /tmp/upusa-scan
python tools/seo/report.py /tmp/upusa-scan /tmp/upusa-report
```

Reuse the scan to test report changes without recrawling. Keep output outside this public website. Pass --previous /path/to/history.json to compare. Use --signals /private/path/signals.json for a private report with optional read-only Windsor exports for one period. Limit inputs to this domain, with query/page dimensions for Search Console and hostname-filtered GA4 page paths. Example format

```json
{"period":"Example only","queries":[{"query":"water main line stop","page":"https://underpressureusa.us/line-stopping-water-mains","impressions":10}],"ga":[{"page_path":"/line-stops","screen_page_views":5}]}
```

Do not commit analytics exports or credentials. The public scheduled job runs without private metrics. Query impressions exclude withheld queries. Views can include automated visits. Neither proves ranking impact.

## Reading a result

* Start with repeated 404/410 responses and indexability conflicts. Open each referring page from the evidence. Verify third-party errors manually before replacing citations. A blocked request is inconclusive. Do not edit all the linked redirects to chase a score.
* The JSON contains raw request status, final URL, redirect chain and MIME, both sitemap inventories combined, repository routes, incoming links, page metadata, depth, topics and ranked findings. The crawler follows static HTML anchors, images and canonical targets, seeding both sitemaps, repository HTML (except the error template) and explicit redirect rules. Depth starts only at home. It skips non-public IPv4 targets, unsupported schemes, robots exclusions and Cloudflare email placeholders. Up to two requests per external host run concurrently. External checks use HEAD with GET fallback on errors and stop at the destination. They cannot verify the contents of a cited document. Dynamic navigation, soft 404s and JavaScript-only metadata require browser review.
* Impact, confidence and effort use 1 to 3. Rank is three times impact times confidence less effort, with one point each for a priority specialty and observed traffic. Frequently linked redirects get a modest review rank of 11. The summary limits repetition. Use audit.json for the full list.
* Exact normalized text and overlapping five-word sequences (75% Jaccard, 90 words minimum) flag similar pages. A title overlap or three or more impressions for the same query on multiple pages calls for intent review. Protect distinct field, classroom and reference audiences. Topic matching uses headings and titles plus in-content links, a coverage proxy only. Depth above four and extreme metadata lengths are weak signals.
* JSON-LD checks cover parseability, context, type and selected common fields. Use Google's Rich Results Test for eligibility. Robots and canonical checks reflect crawler observations, not Google's selected canonical. Verify important pages in Search Console.
