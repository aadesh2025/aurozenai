# AUROZEN AI Website Audit

**Audit date:** 2026-12-04
**Scope:** Repository architecture and configuration, public production site at `https://aurozenai.com`, and the requested technical SEO, performance, accessibility, security, and crawlability checks. This was an audit-only phase: application code and design were not changed.

## Executive summary

The site is a Next.js App Router application with a coherent service, industry, article, portfolio, and company-page structure. HTTPS, the apex domain, page titles/descriptions, canonical URLs, and internal navigation are working in the latest live responses. A crawl of all 73 live sitemap URLs found no HTTP errors, duplicate titles, or invalid JSON-LD syntax, and 77 discovered internal link targets returned successfully.

The principal release gaps are in the live HTML and crawl signals: three thin booking pages are indexable and included in the sitemap despite the checkout source explicitly marking them `noindex`; 57 of 73 pages use the homepage as their Open Graph URL; 15 service/article pages lack an Open Graph image; and all ten service pages lack live `Service` and `FAQPage` structured data. The repository contains newer implementations for several of these items, so the live deployment does not fully reflect the reviewed source. Published legal pages also identify themselves as drafts and expose unconfirmed facts.

## Architecture and audit method

- **Framework:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4. Routes and dynamic route data live under `src/app/` and `src/lib/`; shared UI is under `src/components/`.
- **Hosting:** Vercel. `vercel.json` selects the Next.js framework; `next.config.ts` configures image formats and application redirects.
- **Production crawl:** Fetched the live sitemap, checked all 73 listed paths, sampled page metadata and JSON-LD, and followed 77 distinct internal link targets.
- **Configuration checks:** Read `robots.txt`, `sitemap.xml`, response headers, and redirect behavior for apex, `www`, HTTP, and the previous Vercel hostname.
- **Code review:** Read the route metadata helpers, layout/schema, sitemap/robots, deployment config, forms/API, global CSS, navigation, booking embed, and legal pages.
- **Performance evidence:** The prior local production-build Lighthouse run covered six representative routes (mobile performance 95–100; desktop 100). Those are lab scores for the local build, not current production field data. Production Lighthouse and field Core Web Vitals were not available during this audit.

## Already working

- HTTPS requests succeed. Production serves `Strict-Transport-Security: max-age=63072000`.
- The latest live sitemap and canonical tags use `https://aurozenai.com`; sitemap URLs are unique and returned 200. All 73 live routes had titles and descriptions, and titles were unique.
- `robots.txt` returns 200, allows public crawling, disallows `/api/`, and references the apex sitemap.
- `https://www.aurozenai.com/` and `http://aurozenai.com/` return permanent redirects to the HTTPS apex.
- The internal crawl found no broken targets among 77 unique internal links.
- Homepage Organization and WebSite JSON-LD is present and parses. JSON-LD encountered in the 73-page crawl parsed without syntax errors.
- The code uses Next.js `Image` for reviewed site/product images, descriptive alt text for meaningful images, and AVIF/WebP output configuration. The logo mark is decorative and has an empty alt attribute.
- Responsive viewport metadata and Tailwind breakpoints support mobile layouts. The site has a mobile navigation, visible focus styling, a skip-to-content link, labeled form fields, and reduced-motion CSS.
- The homepage and sampled service pages have one H1. Service pages have distinct content and titles; portfolio content labels illustrative work rather than representing it as client results.

## Findings

### 1. Booking pages are indexable and in the sitemap

**Severity: High**

- **Current implementation:** The live sitemap includes `/book/discovery-call`, `/book/ai-consultation`, and `/book/business-partnership`. All three live pages return 200 and emit `index, follow`. In the reviewed source, `src/app/book/[slug]/page.tsx` sets these pages to `noindex, follow`, and `src/app/sitemap.ts` says booking utilities must not be added.
- **Problem identified:** The production sitemap and HTML contradict the source's intended indexability rules. These thin scheduling pages can be indexed instead of the explanatory `/book-consultation` page.
- **Recommended solution:** Deploy the current source, then verify each booking page emits `noindex, follow` and is absent from the production sitemap. Confirm sitemap cache invalidation after deployment.
- **Exact files/configuration:** `src/app/book/[slug]/page.tsx`, `src/app/sitemap.ts`, Vercel production deployment/cache configuration.

### 2. Open Graph URLs and images are inconsistent across routes

**Severity: Medium**

- **Current implementation:** Canonicals on all 73 live sitemap URLs match the apex domain. However, **57/73** pages use `https://aurozenai.com` (the homepage URL) for `og:url` instead of their own canonical. **15** service/article pages have no `og:image`: the ten `/services/*` pages and five `/insights/*` articles listed in the live sitemap.
- **Problem identified:** Social previews may associate unrelated pages with the homepage, and service/article shares lack an image. This is inconsistent with their self-referencing canonicals and the route-specific metadata helper in the reviewed checkout.
- **Recommended solution:** Ensure every indexable route emits an `og:url` that matches its canonical and an image URL returning a valid social image. Deploy the checkout's shared route metadata implementation, then crawl all routes again.
- **Exact files to inspect/update:** `src/app/layout.tsx`, `src/lib/seo.ts`, page metadata call sites under `src/app/**/page.tsx`, and `src/app/opengraph-image.tsx`.

