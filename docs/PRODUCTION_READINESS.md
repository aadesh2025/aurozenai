# AUROZEN AI Production Readiness Assessment

- **Assessment date:** 2026-12-04
- **Production targets:** `https://aurozenai.com` and `https://www.aurozenai.com`

**Recommendation:** **NO-GO for production readiness approval** until the critical SEO host mismatch is corrected and the remaining release-gate checks below are completed.

## Executive summary

The site is reachable over HTTPS, its sitemap-listed routes and sampled internal links respond successfully, and smoke tests found working desktop/mobile navigation and no document-level horizontal overflow at the tested viewport sizes. The production SEO identity is incorrect: all 73 sitemap-listed pages declare canonicals on `aurozenai.vercel.app`, and both `robots.txt` and `sitemap.xml` advertise that host. The structured data also identifies that host and uses the VICERO app URL as the organization's `sameAs`.

This is a material release blocker for search indexing and canonical ownership. The contact form's successful delivery path, full WCAG conformance, Core Web Vitals, external links, and all page-level interactions were not verified and are **not** marked as passed.

## Results

| # | Check | Result | Evidence / limits |
|---:|---|---|---|
| 1 | Domain accessibility | **PASS** | Both requested hosts responded; the apex homepage returned HTTP 200. |
| 2 | HTTPS | **PASS** | HTTPS requests completed successfully with certificate validation in the HTTP client and Chromium. |
| 3 | Redirect behavior | **PASS** | `www` redirects to apex with HTTP 308. HTTP apex redirects to HTTPS with 308; HTTP `www` redirects first to HTTPS `www`, then to HTTPS apex. Tested legacy paths also redirect as configured. |
| 4 | All website routes | **PASS (sitemap scope)** | All 73 URLs advertised in the production sitemap returned HTTP 200 on the apex host. This does not claim exhaustive testing of every unlisted/system route. |
| 5 | Navigation | **PASS (smoke scope)** | Desktop Services dropdown and mobile menu/submenu navigation were exercised in Chromium; a service link reached its destination. |
| 6 | Contact forms | **PARTIAL / UNVERIFIED** | Contact and project forms render with required fields and associated labels. Browser-native empty/invalid-email validation works; `/api/lead` returned 422 for an invalid email. A valid submission was deliberately not sent to avoid creating a real lead; receipt/delivery is unverified. |
| 7 | CTA buttons | **PARTIAL / UNVERIFIED** | Internal linked destinations were checked. The homepage “Find a fit” interaction returned a local match result. Other CTA actions, booking availability, and all page-specific button flows were not exhaustively exercised. |
| 8 | Mobile responsiveness | **PASS (smoke scope)** | Chromium at 390×844 on `/`, `/contact`, `/assessment`, and `/partners`; no document-level horizontal scrolling observed. |
| 9 | Tablet responsiveness | **PASS (smoke scope)** | Chromium at 768×1024 on the same four pages; no document-level horizontal scrolling observed. |
| 10 | Desktop responsiveness | **PASS (smoke scope)** | Chromium at 1440×900 on the same four pages; no document-level horizontal scrolling observed. |
| 11 | Broken links | **PASS (internal scope)** | Crawled 74 distinct internal link targets from the sitemap pages; all returned HTTP 200. External links and third-party destinations were not audited. |
| 12 | Sitemap | **FAIL** | `/sitemap.xml` returns HTTP 200 and contains 73 entries, but every `<loc>` uses `https://aurozenai.vercel.app`, not the production canonical host. |
| 13 | `robots.txt` | **FAIL** | `/robots.txt` returns HTTP 200 and disallows `/api/`, but its Sitemap directive points to `https://aurozenai.vercel.app/sitemap.xml`. |
| 14 | Canonical URLs | **FAIL** | All 73 sitemap-listed pages returned a canonical URL on `aurozenai.vercel.app`. None point to `aurozenai.com`. |
| 15 | SEO metadata | **FAIL** | Titles and meta descriptions were present on all 73 sitemap pages, but the canonical origin is wrong across all of them and the sitemap/robots host is inconsistent with the public domain. Presence does not establish accuracy or uniqueness. |
| 16 | Structured data | **FAIL (identity accuracy)** | Homepage JSON-LD parses as JSON, but Organization/WebSite URLs and IDs use `aurozenai.vercel.app`; `sameAs` points to `https://vicero-ai.vercel.app/`, a product app rather than an official company profile. |
| 17 | Performance | **NOT FULLY TESTED** | Five synthetic homepage fetches transferred about 124 KB of HTML; total fetch times were approximately 44–86 ms for warm samples and 1,014 ms for the first sample. This is not a Lighthouse run, controlled lab test, or Core Web Vitals assessment. |
| 18 | Accessibility | **NOT FULLY TESTED** | Smoke checks on four pages found `lang="en"`, a main landmark, named buttons/links, and no images missing `alt`. No WCAG audit, contrast analysis, full keyboard path, screen-reader test, or automated axe scan was performed. |
| 19 | Security headers | **FAIL / REVIEW REQUIRED** | `Strict-Transport-Security: max-age=63072000` is present. `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` were absent on the homepage response. `Access-Control-Allow-Origin: *` was present; confirm that broad CORS is intentional. This is a header review, not a penetration test. |
| 20 | Production build | **PASS (local checkout)** | `npm run build` completed successfully on local `main` at `225ca1b` and generated 85 routes. The checkout already contained uncommitted changes before this assessment, so this does not prove that the deployed artifact matches this checkout. |

### Additional check

`npm run lint` **failed** with 12 ESLint errors in the current checkout: two in `.tmp-icons/make-ico.js` and ten in `CommandPalette.tsx`, `Header.tsx`, `ThemeToggle.tsx`, `demos/AutomationBuilder.tsx`, `demos/RoiCalculator.tsx`, and `demos/VoiceDemo.tsx`. This is separate from the successful production build and should be resolved or explicitly accounted for in the release pipeline.

## Critical blockers

1. **Wrong canonical host on every sitemap-listed page.** Fix the production site URL/build configuration, redeploy, and verify that canonical tags, sitemap `<loc>` values, robots Sitemap directive, and JSON-LD all use `https://aurozenai.com`.
2. **Lead delivery is unverified.** Before sign-off, submit one authorized test lead and confirm it reaches the intended mailbox or configured destination without exposing customer data.
3. **Security-header baseline needs an explicit owner decision.** Add or document the absence of the listed headers and confirm whether wildcard CORS is required before accepting the production security posture.

## Remaining manual tasks

- Recheck all SEO endpoints and representative page canonicals after the production configuration is corrected.
- Perform one authorized end-to-end contact submission and verify delivery, failure messaging, spam handling, and privacy handling.
- Test external booking/calendar embeds, external links, and third-party destinations.
- Exercise all interactive CTAs and forms across the full route inventory and supported browsers/devices.
- Run a complete WCAG 2.2 AA assessment, including keyboard-only navigation, focus visibility/order, contrast, screen-reader behavior, and form error announcements.
- Run Lighthouse or PageSpeed tests and review field Core Web Vitals (LCP, INP, CLS) on mobile and desktop.
- Review the security header/CORS policy and run the organization's approved security checks.
- Resolve or triage the current lint failures and verify the exact commit/artifact intended for deployment.

## Production deployment recommendation

**Do not approve this site as production-ready or promote a new release yet.** The live service is available, but its canonical and discovery metadata consistently identify a different host. Correct that configuration and re-verify it in production. Then complete successful form delivery and the outstanding security, accessibility, and performance checks before sign-off.
