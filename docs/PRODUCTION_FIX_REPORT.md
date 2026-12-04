# AUROZEN AI Production Fix Report

- **Assessment date:** 2026-12-04
- **Production domain:** `https://aurozenai.com`
- **Scope:** Repository remediation and local validation only. No production configuration was changed and no deployment was performed.

## Summary

The code now enforces `https://aurozenai.com` as the only supported canonical origin, excludes the three booking utility pages from the sitemap while keeping their `noindex, follow` directives, resolves the existing ESLint errors, hardens lead intake, adds security headers, and reduces initial client loading by deferring the command palette. Build-time and local tests passed. This does **not** establish that the live site is fixed: the production environment and deployment could not be accessed from this checkout.

## Changes made

### Domain metadata and indexing

- `src/lib/site.ts` uses the apex production URL as its fallback and rejects a configured `NEXT_PUBLIC_SITE_URL` that is not `https://aurozenai.com`. Metadata, canonical links, Open Graph, JSON-LD, and sitemap origins derive from this shared site configuration.
- `src/app/sitemap.ts` omits `/book/[slug]` utility routes. The three booking pages remain reachable and marked `noindex, follow`; legitimate public pages, including `/book-consultation`, remain indexable.

### Lead API

- `src/app/api/lead/route.ts` requires JSON, caps bodies at 8 KiB (including streamed bodies), validates allowed form names and fields, bounds field lengths, validates email format, and short-circuits the honeypot.
- Production rate limiting uses Upstash Redis with a five-request sliding window per hashed client IP. The forwarded IP is trusted only on Vercel and only if valid; production fails closed if a trusted IP or limiter configuration is unavailable.
- Development uses an in-memory limiter. Provider requests have timeouts, errors are logged without exposing submitted data, and there is no production filesystem fallback.
- `package.json` and `package-lock.json` add the Upstash rate-limit dependencies and include security-related dependency updates.

### Security headers

`next.config.ts` adds HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a CSP that permits the required Cal.com frames and Next.js inline runtime. `unsafe-eval` is limited to development.

### Performance and lint

- The command palette is loaded on activation rather than with the initial root client bundle; its keyboard and button activation paths remain available.
- Header and mobile-bar scroll updates are frame-throttled. The JetBrains Mono font is not preloaded.
- Existing lint issues were corrected without disabling ESLint rules. Related component changes preserve existing behavior.

## Validation results

| Check | Result | Evidence / limits |
|---|---|---|
| ESLint | **PASS** | `npm run lint` completed successfully. |
| Production build | **PASS (local)** | `npm run build` completed with `NEXT_PUBLIC_SITE_URL=https://aurozenai.com`; Next.js generated 85 routes. This is not a production deployment. |
| Dependency audit | **PASS** | `npm audit` reported zero vulnerabilities after dependency updates; the final `npm audit --omit=dev` also reported zero. |
| Canonical origin guard | **PASS** | Direct module check accepted the apex URL with or without a trailing slash and rejected `https://aurozenai.vercel.app`. |
| Sitemap and metadata | **PASS (local build)** | Local crawl found 71 sitemap URLs, no booking detail URLs, apex canonicals and matching Open Graph URLs; JSON-LD parsed. The three booking utility pages returned HTTP 200 with `noindex, follow`. |
| Lead API request checks | **PASS (development only)** | Unsupported content type: 415; oversized declared and chunked bodies: 413; malformed JSON: 400; invalid email and unknown field: 422; honeypot: 200 without delivery; sixth request: 429 with `Retry-After`. No real lead was submitted. |
| Security headers | **PASS (local response)** | HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` were present. |
| Browser smoke checks | **PASS (local scope)** | No CSP, console, or request errors; command-palette loading on activation worked and the Cal.com frame remained permitted. This was not a full browser/device or accessibility audit. |
| Production API configuration | **BLOCKED / UNVERIFIED** | A valid-shaped production-mode probe returned 503 without the required Upstash configuration. No real provider submission was attempted. |
| Production website / deployment | **NOT TESTED** | No Vercel credentials or linked project were available. No production environment values were changed and no deployment was made. |

## Files changed in the remediation

- Canonical origin and sitemap: `src/lib/site.ts`, `src/app/sitemap.ts`
- Lead intake and dependencies: `src/app/api/lead/route.ts`, `package.json`, `package-lock.json`
- Security headers: `next.config.ts`
- Initial loading, scroll handling, and lint fixes: `src/app/layout.tsx`, `src/components/CommandPaletteHost.tsx`, `src/components/CommandPalette.tsx`, `src/components/Header.tsx`, `src/components/MobileBar.tsx`, `src/components/ThemeToggle.tsx`, `src/components/demos/AutomationBuilder.tsx`, `src/components/demos/RoiCalculator.tsx`, `src/components/demos/VoiceDemo.tsx`, `.tmp-icons/make-ico.js`
- Report: `docs/PRODUCTION_FIX_REPORT.md`

## Critical blockers and remaining manual tasks

1. Set `NEXT_PUBLIC_SITE_URL=https://aurozenai.com` in the Vercel **Production** environment, then deploy and verify the live metadata, sitemap, robots reference, and redirect behavior on both requested hosts.
2. Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in the production environment. Until then, production lead submissions fail closed with HTTP 503.
3. Confirm the approved production lead-delivery provider and its environment configuration, then perform one authorized end-to-end submission and verify receipt. Do not expose credentials in the report or logs.
4. Recheck the live security headers and the previously observed `Access-Control-Allow-Origin: *` header. Its current production behavior and intentionality could not be verified or changed from this repository.
5. Complete a WCAG 2.2 AA assessment and mobile/desktop Lighthouse or PageSpeed/Core Web Vitals checks. Exercise external booking/calendar flows and remaining page-specific CTAs.

## Production recommendation

**NO-GO for production approval at this time.** Local code checks pass, but production configuration, lead delivery, deployment, and post-deployment verification remain outstanding. Do not represent the live website as fixed or production-ready until those blockers and required manual assessments are completed.
