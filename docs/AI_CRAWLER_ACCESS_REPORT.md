# AI Crawler Access Report

**Repository:** `aadesh2025/aurozenai` · **Production site:** `https://aurozenai.com` · **Checks:** 2026-12-05

## Repository policy change

`src/app/robots.ts` now explicitly allows the requested search crawlers and user-triggered fetchers, as well as `GPTBot`, `ClaudeBot`, and Google's `Google-Extended` token. Each agent can crawl public pages and assets. The wildcard group also allows other crawlers. All groups disallow `/api/` and reserved private-route prefixes (`/account`, `/admin`, `/auth`, `/dashboard`, `/internal`, `/login`, `/private`, `/sign-in`, and `/signin`).

`robots.txt` is a crawler request, not an access-control boundary. The repository currently has no dashboard, account, authentication, or admin pages and no `middleware.ts`/`proxy.ts`; the only API route is `/api/lead`. Any future private route or data must be protected by server-side authentication and authorization regardless of its robots rule.

## Configured permissions and data use

| Crawler token | Configured policy | Provider-described purpose |
| --- | --- | --- |
| `OAI-SearchBot` | Allow public content | OpenAI search discovery for ChatGPT search |
| `ChatGPT-User` | Allow public content | User-triggered fetches; not automatic crawling |
| `GPTBot` | Allow public content | OpenAI model development/training crawler |
| `Claude-SearchBot` | Allow public content | Search-result quality |
| `Claude-User` | Allow public content | User-triggered page retrieval |
| `ClaudeBot` | Allow public content | Anthropic model development/training crawler |
| `Googlebot` | Allow public content | Google Search crawling and indexing |
| `Google-Extended` | Allow public content | Google product token for eligible generative-AI training and grounding uses; it is not a separate crawler and does not control Google Search indexing |
| `PerplexityBot` | Allow public content | Perplexity search discovery; Perplexity says it is not used to train foundation models |
| `Perplexity-User` | Allow public content | User-triggered retrieval |
| `Bingbot` | Allow public content | Bing search crawling and indexing |
| `*` | Allow public content | Other crawlers, subject to the same reserved-path exclusions |

Allowing `GPTBot`, `ClaudeBot`, and `Google-Extended` communicates permission for the associated public content to be considered for the providers' described training or grounding uses. It does not guarantee that any provider will use the content. Search and user-triggered tokens have separate purposes; allowing them does not grant access to private routes. Provider policies can change, so review their current documentation before changing this preference.

User-triggered fetchers are not equivalent to automatic crawlers. OpenAI notes that `ChatGPT-User` requests are initiated by a user and robots.txt rules may not apply. The site must therefore enforce authentication and authorization on every private route; robots exclusions are only an additional crawler hint.

## Middleware, headers, redirects, and rate limits

- No application middleware or proxy file was found. The tracked App Router contains no dashboard, login, account, or admin route.
- `next.config.ts` adds HSTS, `nosniff`, same-origin framing, referrer and permissions policies, and a CSP. Its image policy permits same-origin, `data:`, and `blob:` images. It does not block crawler requests. Host and legacy-URL redirects normalize selected URLs; the `www` host redirects to `https://aurozenai.com`.
- `vercel.json` only declares the Next.js framework. No repository WAF, firewall, deployment-protection, or bot-blocking rules were found.
- `/api/lead` has application-level distributed rate limiting (5 requests per minute when configured); production fails closed if its Upstash rate-limit configuration is missing. `/api/` remains excluded from crawler discovery. This endpoint is not a public-content fetch route.
- No bot is authenticated by its user-agent string. If a WAF rule is later added, verify claimed crawler traffic using the provider's current IP data or documented forward-confirmed reverse DNS (where supported); do not allowlist solely by user-agent.

### Vercel access limitation

Vercel firewall/WAF, Bot Protection, deployment protection, and project-level rate-limit settings could not be inspected: the checkout has no `.vercel/project.json`, `VERCEL_TOKEN` is not present, and `vercel whoami` returned “No existing credentials found.” The repository's lack of a WAF rule does **not** prove the Vercel project has no such rule. No Vercel security settings were changed.

Official crawler identity sources checked for availability on 2026-12-05:

