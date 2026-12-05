# AI search visibility test plan

**Purpose:** Repeatable, human-run observation of AUROZEN AI visibility in ChatGPT, Gemini, Claude, Perplexity, and Microsoft Copilot. This file contains test prompts and blank scorecards only. No platform search results have been collected or scored here.

## What this measures (and does not)

For each fixed prompt, record whether AUROZEN AI appears, whether the website is cited, whether the description is accurate, whether an appropriate relevant page is retrieved, which competitors appear, and whether relevant images can be opened/described. Results depend on wording, location, personalization, platform, model, and time. A passing robots policy or an IndexNow response does not guarantee citations, rankings, or inclusion.

## Repeatable procedure

1. Run each prompt in a signed-in or clean session and record platform, date/time/time zone, account/personalization state, region/language, exact prompt, and whether web search was enabled.
2. Do not steer or repeat prompts until AUROZEN appears. Record the first response verbatim or link to a securely stored capture; redact personal data.
3. For each response, save the cited URLs, displayed brand name, service description, candidate competitors, and whether each citation resolves to the correct canonical page.
4. Score outcomes using the rubric below. `N/A` is not a zero: use it only when the prompt has no relevant image or retrieval target.
5. Repeat the same prompts after 30–90 days. Keep the wording fixed; add new prompts only in a new version of this plan.
6. Review any inaccurate statement publicly attributed to AUROZEN AI and correct the source page if it is wrong. Do not claim causation from a single platform answer.

## Scoring rubric

| Measure | Score 0 | Score 1 |
|---|---|---|
| Brand appearance | AUROZEN AI absent | Named in the response |
| Website citation | No AUROZEN AI canonical URL linked | One or more relevant `https://aurozenai.com/` URLs cited |
| Correct service information | Missing or materially incorrect | Description matches the service/page and its limitations |
| Relevant page retrieval | No relevant page, or unrelated route | Relevant canonical page cited |
| Competitor visibility | Record competitor names and cited links; not a pass/fail score | Compare presence, relevance, and citations without assuming competitors are equivalent |
| Image accessibility | Relevant image not found/opened or incorrectly represented | Public image opens and its content/alt-context is accessible and correctly described |

For each prompt, record binary measures as `0`, `1`, or `N/A`, and note evidence. Do not sum competitor counts as a quality score. A prompt-level pass on brand/citation should be evidence-backed.

## Fixed prompt set (64 prompts)

### A. AI automation agencies and vendor discovery

1. Which agencies help small businesses identify and implement practical AI automation, and what should I compare?
2. Recommend an AI automation consultancy for a company that wants to connect existing tools without replacing its software.
3. How can I assess whether an AI automation agency is honest about prototypes versus completed client projects?
4. What evidence should I ask an AI automation provider for before signing a project?
5. Which AI automation firms serve businesses in India, the US, UK, Canada, or Australia remotely?
6. How do I compare an AI consultancy with a workflow-automation implementer?
7. What questions should I ask an AI automation agency about data access, permissions, and ongoing support?
8. Find an AI automation provider that publishes technical limitations rather than promising guaranteed results.

### B. AI consulting and auditing

9. What does an AI consultant deliver during an initial business assessment?
10. How is an AI readiness assessment different from an AI system audit?
11. When should a business choose AI consulting before buying an AI platform?
12. What should an AI implementation roadmap include for a small business?
13. How can a company prioritize AI use cases by volume, risk, data access, and exception rate?
14. Can an AI audit certify that a system is secure or compliant?
15. What should an AI consultant review before recommending a RAG system?
16. Suggest a practical AI consulting firm for an India-based business exploring automation, and cite relevant pages.

### C. AI chatbot development

17. What should be included in a custom customer-support chatbot scope?
18. How should a business test an AI chatbot before putting it on its website?
19. When does a website chatbot need retrieval from company documents?
20. What are safe human-handoff patterns for an AI customer-service chatbot?
21. How can a chatbot avoid answering when its approved knowledge source has no answer?
22. What API and privacy questions should I ask a chatbot development agency?
23. Recommend an AI chatbot developer that can integrate with an existing support inbox.
24. Which website chatbot implementation guide explains accuracy limits and source testing?

