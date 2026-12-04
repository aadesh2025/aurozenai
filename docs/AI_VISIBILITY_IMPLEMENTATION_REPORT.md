# AUROZEN AI — AI Visibility Implementation Report

**Reviewed:** 2026-12-05
**Repository:** `aadesh2025/aurozenai`
**Canonical origin:** `https://aurozenai.com`

## Status summary

| Task | Status | Result |
| --- | --- | --- |
| 1. AI crawler configuration | PARTIAL | Local policy separates search crawlers from model-training crawlers. Production still serves its prior wildcard policy until a deployment is made. |
| 2. `llms.txt` | PARTIAL | Accurate local file created and its 22 linked URLs verified. Production currently returns 404 because this change has not been deployed. `llms-full.txt` was not justified. |
| 3. Sitemap | PARTIAL | Local sitemap contains 66 unique canonical routes, omits unverified last-modified values and excludes utility/redirect routes. Production still serves its prior 73-entry sitemap. |
| 4. Organization and WebSite schema | PARTIAL | Local schema uses the canonical origin and a shared Organization ID; no product URL is used as `sameAs`. The public email and listed service regions still need business-owner verification. |
| 5. Service schema | PASS | All 10 service routes retain visible-content-aligned `Service` and `FAQPage` data with canonical URLs and the existing service-area data. |
| 6. Article schema | PASS | All 5 published articles include required Article properties, an absolute share image, the Organization as author/publisher, and the real publication date. No unverified `dateModified` is emitted. |
| 7. Breadcrumb schema | PASS | Breadcrumb entries now use absolute canonical URLs for the visible home, linked ancestors, and current page; article schema uses the visible article title as its leaf. Breadcrumb visuals remain unchanged. |
| 8. Domain and canonical consistency | PARTIAL | Local production build uses the apex origin and rejects a missing Production URL setting on Vercel. The Vercel environment variable itself was not inspected; live homepage and sitemap currently use the apex. |
| 9. Homepage search clarity | PASS | Existing H1 already states “AI consulting and automation for businesses”; it was preserved. |
| 10. Open Graph and social metadata | PASS | Shared metadata helper provides unique title/description, canonical URL, Open Graph image, and Twitter card data across all sitemap routes. |

## Initial implementation audit

The repository already had a substantial SEO implementation: `createPageMetadata` in `src/lib/seo.ts`, page-level metadata on route pages, generated Open Graph/Twitter images, Organization and WebSite JSON-LD in the root layout, dynamic Service and FAQPage schema, Article schema, and a visible breadcrumb component that emitted BreadcrumbList data.

The main gaps found were a wildcard-only robots policy; no `public/llms.txt`; sitemap inclusion of utility routes and use of an article's publication date as its `lastModified`; Article schema that reused the publication date as the modification date and omitted an image; and breadcrumb list items without complete canonical URLs. The canonical origin default was already `https://aurozenai.com`, but a Vercel Production build could silently use that fallback when `NEXT_PUBLIC_SITE_URL` was unset. The homepage H1 was already explicit about AI consulting and automation for businesses.

The worktree contained many unrelated uncommitted changes before this task. Those changes were preserved; no external account or platform setting was accessed or changed.

## Existing functionality preserved

- Existing `Metadata` API, metadata helper, page copy, site design, generated social-image assets, and service/article content.
- Existing service `Service` and visible FAQ schemas, article routes, portfolio/project routes, redirect configuration, and booking-page `noindex`.
- Existing canonical apex choice and public email/service-region values sourced from `src/lib/site.ts`.
- No `llms-full.txt` was added: the maintained public service, industry, company, and article pages already provide the detailed material, so a second full-content source would duplicate it.

## Changes implemented

### Crawler policy

`src/app/robots.ts` now explicitly allows Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, and PerplexityBot to access public content while disallowing `/api/`. GPTBot and ClaudeBot are disallowed site-wide as model-training crawlers. A wildcard rule keeps other public content crawlable and blocks `/api/`; the canonical sitemap declaration remains present.

Robots directives are requests to compliant crawlers, not access control. Private or sensitive endpoints must remain protected by application authorization.

