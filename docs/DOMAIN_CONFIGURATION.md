# AUROZEN AI Production Domain Configuration

**Canonical domain:** `https://aurozenai.com` | **Reviewed:** 2026-12-04
**Production code commit:** `f81077da07372c4fda6d05f8ba8f7ffa0ca4ffe4`

## Current verified configuration

The apex hostname is canonical. The live site responds over HTTPS, and both HTTP and `www` variants redirect permanently to the canonical apex URL. No redirect loop was observed.

| Request | Observed result |
| --- | --- |
| `https://aurozenai.com/` | 200 |
| `http://aurozenai.com/` | 308 to `https://aurozenai.com/` |
| `https://www.aurozenai.com/` | 308 to `https://aurozenai.com/` |
| `http://www.aurozenai.com/` | 308 to `https://www.aurozenai.com/`, then 308 to the apex |
| `https://aurozenai.vercel.app/` | 404; not used as the production canonical |

The browser completed TLS validation for the production hostname. The apex, `www`, and HTTP variants produced no redirect loop. `next.config.ts` also contains the `www`-to-apex redirect; the other path redirects preserve their existing behavior.

## Public DNS answers and Hostinger guidance

Public DNS currently resolves as follows:

| Type | Host/name | Current answer | Action indicated by public checks |
| --- | --- | --- | --- |
| A | `@` (apex) | `216.198.79.1` | Keep; it currently serves the working Vercel production site |
| CNAME | `www` | `aurozenai.com` | Keep; it resolves through the apex and redirects to the canonical hostname |
| AAAA | `@` and `www` | No answer observed | Do not add an IPv6 record unless Vercel's domain settings explicitly require one |

The domain's public NS answers are `aurora.dns-parking.com` and `nebula.dns-parking.com`. These observations confirm public DNS resolution, but do not constitute access to the Hostinger DNS-zone editor or the Vercel domain settings.

**No DNS changes are indicated by the evidence gathered.** Do not replace these working records or change mail-related MX/TXT/CAA records speculatively. If Vercel's authenticated Domains page reports a required value that differs from the public answers above, use the exact value shown for this project and change only the mismatching website record. Preserve all unrelated records.

## Canonical URL and production environment

Set this exact value in Vercel's **Production** environment:

```text
NEXT_PUBLIC_SITE_URL=https://aurozenai.com
```

The application rejects a missing or different value in a Vercel Production build. The successful Vercel Production deployment and live apex canonicals/sitemap provide indirect evidence that the guard passed. The Vercel CLI had no authenticated account session, so the dashboard value was not directly read.

The production homepage, sitemap, Open Graph URLs, and JSON-LD use `https://aurozenai.com`. The deployed sitemap has 68 unique URLs; all were checked for apex canonicals and no `aurozenai.vercel.app` references.

## DNS change checklist for Hostinger

1. Sign in to Hostinger and inspect the active zone for `aurozenai.com`.
2. Compare the apex A record with `216.198.79.1` and the `www` CNAME with `aurozenai.com`.
3. If both match, make no changes. The live domain, HTTPS, and redirects are working.
4. If they differ, first compare against the project's authenticated Vercel **Settings → Domains** instructions. Change only the conflicting website record to Vercel's project-specific value.
5. Do not delete or alter mail, verification, or other service records. Do not add an AAAA record unless Vercel explicitly instructs you to.
6. After any approved change, wait for DNS propagation and repeat the checks below.

## Verification steps and expected results

Run these checks from PowerShell:

```powershell
Resolve-DnsName aurozenai.com -Type A
Resolve-DnsName www.aurozenai.com -Type CNAME
Resolve-DnsName aurozenai.com -Type AAAA
```

Expected: apex A resolves to `216.198.79.1`; `www` aliases to `aurozenai.com`; no AAAA answer unless Vercel has specifically provided one.

Check redirects without following them automatically:

```powershell
$urls = @(
  "http://aurozenai.com/",
  "https://www.aurozenai.com/",
  "http://www.aurozenai.com/"
)
foreach ($url in $urls) {
  try {
    $r = Invoke-WebRequest $url -MaximumRedirection 0 -SkipHttpErrorCheck
    "$([int]$r.StatusCode) $url -> $($r.Headers.Location)"
  } catch {
    $_.Exception.Message
  }
}
```

Expected: permanent `308` redirects eventually land on `https://aurozenai.com/`; `http://www` may take two redirects. Then confirm the canonical homepage and public discovery endpoints return 200:

```powershell
Invoke-WebRequest https://aurozenai.com/ -MaximumRedirection 5
Invoke-WebRequest https://aurozenai.com/robots.txt -MaximumRedirection 5
Invoke-WebRequest https://aurozenai.com/sitemap.xml -MaximumRedirection 5
Invoke-WebRequest https://aurozenai.com/llms.txt -MaximumRedirection 5
```

Expected: the homepage, `robots.txt`, `sitemap.xml`, and `llms.txt` return 200 over HTTPS. The sitemap and all canonicals should use the apex domain.

## Deployment evidence and remaining access

GitHub reports Production deployment `8296625495` for commit `f81077da07372c4fda6d05f8ba8f7ffa0ca4ffe4` as `success` (2026-12-04 20:27 UTC). The deployment-specific Vercel URL is not needed for public access; the custom domain is live.

No Hostinger DNS records, Vercel domain settings, or environment variables were changed during this audit. Authenticated access is still needed to inspect the Hostinger zone and directly confirm the Vercel environment configuration.