### 3. Service-specific structured data is missing from production

**Severity: Medium**

- **Current implementation:** Homepage Organization/WebSite JSON-LD is present. The live versions of all ten service pages do not include `Service` or `FAQPage` JSON-LD; sampled pages include only common Organization/WebSite and breadcrumb data. The reviewed source's service route emits both `Service` and `FAQPage`.
- **Problem identified:** Search engines receive less service-specific context than the code intends. Valid JSON syntax alone does not establish that the expected schema types are present or eligible for rich results.
- **Recommended solution:** Deploy the reviewed service-page implementation, verify every service's JSON-LD matches visible page content, and validate representative deployed pages with Schema Markup Validator or Google's Rich Results Test.
- **Exact files to inspect/update:** `src/app/services/[slug]/page.tsx`, `src/components/JsonLd.tsx`, `src/lib/site.ts`.

### 4. Sitemap `lastmod` values appear to be build timestamps

**Severity: Medium**

- **Current implementation:** The live sitemap contains 73 unique URLs on the canonical host, but every entry has the same `lastmod` value (`2026-12-04T16:17:11.145Z`). The reviewed source sitemap explicitly avoids synthetic current dates and emits dates only where trustworthy content dates exist.
- **Problem identified:** A shared build-time timestamp suggests every page changed at once and is not a reliable representation of page updates.
- **Recommended solution:** Deploy the source sitemap implementation and emit `lastmod` only from trustworthy per-page content dates. Recheck the sitemap after deployment.
- **Exact files to inspect/update:** `src/app/sitemap.ts`, `src/lib/articles.ts`, `src/lib/content.ts`.

### 5. Public legal pages disclose that they are drafts and contain unresolved facts

**Severity: High**

- **Current implementation:** The live privacy and cookie pages display “Draft for legal review,” unset effective/updated dates, and “Facts to confirm before publishing.” The privacy copy leaves legal identity, data recipients, retention periods, and applicable laws unresolved. The cookie page says a booking embed will be added later, while `src/components/BookingFrame.tsx` currently embeds Cal.com.
- **Problem identified:** The public legal disclosures are visibly unfinished and do not accurately describe all current data flows/third-party embeds. The lead endpoint also supports Gmail, Web3Forms, FormSubmit, a webhook, and local-file delivery, while the privacy page does not identify which providers are actually configured.
- **Recommended solution:** Confirm the legal operator identity, actual production form/hosting providers, retention and transfer practices, and applicable disclosures with qualified counsel. Update the cookie notice for the active Cal.com embed and only publish statements that match deployed behavior.
- **Exact files to inspect/update:** `src/components/Legal.tsx`, `src/app/legal/privacy/page.tsx`, `src/app/legal/cookies/page.tsx`, `src/components/BookingFrame.tsx`, `src/app/api/lead/route.ts`, `src/lib/site.ts`.

### 6. Important security response headers are absent

**Severity: Medium**

- **Current implementation:** The production responses sampled include HSTS and omit `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, and `Permissions-Policy`. `next.config.ts` disables the powered-by header but defines no security headers.
- **Problem identified:** The application lacks defense-in-depth browser policies against script injection, MIME sniffing, framing, and unnecessary browser capabilities. The theme script is inline, and the booking feature uses a third-party iframe, so policies need to account for those requirements.
- **Recommended solution:** Define and test a restrictive CSP (using a nonce or hash for the inline theme script and a narrow Cal.com frame allowlist), plus appropriate content-type, framing, referrer, and permissions policies. Keep HSTS at the hosting edge and verify it remains correct for all HTTPS routes.
- **Exact files/configuration:** `next.config.ts` or Vercel response-header configuration; `src/app/layout.tsx` for inline-script policy compatibility; `src/components/BookingFrame.tsx` for the expected frame origin.

### 7. Lead endpoint protections and fallback durability need review

**Severity: Medium**

- **Current implementation:** `src/app/api/lead/route.ts` uses a process-local in-memory rate map keyed from the first `x-forwarded-for` value. It parses JSON before enforcing a total request-size limit; `MAX` limits individual field strings, not the request body or number of fields. It then tries configured mail/relay/webhook delivery and a local JSONL file; filesystem errors are silently caught.
- **Problem identified:** A process-local limiter is not a dependable global control on a multi-instance/serverless deployment, and parsing unbounded JSON can consume memory before field truncation. Local filesystem writes are not durable serverless storage and may fail, potentially leaving delivery dependent on external integrations.
- **Recommended solution:** Enforce a request-body size and schema/field-count limits before processing; use a trusted platform client-IP value and shared/edge rate limiting; and use a durable delivery queue or datastore with explicit monitoring/retry behavior. Confirm which fallback is active in production and test delivery failures.
- **Exact files/configuration:** `src/app/api/lead/route.ts`, Vercel deployment/runtime configuration, environment-variable configuration for the selected delivery provider.

### 8. Alternate-host redirects are not fully consolidated

**Severity: Medium**

- **Current implementation:** HTTPS `www` and HTTP apex redirect to the HTTPS apex in one permanent hop. HTTP `www` first redirects to HTTPS `www` and then to the apex. The previous host `https://aurozenai.vercel.app/` returns 404.
- **Problem identified:** The two-hop variant is avoidable, and links or references to the previous deployment hostname do not resolve to the canonical site.
- **Recommended solution:** Configure Vercel/domain-level redirects so all HTTP/`www` variants resolve directly to the apex in one permanent hop. If the previous hostname is under the site's control and has inbound references, redirect it to the equivalent canonical path.
- **Exact files/configuration:** Vercel domain/redirect configuration, `next.config.ts`, and `vercel.json` if the redirect is managed in-repository.

