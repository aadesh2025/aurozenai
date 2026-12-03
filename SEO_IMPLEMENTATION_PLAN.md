# AUROZEN AI — Professional SEO Implementation Plan

**Purpose:** Increase qualified organic visibility for AI consulting, AI auditing, AI automation, AI agents, chatbots, voice agents, RAG/knowledge systems, and systems integration. This is a service-business SEO plan, not a generic list of meta tags.

**Repository reviewed:** `aadesh2025/aurozenai` (Next.js App Router, TypeScript).
**Reference framework:** [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo), used as an audit taxonomy and research reference. This plan does not vendor or execute its Claude-specific agents.
**Prepared:** 2026-12-03.

---

## 1. Executive diagnosis

The codebase already has a meaningful SEO foundation:

- Next.js App Router with a global Metadata API configuration.
- Dynamic metadata and canonical URLs for service pages.
- `robots.ts` and `sitemap.ts`.
- Organization / WebSite JSON-LD globally and Service / FAQ JSON-LD on service detail pages.
- A substantive set of service, industry, work, insight, and company routes.
- Descriptive service copy, process detail, FAQs, internal links, and explicit caveats that avoid inflated claims.

The largest verified technical risk is **domain consistency**: `src/lib/site.ts` currently defaults `SITE.url` to `https://aurozenai.vercel.app`, while the intended public domain is `https://aurozenai.com`. Until the production environment variable is set correctly and all generated metadata/sitemaps/schema use the same canonical host, canonical signals can point to the wrong domain.

Other material issues to validate/fix:

1. Home page messaging is brand-led and abstract. It does not explicitly identify AUROZEN as an AI consultancy and automation agency in its H1. A search engine and a first-time buyer should understand the core category immediately.
2. Sitemap uses `new Date()` for every URL on every build, which makes every URL look freshly modified even if the page did not change. Use meaningful last-modified data or omit it.
3. Sitemap inclusion is built from navigation plus several content arrays. It needs a route-by-route audit for missing indexable service/industry/company pages and accidental inclusion of thin or utility pages.
4. Site configuration still contains `aurozenai@gmail.com` and the Vercel fallback; verify the actual public contact details and domain before release.
5. Organization JSON-LD has an `areaServed` list including broad regions/countries. Only retain markets that AUROZEN genuinely serves. `sameAs` currently points to the product app URL, not necessarily an official company social profile.
6. Service page `FAQPage` schema is present. Keep FAQ content visible and factual, but do not expect FAQ rich results on a normal commercial agency site; Google limits FAQ rich results largely to authoritative government and health sites.
7. Existing portfolio content explicitly labels concepts/prototypes and sample data. Preserve that transparency. Do not describe prototypes as client case studies or imply measured outcomes.
8. There is no evidence in this repository review of Search Console access, verified indexation, crawl statistics, backlink profile, or keyword performance. Those must be checked inside the property.

**Do not claim a ranking guarantee.** Google explicitly states that no SEO trick guarantees first position. The goal is improved eligibility, discoverability, relevance, trust, and qualified conversions.

---

## 2. Business positioning and keyword architecture

Do not target every service with the same generic phrase. Build a distinct search intent cluster for each commercial landing page. Prioritize commercial-intent terms; use informational articles to support them.

### Primary service clusters

| Landing page | Primary intent / topic | Supporting terms (use naturally) |
|---|---|---|
| `/services/ai-consulting` | AI consulting for businesses | AI strategy consulting, AI implementation roadmap, business AI adoption, AI use-case assessment |
| `/services/ai-audit` | AI audit / AI readiness assessment | AI readiness audit, AI system assessment, AI automation opportunity assessment |
| `/services/ai-automation` | AI business process automation | business process automation, workflow automation, n8n automation services, AI workflow integration |
| `/services/ai-agents` | AI agent development | custom AI agents, business AI agents, tool-using agents, agent workflow development |
| `/services/ai-chatbots` | AI chatbot development | custom AI chatbot, website AI chatbot, customer support chatbot, knowledge-based chatbot |
| `/services/rag-knowledge-systems` | RAG / knowledge assistant development | retrieval augmented generation, enterprise knowledge assistant, document Q&A system |
| `/services/ai-voice-agents` | AI voice agent development | AI phone agents, voice automation, inbound call assistant, appointment voice agent |
| `/services/ai-integration` | AI integration services | AI API integration, CRM integration, business software integration |
| `/services/intelligent-business-systems` | AI business systems | connected business systems, AI-enabled operations, business workflow systems |
| `/services/ai-support-maintenance` | AI system maintenance and support | AI application support, agent monitoring, workflow maintenance |

### Geographic strategy

