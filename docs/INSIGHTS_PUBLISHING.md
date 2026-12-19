# Publishing Insights articles

This guide explains how the AUROZEN AI blog (`/blog`) works and how you publish to it.
You do not need to write code. You publish by asking an AI tool (Claude Code or Cursor) to do it,
or by sending simple web requests.

---

## 1. How it works, in one minute

- Articles live in a **database** (Neon Postgres, connected through Vercel). Images live in **Vercel Blob** storage.
- The public site reads published articles from the database. Drafts, unpublished and deleted articles are never shown (they return "page not found").
- Only someone holding your **admin token** (a long secret password) can create, edit, publish, unpublish or delete.
- There are two doors, both protected by the same token:
  - **MCP** at `https://aurozenai.com/api/mcp`, for AI tools like Claude Code and Cursor.
  - **REST API** at `https://aurozenai.com/api/articles`, for scripts or tools like curl.
- When you publish, update or unpublish, the article page, the `/blog` list, the sitemap, the RSS feed and `llms.txt` update **within seconds**. No redeploy needed.
- Every change is recorded in an audit log (what, which article, through MCP or API, and a scrambled IP).
- Each IP address may make at most **60 write requests per minute**. An AI tool uses about 1 to 3 requests per action, so this only matters if something goes wrong in a loop.

---

## 2. Settings in Vercel (environment variables)

These are set in Vercel → your project **aurozenai** → **Settings → Environment Variables**.

| Name | What it is | Status |
|---|---|---|
| `DATABASE_URL` | Address of the Neon database `aurozen-insights-db` | Added automatically by the Neon integration (all environments) |
| `BLOB_READ_WRITE_TOKEN` | Key for the image store `aurozen-insights-images` | Added automatically (Production + Preview) |
| `INSIGHTS_ADMIN_TOKEN` | Your admin token | Added (Production + Preview, marked *Sensitive*) |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` | Rate limiting (already used by the contact form) | Production only. **Add them to Preview too** if you want to publish from preview deployments; without them, writes on Preview are refused for safety. |

Changing an environment variable only takes effect after the next deployment.

### Where your admin token is

A copy is in the project folder, in the file **`.env.insights-admin-token.local`**.
This file is never uploaded to GitHub (git ignores it). Open it with Notepad to copy the token.
Store it in your password manager, then you can delete that file.

### How to make a new token

Open PowerShell and run:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

It prints a random 43-character secret. Anything at least 32 characters long works; the system rejects shorter tokens.

---

## 3. Connect Claude Code (MCP)

Run this once in a terminal, replacing `YOUR_TOKEN` with your admin token:

```bash
claude mcp add --transport http aurozen-insights https://aurozenai.com/api/mcp --header "Authorization: Bearer YOUR_TOKEN"
```

Then in Claude Code type `/mcp` to check that **aurozen-insights** is connected.
You can now say things like:

- "List my Insights drafts."
- "Write a draft article about choosing between n8n and custom code, category AI Automation, with three takeaways and two sources."
- "Upload this image as the cover: C:\path\photo.jpg, alt text 'Team reviewing a workflow'."
- "Publish the article `n8n-vs-custom-code`."
- "Unpublish `n8n-vs-custom-code`."

The tools Claude sees:

| Tool | What it does |
|---|---|
| `list_articles` | List articles (filter by status, category, tag) |
| `get_article` | Read one article including its full text |
| `create_draft` | Create a new **draft** (never publishes) |
| `update_article` | Change some fields of an article |
| `upload_image` | Upload an image (file as base64, or a public image URL), get back its address and a ready-to-paste Markdown line |
| `publish_article` | Make it public; returns the live link |
| `unpublish_article` | Take it offline (page shows "not found"); can be published again |
| `delete_article` | Remove it (kept in the database for safety, but gone from the site; its URL cannot be reused) |

## 4. Connect Cursor (MCP)

In Cursor: **Settings → MCP → Add new MCP server**, or edit the file `%USERPROFILE%\.cursor\mcp.json`:

```json
{
  "mcpServers": {
    "aurozen-insights": {
      "url": "https://aurozenai.com/api/mcp",
      "headers": { "Authorization": "Bearer YOUR_TOKEN" }
    }
  }
}
```

Restart Cursor. The same tools appear in Cursor's agent.

---

## 4b. Connect claude.ai or Claude Duet (OAuth, no token pasted)

claude.ai custom connectors sign in with OAuth instead of a fixed token. This site supports that at the same address, `https://aurozenai.com/api/mcp`. Claude Code, Cursor, scripts and the REST API keep working with the admin token exactly as before.

**One-time setup (after this change is deployed and the database migration has run, see below):**

