# AUROZEN AI Security Audit

- **Assessment date:** 2026-12-05
- **Production site:** <https://aurozenai.com>
- **Scope:** Next.js application source, dependency tree, tracked source for common credential patterns, and production homepage response. This is a configuration and source review, not a penetration test.

## Executive summary

No critical or high-severity vulnerability was confirmed. The security-header and asset-loading commit `84d5c1d` is deployed to production. The public lead endpoint has server-side validation, an 8 KiB request-body limit, a field allowlist, and a honeypot. Its rate-limit identity now uses the final IP in `X-Forwarded-For`, rather than the first potentially client-supplied entry. However, the production Vercel environment currently has no `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN`; a safe honeypot-only production request returned HTTP 503 because the endpoint fails closed without distributed rate limiting. Configure these server-side variables before relying on lead intake.

The application configures HTTPS-related and browser security headers. The production homepage was reachable over HTTPS during the assessment. The production deployment must be checked again after the pending changes are deployed because the live response observed before deployment still allowed same-origin framing and did not include `upgrade-insecure-requests`.

## Findings

| ID | Severity | Status | Finding and action |
|---|---|---|---|
| SEC-01 | Medium | Fixed | The lead endpoint previously selected the first `X-Forwarded-For` entry for rate limiting. It now selects the final entry, which is the platform-appended client address when the trusted proxy appends to the header; the address is still validated as an IP before use. |
| SEC-02 | Low | Residual | The CSP permits inline scripts and styles for application compatibility. This weakens CSP's protection against injected inline code. The app includes inline theme code; a per-request nonce/hash-based policy is a future hardening option, but nonce-based rendering must be tested against the site's static rendering and caching behavior. |
| SEC-03 | Medium | Open / deployment blocker | Vercel Production is missing the two Upstash REST environment variables required by the lead route. A honeypot-only live request returned HTTP 503, confirming the route is currently fail-closed. Add the values in Vercel Production (never in client code or this repository), then repeat a safe endpoint check. |

No confirmed SQL injection, authentication bypass, or other exploitable application vulnerability was identified in the reviewed scope.

## Control review

| Area | Assessment |
|---|---|
| HTTPS enforcement | Production homepage returned HTTP 200 over HTTPS. HTTP apex and HTTPS `www` requests both returned permanent 308 redirects to the HTTPS apex. HSTS is configured. |
| Security headers | `next.config.ts` configures HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` disabling camera, microphone, and geolocation. |
| Content Security Policy | Configured with same-origin defaults, no objects, same-origin base/form actions, Cal.com booking frames, and `frame-ancestors 'none'`. Production also requests insecure-resource upgrades. Inline script/style allowances remain a documented trade-off. |
| Dependencies | `npm audit` reported zero known vulnerabilities at assessment time. This is a point-in-time registry audit, not a guarantee against undisclosed or future vulnerabilities. |
| API keys and secrets | No common hardcoded API-key/private-key patterns were found in tracked source. SMTP and Upstash credentials are read from server-side environment variables and are not exposed through `NEXT_PUBLIC_*` variables in the lead endpoint. The scan does not establish that secrets were never present in repository history. |
| Environment files and lead data | `.env*` and `/leads/` are excluded by `.gitignore`; lead records are not intended for public static hosting. Do not commit environment files or generated lead data. |
| Publicly exposed information | The public lead route returns generic delivery errors and intentionally publishes contact details for prospective customers. No credentials or private lead records were found in tracked public assets during this review. |
| Form validation | The endpoint requires JSON, caps the body at 8 KiB, accepts only the expected fields, validates required name/email/message values and service choices, and rejects invalid values server-side. Email HTML output is escaped. |
| Spam protection | A honeypot and a 5-request-per-minute Upstash sliding-window limiter are implemented. The limiter returns a service-unavailable response if production rate-limit configuration is missing; the required variables are currently absent from Vercel Production, so lead submissions are unavailable until they are configured. A CAPTCHA is not currently used; add one only if observed abuse warrants the UX and third-party dependency. |
| API endpoint security | `src/app/api/lead/route.ts` is the only tracked API route. It is intentionally public for unauthenticated website inquiries, validates its payload before sending mail, restricts SMTP configuration, and does not expose a data-read endpoint. |
| Authentication and authorization | No private account or administrative API was found in the reviewed application routes; authentication is not applicable to the intentionally public lead-submission endpoint. |

## Verification performed

- `npm run lint` — passed.
- `npm run build` — passed with Next.js 16.5.0; generated 85 routes.
- `npm audit` — 0 vulnerabilities.
- Tracked-source scan for common API-key and private-key patterns — no matches.
- Live HTTPS homepage request after deployment — HTTP 200; response included HSTS, CSP with `frame-ancestors 'none'` and `upgrade-insecure-requests`, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- HTTP apex and HTTPS `www` redirects — both returned HTTP 308 to the HTTPS apex.
- Safe live lead-endpoint canary with a non-empty honeypot field — HTTP 503; no lead was submitted or email sent.

Recheck the live response headers and HTTP/`www` redirects after each production deployment. This audit does not include a full Git-history secret scan, penetration testing, or an end-to-end valid lead submission. Production lead intake remains unavailable until the missing Upstash variables are configured.