### 9. Keyboard handling for mobile navigation and search dialog is incomplete

**Severity: Medium**

- **Current implementation:** The mobile menu is toggled by a button with `aria-expanded`; Escape currently closes the desktop dropdown state but does not close the mobile menu. The command palette uses `role="dialog"` and `aria-modal`, focuses its search input, but does not trap focus or restore focus to the invoker.
- **Problem identified:** Keyboard users can move focus outside an open modal-style dialog, and Escape does not consistently dismiss the mobile navigation. This is a source-review finding, not a complete WCAG conformance test.
- **Recommended solution:** Close mobile navigation on Escape, implement dialog focus containment/restoration and background interaction handling, and run keyboard plus screen-reader testing. Run an automated accessibility scan and manually verify color contrast and focus visibility.
- **Exact files to inspect/update:** `src/components/Header.tsx`, `src/components/CommandPalette.tsx`, `src/app/globals.css`.

### 10. Search Console ownership and field performance are unverified

**Severity: Medium**

- **Current implementation:** `src/app/layout.tsx` supports optional Google/Bing verification tokens, but no Search Console ownership, sitemap submission, index coverage, or field Core Web Vitals data was available to verify. The prior six-route Lighthouse run was against the local production build.
- **Problem identified:** Repository and lab checks cannot establish whether Google has verified the canonical property, indexed the intended URLs, or observed acceptable real-user CWV. Current production indexability issues make sitemap submission particularly important to recheck after release.
- **Recommended solution:** Verify the `aurozenai.com` Domain property in Search Console, submit `https://aurozenai.com/sitemap.xml`, inspect key service URLs and Page Indexing, HTTPS, Core Web Vitals, Manual Actions, and Security Issues. Repeat PageSpeed/Lighthouse against the deployed site and monitor field data when available.
- **Exact files/configuration:** `src/app/layout.tsx` (verification metadata); Google Search Console property, DNS, and Vercel production environment (external configuration).

## Redirect and crawl results

| Check | Result |
|---|---|
| `https://aurozenai.com/` | 200 |
| `https://aurozenai.com/robots.txt` | 200; allows public routes, disallows `/api/`, points to apex sitemap |
| `https://aurozenai.com/sitemap.xml` | 200; 73 unique apex URLs, no duplicate locations |
| Sitemap URL status | 73/73 returned 200 |
| Internal link targets | 77 unique targets; no broken targets observed |
| Canonical host | 73/73 canonical tags use `aurozenai.com` |
| Titles/descriptions | Present on all 73 crawled sitemap pages; titles unique |
| `https://www.aurozenai.com/` | 308 to HTTPS apex |
| `http://aurozenai.com/` | 308 to HTTPS apex |
| `http://www.aurozenai.com/` | 308 to HTTPS `www`, then another redirect to apex |
| `https://aurozenai.vercel.app/` | 404 |
| Response security headers sampled | HSTS present; CSP and other reviewed headers absent |

During the initial crawl, a cached response briefly returned the previous Vercel hostname in sitemap/metadata; later production responses returned the apex domain. The current crawl results above reflect the later responses. Purge/revalidate production caches after deployments and verify the crawler-facing, non-query URLs again.

## Remaining recommendations

1. Deploy the reviewed source and verify booking noindex/sitemap exclusion, service schema, route-specific Open Graph metadata, and trustworthy sitemap dates against the public domain.
2. Resolve and publish accurate legal/privacy/cookie disclosures before treating these pages as final.
3. Add tested browser security policies and robust, durable lead intake protections.
4. Complete accessibility testing with keyboard, screen reader, and automated tooling.
5. Verify Search Console and collect production field CWV/indexing data; local Lighthouse results are not a substitute.

**Audit status:** Complete as a read-only audit. The issues above remain recommendations/findings; no application fixes were made during this phase.