1. In claude.ai, go to Settings, then Connectors, then **Add custom connector**.
2. Name: `AUROZEN Insights`. URL: `https://aurozenai.com/api/mcp`. Leave any client ID and secret fields empty (the connector registers itself).
3. Click **Connect**. A page on aurozenai.com opens and asks for your **admin token** (the same `INSIGHTS_ADMIN_TOKEN` as above). Type it there, and only there. Click **Approve connection**.
4. You return to claude.ai, connected. Ask: "List my blog articles."

**What is stored:** only hashed codes and tokens, in your Neon database. Access tokens last 1 hour and refresh themselves. A refresh token that is used twice disconnects the app.

**See and disconnect connected apps** (admin token required; run in Git Bash):

```bash
curl -s https://aurozenai.com/api/oauth/connections -H "Authorization: Bearer $TOKEN"
curl -s -X DELETE https://aurozenai.com/api/oauth/connections/<id> -H "Authorization: Bearer $TOKEN"
curl -s -X DELETE https://aurozenai.com/api/oauth/connections -H "Authorization: Bearer $TOKEN"   # disconnect everything
```

Rotating the admin token (section 9) does not disconnect OAuth apps. Run the last command above as well.

**Database migration:** this feature adds three tables (`oauth_clients`, `oauth_codes`, `oauth_tokens`). Run `npm run db:migrate` with the production `DATABASE_URL` once, before relying on OAuth. It only adds tables; it does not touch articles. Until then, the admin token keeps working and OAuth sign-in simply fails.

**Preview deployments:** OAuth metadata uses the address a preview is reached at, so it can be tried there, but registrations and tokens are stored in the same database as production.

## 5. REST API examples (curl)

Replace `YOUR_TOKEN`. On Windows, run these in **Git Bash** (PowerShell treats `curl` differently).

```bash
TOKEN=YOUR_TOKEN
SITE=https://aurozenai.com

# Public: list published articles (no token)
curl $SITE/api/articles

# Admin: list everything, including drafts (filters: status=draft|published|archived, category=, tag=)
curl -H "Authorization: Bearer $TOKEN" "$SITE/api/articles?status=draft"

# Create a draft
curl -X POST $SITE/api/articles \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "title": "Choosing between n8n and custom code",
    "description": "When a workflow tool is enough and when a custom service pays off.",
    "category": "AI Automation",
    "tags": ["n8n", "architecture"],
    "takeaways": ["Start with the integration graph", "Count the failure modes", "Plan who owns it"],
    "bodyMarkdown": "## Start with the problem\n\nText here.",
    "sources": [{ "label": "n8n docs", "url": "https://docs.n8n.io/" }]
  }'

# Read one article (any status, with token)
curl -H "Authorization: Bearer $TOKEN" $SITE/api/articles/choosing-between-n8n-and-custom-code

# Change some fields
curl -X PATCH $SITE/api/articles/choosing-between-n8n-and-custom-code \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{ "title": "n8n or custom code? How to choose" }'

# Upload an image (max 5 MB; PNG, JPEG, WebP or AVIF)
curl -X POST $SITE/api/articles/images \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/c/Users/you/Pictures/cover.jpg" -F "alt=Diagram of a workflow"

# Publish / unpublish
curl -X POST -H "Authorization: Bearer $TOKEN" $SITE/api/articles/choosing-between-n8n-and-custom-code/publish
curl -X POST -H "Authorization: Bearer $TOKEN" $SITE/api/articles/choosing-between-n8n-and-custom-code/unpublish

# Delete (soft delete)
curl -X DELETE -H "Authorization: Bearer $TOKEN" $SITE/api/articles/choosing-between-n8n-and-custom-code
```

Every error has the same shape, for example:

```json
{ "error": { "code": "validation_error", "message": "description: Too big: expected string to have <=160 characters" } }
```

Common codes: `unauthorized` (missing or wrong token), `not_found`, `validation_error`, `conflict` (for example the slug is taken), `rate_limited`, `payload_too_large`.

---

## 6. Article fields

| Field | Required | Notes |
|---|---|---|
| `title` | yes | Shown as the page heading |
| `description` | yes | Max **160 characters**. Shown under the title and in Google results |
| `category` | yes | e.g. "AI Automation". Used for the category filter on `/blog` |
| `slug` | no | The URL part: `/blog/<slug>`. Lowercase letters, numbers and single hyphens, max 80. Made from the title if you leave it out. **Cannot change after the first publish** (so links never break) |
| `metaTitle` | no | Shorter title for Google (max 70) |
| `tags` | no | Up to 12 lowercase words |
| `coverImageUrl` + `coverImageAlt` | no | Use the URL from `upload_image`. Alt text is required when there is a cover |
| `bodyMarkdown` | for publishing | The article text, see the syntax below |
| `takeaways` | no | 3 to 5 short bullet points, shown in a "Key takeaways" box |
| `sources` | no | `[{ "label": "...", "url": "https://..." }]`, shown as References |
| `relatedSlugs` | no | Other articles to show as "Related articles" |
| `relatedServices` | no | Service pages to show as "Related capabilities", e.g. `ai-automation` |
| `author` | no | Defaults to "AUROZEN AI" |