### `llms.txt`

`public/llms.txt` describes AUROZEN AI, the ten published service areas, industries covered by public pages, company/contact details, and important canonical URLs. It preserves the site's caveats about prototypes, feasibility, AI accuracy, and the absence of guaranteed outcomes. Each of its 22 referenced URLs was verified against the local production server.

### Sitemap

`src/app/sitemap.ts` now explicitly adds all service slugs alongside static/navigation routes, industries, partner roles, published articles, and portfolio projects. A normalized-path map prevents duplicate URLs; `/api/`, `/book/*`, `/assessment`, `/book-consultation`, `/start-project`, `/support`, the sitemap utility page, and known redirect aliases are excluded. It emits `lastModified` only from a separately maintained article `dateModified` field; no current article or portfolio entry has a verified modification date, so those entries omit it.

### Structured data and metadata

- Organization/WebSite schema retains the shared canonical IDs and logo/contact references; the unverified `legalName` assertion was removed. `sameAs` remains omitted because no official company profile URLs are configured. The VICERO application is not used as a company profile.
- Existing Service and FAQPage schema remains generated from the service catalog and visible FAQs for all service routes.
- Article JSON-LD now includes an absolute image URL and conditionally includes `dateModified` only when content data supplies one. The author and publisher remain the Organization. Open Graph modification time follows the same rule.
- The breadcrumb component now supplies absolute URLs for home, visible linked ancestors, and the current page. Article schema uses the article's visible H1 as its leaf label while preserving the existing category breadcrumb display; styling and layout are unchanged.
- `src/lib/site.ts` now fails a Vercel Production build if `NEXT_PUBLIC_SITE_URL` is unset, and continues to reject values other than `https://aurozenai.com` (a trailing slash is normalized).
- Existing per-page Open Graph and Twitter metadata patterns were retained.

## Files changed or created

**Created:** `public/llms.txt`; `docs/AI_VISIBILITY_IMPLEMENTATION_REPORT.md`.

**SEO core:** `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/layout.tsx`, `src/lib/site.ts`, `src/lib/articles.ts`, `src/components/ui.tsx`, `src/app/insights/[slug]/page.tsx`.

**Breadcrumb paths added to existing visible Hero trails:** `src/app/assessment/page.tsx`, `src/app/auditing/audit-types/page.tsx`, `src/app/book-consultation/page.tsx`, `src/app/company/about/page.tsx`, `src/app/company/approach/page.tsx`, `src/app/company/how-we-work/page.tsx`, `src/app/consulting/levels/page.tsx`, `src/app/contact/page.tsx`, `src/app/engineering-standards/page.tsx`, `src/app/industries/[slug]/page.tsx`, `src/app/insights/page.tsx`, `src/app/legal/page.tsx`, `src/app/partners/page.tsx`, `src/app/partners/[slug]/page.tsx`, `src/app/products/custom-implementation/page.tsx`, `src/app/products/vicero/page.tsx`, `src/app/resources/faq/page.tsx`, `src/app/services/[slug]/page.tsx`, `src/app/sitemap/page.tsx`, `src/app/start-project/page.tsx`, `src/app/support/page.tsx`, `src/app/technology-integrations/page.tsx`, `src/app/work/page.tsx`, and `src/app/work/[slug]/page.tsx`.

## Validation results

**Local checks: PASS**

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build` with `NEXT_PUBLIC_SITE_URL=https://aurozenai.com`
- `git diff --check`
- Local production server returned 200 for `robots.txt`, `sitemap.xml`, and `llms.txt`.
- Sitemap parsed as valid XML with 66 unique apex URLs. All 66 sitemap routes returned 200 and had exactly one matching canonical, a title, description, Open Graph image, Twitter card, and H1; no rendered fallback-domain references were found.
- Titles and descriptions were unique across the 66 sitemap routes.
- JSON-LD parsed as JSON on every sitemap route. All 10 service pages contained Service and FAQPage schema; all 5 articles contained the required Article properties, valid publication dates, and no fabricated modification date. Breadcrumb URL checks passed.
- All 22 `llms.txt` URLs returned 200 locally. Seventy-two distinct internal anchor targets discovered across sitemap routes also resolved successfully.
- All 25 expected service, industry, article, portfolio, and company URLs were present in the local sitemap.