- **International positioning:** Keep the main service pages globally relevant if AUROZEN can actually deliver remotely to the stated markets.
- **Chennai / India:** Establish one truthful company location/contact identity. Use local targeting only where the business genuinely operates and can serve customers. Do not create doorway pages for cities with no local presence.
- **US / UK / Canada / Australia:** Do not publish fake local addresses, fake offices, or cloned city pages. Target these markets through clear international service pages, relevant proof, case studies, and real client references as they are earned.
- Use a single consistent NAP (business name, address, phone) wherever public business details are published. If there is no staffed customer-facing office, do not invent one in LocalBusiness schema or Google Business Profile.

### Keyword mapping rules

- One primary search intent per URL.
- Unique title, H1, intro, and meta description per indexable landing page.
- Do not force exact-match keywords into every heading.
- Avoid pages that differ only by city name or synonyms.
- Internal-link related services contextually, using descriptive anchor text.
- Create service comparisons and implementation guides only when they answer a real buyer question.

---

## 3. Technical SEO workstream

### P0 — Domain and canonical correctness

- Set production environment variable: `NEXT_PUBLIC_SITE_URL=https://aurozenai.com` (without trailing slash).
- Ensure Vercel Production, Preview, and Development environments are deliberately configured. Preview builds must not accidentally emit production canonical URLs unless intended.
- In Hostinger DNS / Vercel, ensure the apex and `www` host resolve and redirect to one preferred host (choose apex or www; this plan assumes apex).
- Enforce one-hop permanent redirects from alternate host and HTTP to `https://aurozenai.com`.
- Verify canonical link tags on home, service, industry, product, work, article, and pagination routes.
- Search the built HTML and sitemap for `aurozenai.vercel.app`; it should not appear in production canonical, Open Graph, JSON-LD, or sitemap URLs.

### P0 — Crawl and index controls

- Confirm `https://aurozenai.com/robots.txt` returns 200 and allows public content.
- Confirm `https://aurozenai.com/sitemap.xml` returns valid XML and includes only canonical, indexable, 200-status URLs.
- Exclude API routes, internal search results, private dashboards, booking utility pages if thin, parameter duplicates, and pages with no unique search value.
- Do not block CSS/JS assets needed for rendering.
- Do not use robots.txt to remove a URL from the index; use `noindex` when removal from search results is intended.
- Ensure all important routes are reachable through crawlable HTML links, not only client-side click handlers.
- Use 301 redirects for retired paths. Avoid redirect chains and soft 404s.
- Every important page should return the correct 200 status and have a self-referencing canonical.

### P1 — Sitemap improvements

Current `src/app/sitemap.ts` sets `lastModified: new Date()` on every URL. Replace with real page-level modification dates maintained in content records, or omit the value when no trustworthy date exists. Do not publish fabricated freshness.

Build sitemap entries from an explicit registry of published routes. Validate:
- Each URL is absolute and uses the canonical production host.
- No duplicate URLs.
- No redirects, 404s, noindex routes, or preview URLs.
- New insight and case-study pages are included only after publication.
- Sitemap is regenerated during deployment.

### P1 — Metadata standards

For every public indexable page:
- Unique descriptive `title`, around 50–60 characters as a working editorial target (not a Google rule).
- Concise unique `description`, accurately describing that page.
- Canonical URL.
- Open Graph title, description, and share image.
- Twitter card metadata.
- One clear, visible H1 that matches the page's actual topic.
- Descriptive image alt text for meaningful images; empty alt for decorative images.
- Avoid repeated generic titles like “Services | AUROZEN AI” on all service detail pages.

### P1 — Structured data

Keep JSON-LD accurate and consistent with visible page content:
- Home page: `Organization` + `WebSite`.
- Service detail pages: `Service` with provider, service type, URL, and genuine areas served.
- Breadcrumbs: add `BreadcrumbList` only where the breadcrumb trail is visible.
- Articles: `Article` or `BlogPosting`, author, dates, headline, image, publisher; only if the article has a real byline and publication/update dates.
- Portfolio: `CreativeWork` or a suitable project type only if the content is genuinely a project record; preserve “concept” / “prototype” status.
- LocalBusiness: only if a real eligible customer-facing business location exists. Otherwise use Organization and publish the real address/contact only where appropriate.

Do not add fake reviews, ratings, awards, clients, certifications, employee counts, or fabricated founding dates. Structured data does not guarantee enhanced appearance.

### P1 — Performance and page experience

Run Lighthouse and PageSpeed Insights on mobile and desktop for:
- Home page
- AI automation service
- AI chatbot service
- AI consulting service
- One industry page
- One insight article

