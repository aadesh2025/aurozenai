# AUROZEN AI 90-day content strategy

**Planning window:** 2026-12-05 to 2027-03-05
**Objective:** Strengthen topical coverage for AI consulting, automation, agents, chatbots, n8n, voice systems, RAG/knowledge systems, and business process automation without creating thin or duplicate pages.

## Current inventory and gaps

The site has five pre-existing insight articles covering automation opportunity selection, audit vs consulting, RAG fit, software integration, and voice-agent evaluation. The new n8n guide fills a clear search-intent gap; it explains webhook security, validation, failure handling, approval, and testing, with links to official n8n documentation. It is an educational design guide, not a client case study.

Before expanding the library, use Search Console and Bing query/page data to confirm demand and identify cannibalization. The repository alone cannot show actual query volume, rankings, conversion rates, or competitor visibility. Do not create near-duplicate location pages or multiple generic articles targeting the same service phrase.

## Publishing principles

- Publish only after subject-matter review, link checks, and a factual claim review.
- Start from a real reader task and define one primary intent per article.
- Include explicit scope, limitations, examples labeled illustrative, and links to relevant service/FAQ pages.
- Cite primary technical documentation for platform behavior; record review dates and update only after material review.
- Do not add a byline, credentials, client examples, quotes, benchmarks, or results unless supplied and verified.
- The calendar is a proposed schedule, not a promise that content is already written or published.

## Calendar

| Week | Target date | Topic / deliverable | Search intent and distinctive value | Internal links / proof needed |
|---:|---|---|---|---|
| 1 | Dec 5, 2026 | Published: **How to Build Safer n8n AI Workflows** | Practical implementation choices for webhook auth, validation, error routes, approval, and evaluation. | `/services/ai-automation`, `/services/ai-integration`, `/services/ai-agents`; cite n8n primary docs. |
| 2 | Dec 12 | Update existing AI automation opportunity article | Add a reusable candidate-scoring worksheet with frequency, effort, error cost, exception rate, data access, and reversibility; clearly label a worked example as illustrative. | `/services/ai-automation`, `/services/ai-consulting`; no fabricated savings. |
| 3 | Dec 19 | “AI agent or deterministic workflow?” decision guide | Help technical buyers choose an agent only when flexible language/task selection justifies it; show fixed workflow, tool-call, approval, and fallback boundaries. | `/services/ai-agents`, `/services/ai-automation`; include a decision table and risk examples. |
| 4 | Dec 26 | Editorial review week; no forced publication | Verify old dates, claims, official links, route canonicals, and stale references across existing content. | Owner confirms publication history; remove or correct unsupported dates. |
| 5 | Jan 2, 2027 | AI chatbot implementation checklist for a website | Buyer-facing checklist for content freshness, scope, handoff, privacy, evaluation, and launch readiness. | `/services/ai-chatbots`, `/services/rag-knowledge-systems`, `/resources/faq`; use a sample test matrix, no conversion claims. |
| 6 | Jan 9 | “How to evaluate a RAG knowledge assistant” | Explain retrieval recall, citation correctness, groundedness, permissions, refusal behavior, and regression testing. | `/services/rag-knowledge-systems`, `/work/knowledge-assistant`; identify prototype limitations. |
| 7 | Jan 16 | “AI voice-agent pilot readiness” | Extend the existing voice article with an auditable test plan for latency, interruptions, accents, telephony failure, handoff, and consent. | `/services/ai-voice-agents`; cite provider/telephony docs only after a real stack is selected. |
| 8 | Jan 23 | “Business process automation: map before you automate” | Show event, owner, inputs, exceptions, system boundaries, controls, and measures in a process map. | `/services/ai-automation`, `/industries/smbs`; include a downloadable or on-page blank worksheet only if maintained. |
| 9 | Jan 30 | Review existing AI audit vs consulting guide | Add a “which engagement fits?” decision flow and explicit non-certification boundaries. | `/services/ai-audit`, `/services/ai-consulting`; align with actual engagement offerings. |
| 10 | Feb 6 | “Connecting n8n to a CRM safely” | Technical integration guide around webhook/API credentials, field mapping, idempotency, rate limits, retries, and auditability. | `/services/ai-integration`, `/services/ai-automation`; only claim tested integrations when tested. |
| 11 | Feb 13 | “Human approval patterns for AI agents” | Compare draft-only, approval-before-write, scoped tool permissions, and escalation patterns. | `/services/ai-agents`, `/engineering-standards`; cite current vendor docs and state that review does not eliminate risk. |
| 12 | Feb 20 | Consolidate internal linking and topic hubs | Improve the Insights hub and service-page resource links based on Search Console queries; add no page unless a distinct unmet need is demonstrated. | GSC/Bing query data and owner review required. |
| 13 | Feb 27–Mar 5 | 90-day measurement and refresh | Compare impressions, clicks, query coverage, indexed canonicals, qualified contacts, and content maintenance effort against the baseline. | Export GSC/Bing data; do not infer conversions from impressions alone. |

## Topic priority

1. **n8n and safe workflow automation:** distinct tool-specific high-intent gap; first article is now published in the repository.
2. **AI agent vs workflow selection:** clarifies scope and risk; links to existing service pages.
3. **Chatbot/RAG evaluation:** builds technical trust through test methods rather than unsupported accuracy claims.
4. **Voice-agent readiness:** extends existing coverage with measurable, use-case-specific testing.
5. **Business process automation:** creates the bridge from operational problem discovery to implementation.

## Measurement and stop rules

Capture a Search Console/Bing baseline before interpreting changes. Review query-to-page mapping, impressions, clicks, average position, excluded URLs, crawl errors, and qualified enquiries at day 30/60/90. Search engine reports may lag. If two pages serve the same intent, consolidate or differentiate them before adding another. Pause planned content if a source changes, the company cannot substantiate the claims, or an owner cannot review technical accuracy.