**Live production checks: PARTIAL**

- `https://aurozenai.com/`, `/robots.txt`, and `/sitemap.xml` returned 200. The homepage canonical and all 73 unique production sitemap URLs use `https://aurozenai.com`; no Vercel fallback URLs were found in that sitemap.
- Requests using the six named crawler user-agent strings returned 200. This is only an HTTP smoke test and does not prove a crawler's indexing behavior.
- Production `robots.txt` still has only a wildcard allow rule and `/api/` disallow. Thus GPTBot and ClaudeBot are not opted out on production yet.
- Production `https://aurozenai.com/llms.txt` currently returns 404. The new crawler policy, sitemap changes, and `llms.txt` are local and require the normal release process before they appear publicly.
- The public response cannot establish whether the Vercel Production environment variable is configured. The local environment did not contain `NEXT_PUBLIC_SITE_URL`; it was explicitly set for the build.
- JSON-LD was parsed and structurally checked locally. Google's Rich Results Test and Schema.org Validator were not run; use them after the updated deployment is public.

## Repository reference audit

No runtime source or generated local page references `aurozenai.vercel.app`. Matches remain in prior audit/plan documents (`SEO_IMPLEMENTATION_PLAN.md`, `SEO_FINAL_AUDIT.md`, `docs/PRODUCTION_FIX_REPORT.md`, `docs/PRODUCTION_READINESS.md`, and `docs/WEBSITE_AUDIT.md`) as historical findings and were not blindly rewritten.

## External configuration still required

No external accounts were accessed and no platform settings were changed.

1. **Google Search Console:** Open [Google Search Console](https://search.google.com/search-console), add the Domain property `aurozenai.com`, publish the exact DNS TXT verification value it supplies in Hostinger, and complete verification. Then submit `https://aurozenai.com/sitemap.xml`.
2. **Bing Webmaster Tools:** Open [Bing Webmaster Tools](https://www.bing.com/webmasters/about), add `https://aurozenai.com`, verify ownership (DNS TXT or import the verified Search Console property), and submit `https://aurozenai.com/sitemap.xml`.
3. **IndexNow (optional):** If the publishing/release workflow can submit changed public URLs, follow [IndexNow's key setup](https://www.indexnow.org/) and its endpoint `https://api.indexnow.org/indexnow`. Host the generated key at the exact public key URL required by the protocol. Do not expose credentials or assume this guarantees indexing.
4. **Crawler checks after release:** Fetch `https://aurozenai.com/robots.txt` and `https://aurozenai.com/llms.txt`; verify OAI-SearchBot, Claude-SearchBot, and PerplexityBot can fetch representative public pages, and that GPTBot/ClaudeBot see the stated opt-out. Re-test Googlebot and Bingbot against service, industry, article, company, and portfolio URLs. Robots policies are voluntary and should not be treated as security controls.
5. **Schema checks after release:** Test representative Organization/WebSite, Service, Article, and BreadcrumbList output with Google's [Rich Results Test](https://search.google.com/test/rich-results) where eligible and the [Schema.org Validator](https://validator.schema.org/). Schema validity does not guarantee rich results or AI citations.

## Production release checklist

- [ ] In Vercel Production, set `NEXT_PUBLIC_SITE_URL=https://aurozenai.com`; ensure the deployment build succeeds with the new production guard.
- [ ] Confirm the public email and all five listed service countries are accurate before representing them as verified organization/contact facts.
- [ ] Release through the normal approved deployment process; no deployment was performed for this task.
- [ ] Confirm the new robots policy, 66-entry sitemap, and `llms.txt` are served from `https://aurozenai.com`.
- [ ] Re-run canonical, metadata, redirect, bot, and structured-data checks against the deployed version.
- [ ] Complete Search Console and Bing verification/sitemap submission; decide whether IndexNow fits the release workflow.