Targets to work toward (not ranking guarantees):
- LCP <= 2.5s
- INP <= 200ms
- CLS <= 0.1
- Reduce oversized images and client-side JavaScript.
- Use Next/Image with width/height and responsive sizes.
- Avoid loading below-fold demos and animation libraries in the critical path.
- Check font loading and avoid layout shift.
- Review third-party booking embeds, analytics, chat widgets, and video embeds.
- Prefer static rendering for content pages.

---

## 4. On-page content and conversion quality

The current homepage headline “Intelligent systems for businesses that actually run” is brand-forward but does not clearly name the business category. Make the first screen explicit.

**Suggested homepage SEO title:**
`AI Automation & Consulting Agency | AUROZEN AI`

**Suggested homepage H1:**
`AI Consulting and Automation for Businesses`

**Suggested first-paragraph direction:**
`AUROZEN AI is an AI consultancy and automation agency helping businesses assess AI opportunities, automate operational workflows, build AI agents and customer assistants, and integrate intelligent systems with existing software.`

Do not simply add words. Make sure the page explains:
- Who the service is for.
- Which business problem it addresses.
- What work is actually delivered.
- What is included and excluded.
- What data / API / access is required.
- How projects are assessed, tested, deployed, and supported.
- What the next step is.
- Genuine evidence: demos, technical notes, screenshots, code, client-approved outcomes, testimonials, and project constraints.

### Trust / E-E-A-T evidence

For a young agency, trust must be earned through verifiable evidence, not inflated copy:
- A detailed About page with the actual company identity, accountable contact, and accurate team information.
- Named authors with real bios and relevant experience on technical articles.
- Original architecture diagrams, reproducible demos, test notes, and engineering standards.
- Portfolio pages clearly separating concepts, prototypes, and paid client work.
- Publish measurable outcomes only when measured and authorized.
- Contact details and policies that match the actual business.
- Cite primary documentation when explaining technical recommendations.

Avoid generic AI-generated articles that repeat public information with no original insight. Google recommends helpful, original, people-first content.

---

## 5. Content plan — first 12 high-value articles

Publish only after subject-matter review and add original diagrams, examples, limitations, and practical instructions.

1. **AI Automation for Small Businesses: What to Automate First** — targets discovery intent; links to AI automation and consulting.
2. **AI Readiness Audit: A Practical Business Checklist** — links to AI audit and consulting.
3. **AI Chatbot vs RAG Knowledge Assistant: What Is the Difference?** — links to chatbots and RAG.
4. **How to Evaluate an AI Agent Before Giving It Business-System Access** — links to AI agents and engineering standards.
5. **n8n Automation: When to Use Webhooks, APIs, and Human Approval** — links to automation and integrations.
6. **AI Voice Agents for Appointment Handling: Architecture, Risks, and Escalation** — links to voice agents and healthcare/real estate only when relevant.
7. **A Practical Framework for Measuring AI Automation ROI** — includes transparent formula and caveats; links to consulting.
8. **RAG Evaluation: How to Test Retrieval Quality and Answer Grounding** — original eval examples; links to RAG.
9. **AI Automation Security: Credentials, Least Privilege, and Audit Logs** — links to engineering standards.
10. **CRM Lead Routing Automation: Reference Architecture and Failure Cases** — links to automation and integrations.
11. **Build vs Buy: A Business Framework for AI Assistants** — links to consulting and VICERO.
12. **AI Implementation Roadmap: Discovery to Production** — links to consulting, audit, and delivery process.

A good article is not a keyword container. Each must add useful original insight.

---

## 6. Local SEO / business identity

- Verify whether AUROZEN has a staffed, customer-facing location eligible for a Google Business Profile.
- If eligible, create/verify one accurate profile. Select the closest real primary category; use secondary categories only when accurate.
- If it is a service-area business, configure it according to Google's rules and hide a residential address when required.
- Add current services, business hours, website, phone, service area, and real photographs.
- Obtain genuine customer reviews after actual work; never buy, incentivize, or fabricate reviews.
- Keep name/address/phone consistent across the website, profile, and legitimate directories.
- Build local landing pages only for genuine locations and meaningful local service offerings.

---

## 7. Google Search Console operating procedure

1. Verify a **Domain property** for `aurozenai.com` using DNS. This covers protocols and subdomains.
2. Confirm the preferred hostname and redirect behavior.
3. Submit `https://aurozenai.com/sitemap.xml`.
4. Inspect the homepage and every key service URL using URL Inspection.
5. Test live URL before requesting indexing.
6. Review Page Indexing for:
   - Crawled — currently not indexed
   - Discovered — currently not indexed
   - Duplicate without user-selected canonical
   - Alternate page with proper canonical
   - Blocked by robots.txt
   - Excluded by noindex
   - Soft 404 / Not found
