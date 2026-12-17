/** Writing guide shown to AI clients in the MCP tool descriptions. Keep in sync with docs/INSIGHTS_PUBLISHING.md. */
export const MARKDOWN_GUIDE = `Body format: GitHub-flavoured Markdown. Raw HTML is NOT rendered (it is removed), so never use HTML tags.
- Do not repeat the article title as a heading; the page shows it. Start sections with "## Heading" (h2 drives the table of contents); use "###" for sub-sections. A "#" heading is turned into "##".
- Paragraphs, **bold**, *italic*, ~~strikethrough~~, \`inline code\`, > blockquotes, - lists, 1. numbered lists, - [x] task lists.
- Links: [text](https://example.com). Only http(s) and mailto links work. Internal links can be relative, e.g. [AI audit](/services/ai-audit).
- Images: ![Alt text describing the image](https://...). Use upload_image first and paste the markdown it returns. Alt text is required.
- Tables: | Col | Col |\\n|---|---|\\n| a | b |
- Code blocks: \`\`\`ts ... \`\`\` (language name after the backticks).
- Callouts: a line ":::note", ":::tip" or ":::warning", the content, then a line ":::". Custom title: ":::tip[Quick win]".
- YouTube: a line on its own: ::youtube[Video title]{id=VIDEO_ID} where VIDEO_ID is the 11-character id from the YouTube URL.
- Footnotes: text[^1] and later "[^1]: The note."
Put cited sources in the "sources" field (label + url), not only in the body.`;