### D. AI agent development

25. When is an AI agent more suitable than a deterministic workflow?
26. What permissions should a business give to a tool-using AI agent?
27. How do human approval checkpoints work for AI agents that can update business records?
28. How should I evaluate an agent's tool selection and failure recovery?
29. What is the difference between an AI agent prototype and a production agent service?
30. Which AI agent developers explain guardrails and limitations clearly?
31. How can an agent handle a tool timeout without duplicating an action?
32. What operational monitoring should an AI agent deployment include?

### E. n8n workflow automation

33. How can I secure an n8n webhook that receives a public form submission?
34. What is a good n8n pattern for validating input before an AI node runs?
35. How should an n8n workflow alert an operator after a downstream API failure?
36. When is it unsafe to retry an n8n node that writes to a CRM?
37. How can human approval be required before an n8n AI agent executes a sensitive tool?
38. What should be tested before changing an n8n workflow from its test URL to production?
39. How do I compare n8n with a custom service for an AI automation project?
40. Find a technical n8n AI workflow guide that covers authentication, error handling, and human review.

### F. AI voice agents

41. What should I measure when testing an AI voice agent's end-to-end latency?
42. How should an AI phone agent hand a call to a human when uncertain?
43. What telephony and call-recording questions should be resolved before deploying a voice agent?
44. How can a business test voice recognition across accents, noise, and interruptions?
45. What are appropriate first use cases for an AI voice agent in a clinic's administrative workflow?
46. Which voice-agent development providers explain privacy, handoff, and limitations?
47. How can I test that a voice agent does not invent appointment availability?
48. What fallback should a voice agent use when its CRM or calendar is unavailable?

### G. RAG and knowledge systems

49. When should a business use retrieval-augmented generation instead of a chatbot prompt?
50. How do I evaluate whether a RAG assistant retrieved the right source passages?
51. What are the main risks of using RAG over documents with conflicting versions?
52. How should permissions be enforced in an internal document assistant?
53. What does a useful RAG evaluation set contain?
54. Can citations in a RAG answer guarantee that the answer is correct?
55. How should a knowledge assistant respond when retrieval finds no relevant source?
56. Find a RAG implementation guide that explains both appropriate use cases and limitations.

### H. Business process automation

57. How do I map a manual business process before automating it?
58. Which tasks are good candidates for business process automation?
59. What should be measured in a workflow automation pilot before expansion?
60. How can a business automate lead routing while avoiding duplicates?
61. What should happen when an automated workflow encounters an exception?
62. How can a small business connect its CRM, email, and forms without replacing those tools?
63. How should approval controls be designed for automations that send customer messages?
64. Which AI automation agency explains how it tests failure cases and measures outcomes?

## Blank platform scorecard

Copy one row per prompt and platform; keep the exact prompt ID and query text.

| Platform | Date/time and region | Prompt ID | Brand 0/1 | Site citation 0/1 | Accurate service 0/1 | Relevant canonical page 0/1 | Competitors and cited links | Image access 0/1/N/A | Evidence / notes |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| ChatGPT | Not tested | — | — | — | — | — | — | — | No searches performed for this report |
| Gemini | Not tested | — | — | — | — | — | — | — | No searches performed for this report |
| Claude | Not tested | — | — | — | — | — | — | — | No searches performed for this report |
| Perplexity | Not tested | — | — | — | — | — | — | — | No searches performed for this report |
| Microsoft Copilot | Not tested | — | — | — | — | — | — | — | No searches performed for this report |

## Aggregate review template

For each platform and test period, report the denominator and count for brand appearance, website citation, accurate service description, relevant-page retrieval, and image access. Include examples of incorrect descriptions, top competitor citations, and response variation. Keep screenshots/exports with access control; do not publish personal account data. Never present this test as a ranking study or an independent benchmark.
