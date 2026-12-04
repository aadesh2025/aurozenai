# Google Search Indexing

This guide records the repository's indexing configuration, a live spot-check of `https://aurozenai.com`, and the remaining Google Search Console steps.

## What repository inspection confirms

- `src/app/robots.ts` generates `/robots.txt`. It allows all crawlers at `/`, disallows `/api/`, and advertises `https://aurozenai.com/sitemap.xml` (the site origin comes from `SITE.url`).
- `src/app/sitemap.ts` generates `/sitemap.xml` from an explicit static-route list plus the navigation, industry, partner-role, article, and project registries. It omits booking-detail routes by design. Keep the route list limited to canonical, published, indexable pages.
- `src/lib/site.ts` uses `https://aurozenai.com` as the fallback site origin; `NEXT_PUBLIC_SITE_URL` can override it. Keep the production value on the preferred HTTPS host.
- `src/lib/seo.ts` sets a canonical from each supplied pathname and supports `indexable: false`, which emits `noindex, follow`.
- `src/app/layout.tsx` sets `metadataBase`, site-wide `index, follow` robots directives, and Google verification metadata when a verification value is configured. It intentionally does not set a layout-level canonical, so page-level canonicals must be checked on every indexable route.
- The shared `NAV` registry in `src/lib/site.ts` supplies page links and is also included in the generated XML sitemap. The `/sitemap` page renders a human-readable navigation sitemap.

## Live checks and findings

Live HTTP checks performed on 2026-12-04:

- `https://aurozenai.com/robots.txt` returned `200 OK`, `text/plain`; it allows `/`, disallows `/api/`, and lists the sitemap.
- `https://aurozenai.com/sitemap.xml` returned `200 OK`, `application/xml`, and parsed as valid sitemap XML with 73 distinct URLs. It currently includes `/book/discovery-call`, `/book/ai-consultation`, and `/book/business-partnership`.
- All 73 sitemap URLs returned `200 OK` when fetched. All emitted canonical links, and the canonical targets were unique across the set. None of the 73 responses had a `noindex` meta directive or an `X-Robots-Tag` header. All had crawlable `<a href>` links in their HTML.
- The home page, start-project, an AI service page, healthcare industry page, insights, work, company/about, contact, assessment, sitemap, and privacy pages emitted canonicals matching their preferred HTTPS, non-`www`, no-trailing-slash URLs, with `index, follow`.
- `http://aurozenai.com/` and `https://www.aurozenai.com/` each redirected to `https://aurozenai.com/`. A service URL with a trailing slash returned `200 OK` with a canonical URL without the trailing slash. A tracking-query homepage URL returned `200 OK` with the clean homepage canonical.
- **Indexability issue:** the three production booking-detail pages above are in the sitemap and return `200 OK` with `index, follow`. This conflicts with the repository sitemap's stated intent to omit booking detail pages as non-indexable. If these pages are not intended to appear in search, remove them from the deployed sitemap and emit `noindex, follow` for them; verify after deployment.

The sitemap responses and metadata were checked for all URLs, but this does not prove their page content is non-duplicative or verify routes omitted from the sitemap. Review content similarity and page templates before treating duplicate-page analysis as complete. No Search Console property ownership or Google indexing status was verified.

## Google Search Console setup — manual Google-account actions

These steps require access to the Google account that should manage the property:

1. Open [Google Search Console](https://search.google.com/search-console/) and add `https://aurozenai.com`.
2. Choose a **Domain property** to cover all protocols and subdomains. Google will provide a DNS TXT verification record. Add that exact record at the authoritative DNS provider, then click **Verify** in Search Console after DNS has propagated. No DNS records were changed as part of this repository task.
3. If DNS access is unavailable, choose the **URL-prefix property** `https://aurozenai.com/` and use one of Google's offered verification methods. For HTML-tag verification, configure the token in the site's existing Google verification setting, deploy it, confirm the verification meta tag is present on the live page, and then click **Verify**. Do not publish the token as a DNS value or claim verification until Google confirms it.
4. After verification, open **Sitemaps**, submit `https://aurozenai.com/sitemap.xml`, and check the reported fetch and discovery status. Google may take time to crawl or index submitted URLs; submission is not a guarantee of indexing.
5. Use **URL Inspection** for the home page and representative important URLs. Check Google's crawled version, canonical selection, and indexing status; request indexing only after correcting any discovered issues.

## Automated repository work vs. manual actions

| Automated/repository configuration | Manual action required |
| --- | --- |
| Sitemap and robots endpoints are generated by the application. | Deploy the intended production build and verify both endpoints on the live domain. |
| Page metadata supports self-referencing canonicals and intentional `noindex`. | Inspect deployed HTML and headers for each important route and resolve any duplicate URL variants. |
| The layout supports Google verification metadata when configured. | Add and verify a Search Console property in your Google account. Domain-property verification requires the DNS TXT record Google supplies; this review did not modify DNS. |
| Sitemap URL is available for submission once live and verified. | Submit the sitemap in Search Console and monitor its status and URL Inspection results. |
