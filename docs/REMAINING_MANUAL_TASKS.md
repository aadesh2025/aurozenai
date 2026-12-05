# Remaining manual tasks

Repository work can prepare public metadata and instructions, but the following tasks require owner accounts, DNS or external participation. None of these tasks is claimed complete unless stated with live evidence.

## Search engine accounts and DNS

### Google Search Console

- Sign in at [Google Search Console](https://search.google.com/search-console/), add the Domain property `aurozenai.com`, and publish the exact owner-specific TXT record at the authoritative DNS provider. Keep existing mail and verification records.
- Submit `https://aurozenai.com/sitemap.xml`. Inspect the homepage and representative service, industry, article, and portfolio pages. Review selected canonicals, crawl/index status, and Core Web Vitals.
- Store property access with at least one trusted owner/admin. Verify other owners only through Google account access.

### Bing Webmaster Tools

- Sign in at [Bing Webmaster Tools](https://www.bing.com/webmasters/about). Import the verified Search Console property or follow Bing's own verification flow.
- Submit `https://aurozenai.com/sitemap.xml`; check URL inspection and crawl reports.
- If using Bing's meta tag, place its supplied value in Vercel Production as `NEXT_PUBLIC_BING_SITE_VERIFICATION` and redeploy. Do not use a made-up value.

### IndexNow

- Generate and retain an owner-controlled key. Create `public/<KEY>.txt` containing the exact key, deploy it, and verify that the live file returns 200 with a matching body.
- Set `INDEXNOW_KEY` in the shell and run `npm run submit:indexnow` from this repository. The script confirms the live key file and submits current canonical sitemap URLs. Submission acceptance is not evidence of indexing.
- Follow `docs/SEARCH_ENGINE_REGISTRATION_GUIDE.md`; do not commit `.env.local` or other secrets.

## Vercel and production configuration

- Confirm Vercel project/domain ownership and monitor the deployment created by the `main` push. Repository access does not prove DNS/domain or dashboard access.
- Confirm Production environment variables securely in Vercel. A name-only CLI check during this task found the SMTP values, `NEXT_PUBLIC_SITE_URL`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` configured; their values and runtime functionality were not inspected. A previous live valid-shaped lead request received HTTP 503 before the Upstash variables were added. After any environment change, confirm the active deployment includes it, then submit an authorized real test and confirm receipt in the Hostinger inbox. Never use placeholder credentials.
- Inspect Vercel Firewall/Bot Protection settings and explain/resolve the observed homepage `Access-Control-Allow-Origin: *` if the platform or another edge layer still emits it. There is no wildcard CORS rule in this repository; do not add an application workaround without identifying the emitting layer and intended callers.
- If configuration changes are required, test them in Vercel Preview first and redeploy Production only after validation.

## Business identity and content approval

- Confirm the legal operator name, registration status/details, location/address, phone, ownership, and applicable privacy/legal statements with the business owner and qualified adviser. The legal pages currently contain owner-confirmation placeholders; directory submissions must not repeat them as facts.
- Confirm the five listed target markets remain serviceable and the products/services on each company profile are currently offered.
- Confirm original publication dates for existing articles and approve the new n8n guide's publication date and source links.
- Provide real named author/reviewer biographies only if they have approved their credentials for publication.
- Supply actual case-study evidence and written customer permission before naming a customer or publishing metrics, testimonials, logos, screenshots, or project outcomes. Existing projects are marked Concept/Prototype and use sample data.

## Social platforms and business directories

Using `docs/COMPANY_PROFILE_SUBMISSIONS.md`, the owner must create/claim and verify any desired accounts:

- [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a543852)
- [Clutch](https://clutch.co/)
- [GoodFirms](https://www.goodfirms.co/)
- [DesignRush](https://www.designrush.com/)
- [TechBehemoths](https://techbehemoths.com/)
- [Sortlist](https://www.sortlist.com/)
- [GitHub organization](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch)
- [YouTube](https://support.google.com/youtube/answer/1646861)
- [Instagram](https://www.instagram.com/)
- [X](https://x.com/)

For each account, approve the final description, category, logo/banner, regional coverage, and contact address. Leave social profile links and unsupported platform fields empty until they are live and verified; update `SITE.social` only with official company profile URLs. Request reviews only from real customers after actual work and under each platform's policy.

## Customers and external outreach

- Obtain explicit customer consent before requesting or displaying a testimonial, review, logo, or named project.
- Invite genuine customers to review completed work without incentives that violate platform rules.
- Contact relevant industry/community publishers only with truthful, useful material; do not buy links, mass-submit thin profiles, or promise reciprocation.
- Share the n8n guide and future articles through owner-managed accounts after human technical review.

## Ongoing measurement

- Keep dated exports from Search Console and Bing Webmaster Tools; compare query and landing-page data monthly.
- Use PageSpeed Insights and field Core Web Vitals reports for real production measurements. Repository build metrics and image-size comparisons are not field LCP/INP/CLS measurements.
- Run the blank AI search visibility test in `docs/AI_VISIBILITY_TEST_PLAN.md` in each platform account; no AI-citation results are prefilled.