- OpenAI: [searchbot IPs](https://openai.com/searchbot.json), [GPTBot IPs](https://openai.com/gptbot.json), [ChatGPT-User IPs](https://openai.com/chatgpt-user.json); [crawler documentation](https://developers.openai.com/api/docs/bots).
- Anthropic: [crawler IP data](https://claude.com/crawling/bots.json); [crawler and site-owner policy](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler).
- Perplexity: [PerplexityBot IPs](https://www.perplexity.ai/perplexitybot.json), [Perplexity-User IPs](https://www.perplexity.ai/perplexity-user.json); [crawler documentation](https://docs.perplexity.ai/docs/resources/perplexity-crawlers).
- Google: [Googlebot IP ranges](https://developers.google.com/static/search/apis/ipranges/googlebot.json), [Googlebot verification](https://developers.google.com/search/docs/crawling-indexing/googlebot), and [Google-Extended semantics](https://developers.google.com/crawling/docs/google-extended).
- Microsoft Bing: [Bingbot IP list](https://www.bing.com/toolbox/bingbot.json) and [Bingbot verification guidance](https://www.bing.com/webmasters/help/verify-bingbot-2195837f).
- Vercel: [Bot Management](https://vercel.com/docs/bot-management) and [Vercel Firewall](https://vercel.com/docs/vercel-firewall).

The provider feeds returned HTTP 200 when checked. Their contents and IP ranges can change; consume the live official feeds rather than copying these ranges into static configuration.

## Content and asset retrieval checks

Production checks made before this repository change:

- `robots.txt`, `sitemap.xml`, and `llms.txt` each returned HTTP 200; `llms.txt` was `text/plain`.
- Before the push, production `robots.txt` allowed `Googlebot`, `Bingbot`, `OAI-SearchBot`, `Claude-SearchBot`, and `PerplexityBot`, while disallowing `/api/`. It disallowed all paths for `GPTBot` and `ClaudeBot`, and had no explicit `Google-Extended`, `ChatGPT-User`, `Claude-User`, or `Perplexity-User` groups. The post-push state is verified below.
- The production sitemap parsed as valid XML with 68 distinct URLs. All 68 returned HTTP 200, had canonicals matching their sitemap URLs, and had no `noindex` meta directive or duplicate canonical target.
- Sample service, industry, company, and contact pages returned HTTP 200 with canonical metadata and `index, follow`. Service content was present in the returned HTML, with crawlable anchors; the core text does not depend on a JavaScript-only interaction.
- Requests using the `ChatGPT-User`, `Claude-User`, and `Perplexity-User` user-agent strings returned HTTP 200 for a public service page, the logo, and a public VICERO screenshot. These are user-agent behavior tests only; they do not prove the requests came from the providers. `GET /api/lead` returned HTTP 405 (Method Not Allowed) for these requests.
- `/logo-mark.png`, generated `/opengraph-image` and `/twitter-image`, and all 16 PNGs under `public/vicero/` returned HTTP 200. Repository image components provide descriptive `alt` text for the product screenshots; the logo mark uses empty alt text as a decorative mark beside the textual wordmark. These VICERO screenshots are shipped in the public asset directory and are intentionally retrievable; keep their demo data synthetic and non-sensitive.
- The pages link images directly in server-rendered HTML; no separate image sitemap is generated. Given the current brand and product-demo imagery, the page sitemap plus crawlable image links is sufficient; a dedicated image sitemap can be added if image search becomes a specific acquisition channel.

## Deployment and external follow-up

The change was committed and pushed to `main` as `a080eba`. After the push, production served the updated `robots.txt`; `/robots.txt`, `/sitemap.xml`, and `/llms.txt` each returned HTTP 200. All 68 deployed sitemap URLs were rechecked: every URL returned HTTP 200, had a canonical matching its sitemap URL, had no `noindex`, and had a unique canonical target. All 19 public image URLs (logo, VICERO screenshots, Open Graph image, and Twitter image) returned HTTP 200 after the push. ChatGPT-User, Claude-User, and Perplexity-User user-agent requests still returned HTTP 200 for a service page and representative public images. These user-agent tests do not authenticate the request source.

The Vercel CLI could not inspect deployment logs or project security settings because there are no credentials in this environment. An authorized Vercel project member must still inspect Firewall/WAF custom rules, Bot Protection/Attack Mode, Deployment Protection, rate limits, and traffic logs. If any crawler is challenged or denied, compare its source IP against the official feeds above (or provider-prescribed reverse/forward DNS checks) before changing a rule. No firewall, DNS, or authentication settings were changed by this repository update.

## Code validation

- `npm run lint` passed.
- `npx tsc --noEmit` and `npm run build` currently stop on a TypeScript error at `src/app/api/lead/route.ts:289:56`: `Property 'address' does not exist on type 'never'`. The Next.js production compilation stage succeeds before the build's type-check failure. This API file is outside the crawler-policy change and was not modified for this task.