---

## 7. Writing the article text (Markdown)

The text is written in **Markdown** (the GitHub style). HTML tags are **not** allowed: they are removed, never run.

~~~markdown
## A section heading            (main sections: these build the "On this page" menu)
### A smaller heading

Normal paragraph with **bold**, *italic*, ~~crossed out~~ and `code`.

[A link](https://example.com)            (only http, https and mailto links work)
[An internal link](/services/ai-audit)

- A bullet list
1. A numbered list
- [x] A ticked checklist item

> A quote

![Alt text describing the image](https://....public.blob.vercel-storage.com/insights/....jpg)

| Column | Column |
|---|---|
| a | b |

```ts
const code = "a code block";
```

:::note
A grey-blue note box.
:::

:::tip[Quick win]
A green tip box with your own title.
:::

:::warning
An orange warning box.
:::

::youtube[Video title]{id=dQw4w9WgXcQ}

A sentence with a footnote.[^1]

[^1]: The footnote text.
~~~

Notes:

- Do not repeat the title as a heading; the page already shows it. A `#` heading is turned into `##`.
- **FAQ for Google and AI search:** add a section headed `## Frequently asked questions` (or `## FAQ`) and write each question as a `###` heading with its answer under it. The article page then adds FAQPage structured data automatically (when there are at least two questions). No extra code or field is needed.
- **YouTube:** use the 11-character ID from the video address (`youtube.com/watch?v=`**`dQw4w9WgXcQ`**). The video loads from youtube-nocookie.com, the privacy-friendly YouTube domain.
- **Images:** upload first (`upload_image`), then paste the Markdown line it returns.
- Links to other websites automatically get `rel="noopener noreferrer"` for safety.

---

## 8. What the public (and Google, and AI tools) see

The blog used to be called Insights and lived at `/insights`. Every old `/insights/...` link now redirects permanently to the same address under `/blog/...`, so nothing breaks and search rankings carry over.

On an article page the text sits on the left (links inline, numbered Sources at the bottom) and a sticky "On this page" list of topics (`##`) and subtopics (`###`) sits on the right. An article without a cover image shows a branded placeholder tile with its category; images inside the text show their alt text as a caption.

| Address | What |
|---|---|
| `/blog` | All published articles, newest first, with category filter, tags, search and pages of 12 |
| `/blog/<slug>` | The article page |
| `/blog/<slug>.md` | The same article as plain Markdown (for AI tools) |
| `/blog/feed.xml` | RSS feed |
| `/sitemap.xml` | Includes every published article with its last-changed date |
| `/llms.txt` | Summary for AI assistants, listing every published article automatically |

---

## 9. If the token leaks: rotate it

Do this straight away. It takes about five minutes.

1. Make a new token (section 2).
2. In Vercel → aurozenai → **Settings → Environment Variables**, find `INSIGHTS_ADMIN_TOKEN`, click the **⋯** menu → **Edit**, paste the new value for **Production** and **Preview**, and save.
3. Redeploy: Vercel → **Deployments** → newest production deployment → **⋯** → **Redeploy**. The old token stops working as soon as the redeploy finishes.
4. Update your tools: run `claude mcp remove aurozen-insights`, then the `claude mcp add ...` command from section 3 with the new token; and update Cursor's `mcp.json`.
5. Optional: check the audit log for changes you did not make. Ask Claude Code: "Show me the last 50 rows of the audit_log table in the Neon database", or open the Neon console from Vercel → Storage → aurozen-insights-db → **Open in Neon** → Tables → `audit_log`.

---

## 10. For developers

- Code: `src/lib/insights/` (`service.ts` is the single entry point used by the MCP route, the REST routes and the pages).
- Tests: `npm test`. Database migrations: `npm run db:generate` after changing `schema.ts`, then `npm run db:migrate`.
- Local development without touching the real database: set `DATABASE_URL=pglite:./.pglite` in `.env.local`. It starts empty; create test articles with the REST API or MCP pointed at `http://localhost:3000`.
- The original hardcoded articles were moved into the database once (December 2026); the one-time migration script was then removed. It is in the git history (`scripts/seed-insights.ts`) if ever needed.
- OAuth for claude.ai custom connectors lives in `src/lib/insights/oauth.ts` (logic), `oauth-http.ts` (metadata and helpers) and `src/app/api/oauth/*`, `src/app/oauth/authorize`, `src/app/.well-known/*` (routes). `/api/mcp` accepts the admin token or an OAuth access token; the tools and the service layer are unchanged.