7. Review Core Web Vitals and HTTPS reports.
8. Review Manual Actions and Security Issues.
9. Use Performance report weekly: Queries, Pages, Countries, Devices, Search appearance; monitor impressions, clicks, CTR, and average position.
10. Annotate deployments and substantial content changes in an SEO change log.
11. Do not repeatedly request indexing for every URL. Fix systemic issues, submit sitemap, inspect priority URLs, then allow crawling.

Search Console metrics are the source of truth for Google's search performance. Third-party SEO scores are diagnostics, not Google's rankings.

---

## 8. Measurement and 90-day execution plan

### Week 1 — Correct foundations
- Verify domain DNS, redirects, canonical host, metadataBase.
- Validate robots and sitemap in production.
- Audit page status codes and index directives.
- Inspect all ten core service pages in GSC.
- Capture baseline Lighthouse / PSI.

### Weeks 2–3 — Strengthen money pages
- Rewrite homepage first screen to state the category and value proposition.
- Review service landing pages for unique intent, proof, content depth, FAQs, CTAs, and internal links.
- Add accurate BreadcrumbList schema where visible.
- Remove or noindex thin duplicate/utility routes when appropriate.
- Fix sitemap last-modified behavior and missing routes.

### Weeks 4–6 — Build proof and content
- Publish first 3–4 high-quality articles.
- Add original technical diagrams and demo notes.
- Add real project pages with project status and measured results where available.
- Establish author / reviewer attribution.

### Weeks 7–12 — Authority and iteration
- Publish the next 4–8 articles based on Search Console query data.
- Earn relevant links from real partners, industry communities, and technical contributions.
- Improve titles/meta descriptions where impressions are high and CTR is weak.
- Expand pages where impressions show relevant long-tail demand.
- Review conversions, not just rankings.

### Scorecard
Track weekly:
- Indexed priority pages / total priority pages.
- Search impressions and clicks.
- Non-brand clicks to service pages.
- Qualified enquiries attributable to organic search.
- Conversion rate from organic landing sessions.
- Core Web Vitals pass rate.
- Referring domains relevant to AI/technology/business topics.
- Search queries where the site is gaining or losing impressions.

---

## 9. Reference framework mapping

The supplied `claude-seo` project advertises specialist coverage for technical SEO, content, schema, sitemap, performance, visual QA, GEO/AEO, agent readiness, local SEO, Google data, backlinks, topic clustering, and search experience optimization. Use these as separate audit workstreams rather than asking one generic “SEO audit” prompt.

Recommended audit passes for AUROZEN:
1. Technical crawl and indexability.
2. Keyword research and intent mapping.
3. Service-page content and conversion review.
4. Schema validation and entity consistency.
5. Sitemap and internal-link graph.
6. Mobile performance and visual QA.
7. Local business identity and citations (only if eligible).
8. Backlink / brand mention review.
9. AI discovery readiness as a secondary channel, not a substitute for Google SEO.
10. GSC + analytics performance review after deployment.

The reference repository is MIT-licensed. If copying its code or skills into this project, retain required license notices and review dependencies and permissions. This plan only borrows its public audit taxonomy.

---

## 10. Release gate — do not call SEO complete until

- [ ] Production canonical host is `https://aurozenai.com`.
- [ ] Apex / www / HTTP redirects are one-hop and consistent.
- [ ] No production metadata emits `vercel.app`.
- [ ] Robots and sitemap are publicly accessible and valid.
- [ ] Sitemap contains only canonical, indexable 200 URLs.
- [ ] All core service pages have unique title, description, H1, canonical and OG fields.
- [ ] JSON-LD validates; all claims match visible page content.
- [ ] No fake location, reviews, clients, certifications, or performance claims.
- [ ] Navigation and internal links make important pages crawlable.
- [ ] Mobile PSI / Lighthouse issues are triaged.
- [ ] Domain property verified in Google Search Console.
- [ ] Sitemap submitted and priority URLs inspected.
- [ ] Baseline performance and conversion reporting saved.

## Sources

- Google Search Essentials: https://developers.google.com/search/docs/essentials
- Google SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Google technical SEO guidance: https://developers.google.com/search/docs/fundamentals/get-started
- Google sitemap overview: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
- Build and submit sitemap: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Organization structured data: https://developers.google.com/search/docs/appearance/structured-data/organization
- LocalBusiness structured data: https://developers.google.com/search/docs/appearance/structured-data/local-business
- Search Console URL Inspection: https://support.google.com/webmasters/answer/12482179
- Search Console Sitemaps report: https://support.google.com/webmasters/answer/7451001
- Reference skill: https://github.com/AgriciDaniel/claude-seo
