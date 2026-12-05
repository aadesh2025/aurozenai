# Search engine registration guide

**Canonical property:** `https://aurozenai.com`
**Sitemap:** `https://aurozenai.com/sitemap.xml`

This repository already emits a canonical sitemap and robots policy. The root layout supports Google and Bing verification metadata through `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION`. No verification token is stored in this repository. A successful property verification or sitemap submission must be confirmed in the relevant owner account.

## Google Search Console

1. Sign in at [Google Search Console](https://search.google.com/search-console/) with the Google account that should own or manage the property.
2. Choose **Add property → Domain** and enter `aurozenai.com` without a scheme, path, or `www`.
3. Copy the exact TXT record value shown by Google. In the authoritative DNS control panel for `aurozenai.com` (public nameservers have previously indicated Hostinger), add a TXT record at the root/`@` host using the exact value. Do not copy an example value from this guide or replace existing verification, mail, or other TXT records.
4. Save the record, allow DNS propagation, then return to Search Console and select **Verify**. If it does not verify, check the exact host/value and public TXT response before retrying; retain the record after verification.
5. In Search Console, open **Sitemaps**, submit `https://aurozenai.com/sitemap.xml`, and check the reported status and last-read date.
6. Open **URL inspection** and test the homepage plus representative service, industry, article, and portfolio URLs. Review crawl/index eligibility, Google's selected canonical, referring sitemap, and any rendered-page issues. Use **Request indexing** only for a small number of important, corrected or newly published URLs; it is not an indexing guarantee.
7. Review **Page indexing**, **Core Web Vitals**, **HTTPS**, **Manual actions**, and **Security issues** on a recurring basis. Distinguish not-yet-indexed from a technical exclusion and investigate canonical or crawl errors before requesting indexing.

Official references: [Verify site ownership](https://support.google.com/webmasters/answer/9008080), [URL Inspection](https://support.google.com/webmasters/answer/9012289), [Sitemaps report](https://support.google.com/webmasters/answer/7451001).

## Bing Webmaster Tools

1. Sign in at [Bing Webmaster Tools](https://www.bing.com/webmasters/about) with the intended Microsoft account.
2. Add `https://aurozenai.com`. If the Google Search Console Domain property is already verified and the owner is comfortable granting the requested access, use **Import from Google Search Console** to avoid a second verification record.
3. Otherwise, choose Bing's DNS verification method and publish the exact TXT record Bing supplies at the root host in the authoritative DNS panel. Alternatively, Bing may offer HTML-file or meta-tag verification. For meta-tag verification, set `NEXT_PUBLIC_BING_SITE_VERIFICATION` to the exact value from Bing in the Vercel Production environment and deploy; the app emits the `msvalidate.01` metadata tag when set.
4. Complete verification in Bing. Preserve verification records and files while the property is active.
5. Submit `https://aurozenai.com/sitemap.xml` under **Sitemaps**. Review crawl/index reports, URL inspection, site scan, backlinks, and keyword data when available.

Official references: [Add and verify a site](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), [Bing Webmaster Tools](https://www.bing.com/webmasters/about).

## IndexNow setup

IndexNow is an optional change-notification protocol adopted by participating search engines. Submission means a URL was received; it does not promise crawling, indexing, ranking, or inclusion in AI answers.

1. Generate an owner-controlled IndexNow key using a secure method. The protocol accepts 8–128 characters using letters, numbers, and hyphens. Do not paste the key into public documentation or commit it as an environment file.
2. Create `public/<KEY>.txt` containing exactly the key, in UTF-8 text. Commit and deploy this public verification file so `https://aurozenai.com/<KEY>.txt` returns HTTP 200 and its body equals the key.
3. Set `INDEXNOW_KEY` in the local shell used to run the submission script. The key is used by the script but is not logged. Confirm that the key file is live before submitting.
4. Run `npm run submit:indexnow`. The script validates the canonical origin, checks the public key file, reads canonical URLs from the live sitemap, and posts the list to `https://api.indexnow.org/indexnow`.
5. Check the HTTP response. `200` means received; `202` means accepted with key validation pending. Neither response proves that an engine crawled or indexed any page. Correct `400`, `403`, `422`, or `429` responses before retrying. Avoid frequent duplicate submissions; run it when published URLs have materially changed.
6. If the owner rotates the key, deploy the replacement key file before submitting with the new key; remove the old file only after the new key works.

Official reference: [IndexNow protocol documentation](https://www.indexnow.org/documentation).

PowerShell example after the key file has been deployed:

```powershell
$env:INDEXNOW_KEY = "<OWNER-GENERATED-KEY>"
npm run submit:indexnow
Remove-Item Env:INDEXNOW_KEY
```

## Verification records already supported by the app

| Platform | Supported setting | Effect |
|---|---|---|
| Google Search Console | `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Emits Google's verification metadata value |
| Bing Webmaster Tools | `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Emits the `msvalidate.01` metadata value |
| IndexNow | `INDEXNOW_KEY` at script runtime and `public/<KEY>.txt` | Verifies the key file before notifying participating engines |

Do not add fabricated values. DNS TXT verification does not require adding a verification token to application code.
