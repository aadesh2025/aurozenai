import type { Element, Root as HastRoot } from "hast";
import { toString as hastToString } from "hast-util-to-string";
import type { Schema } from "hast-util-sanitize";
import type { Root as MdastRoot, RootContent } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified, type PluggableList } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { YOUTUBE_ID_PATTERN } from "./validation";

export const SITE_HOSTS = new Set(["aurozenai.com", "www.aurozenai.com"]);
export const YOUTUBE_EMBED_PREFIX = "https://www.youtube-nocookie.com/embed/";
const YOUTUBE_SRC = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/;
const IFRAME_ALLOW = "accelerometer; encrypted-media; gyroscope; picture-in-picture";
const CALLOUTS = { note: "Note", tip: "Tip", warning: "Warning" } as const;
type CalloutKind = keyof typeof CALLOUTS;

type DirectiveNode = Extract<RootContent, { type: "containerDirective" | "leafDirective" | "textDirective" }>;

/**
 * Step 1 (Markdown tree): turn the supported shortcodes into plain elements.
 *   ::youtube[Title]{id=VIDEO_ID}   -> youtube-nocookie iframe
 *   :::note / :::tip / :::warning   -> callout box
 * Anything else written with the directive syntax is put back as plain text.
 * A level-1 heading becomes level 2: the page already has the article title as its only h1.
 */
export function remarkInsightsDirectives() {
  return (tree: MdastRoot) => {
    visit(tree, "heading", (node) => {
      if (node.depth === 1) node.depth = 2;
    });
    visit(tree, (node) => {
      if (node.type !== "containerDirective" && node.type !== "leafDirective" && node.type !== "textDirective") return;
      const d = node as DirectiveNode;
      const data = (d.data ??= {});

      if (d.type === "leafDirective" && d.name === "youtube") {
        const id = d.attributes?.id ?? "";
        const title = mdastToString(d).trim() || "YouTube video";
        if (YOUTUBE_ID_PATTERN.test(id)) {
          data.hName = "div";
          data.hProperties = { className: ["video-embed"] };
          data.hChildren = [{
            type: "element",
            tagName: "iframe",
            properties: {
              src: `${YOUTUBE_EMBED_PREFIX}${id}`,
              title,
              allow: IFRAME_ALLOW,
              allowFullScreen: true,
              loading: "lazy",
              referrerPolicy: "strict-origin-when-cross-origin",
            },
            children: [],
          }];
        } else {
          data.hName = "p";
          data.hChildren = [{ type: "text", value: "[Invalid YouTube embed]" }];
        }
        return;
      }

      if (d.type === "containerDirective" && d.name in CALLOUTS) {
        const kind = d.name as CalloutKind;
        const first = d.children[0];
        const hasLabel = first?.type === "paragraph" && Boolean(first.data && "directiveLabel" in first.data && first.data.directiveLabel);
        data.hName = "aside";
        data.hProperties = { className: ["callout", `callout-${kind}`], role: "note" };
        if (hasLabel) {
          (first.data ??= {}).hProperties = { className: ["callout-title"] };
        } else {
          d.children.unshift({ type: "paragraph", data: { hProperties: { className: ["callout-title"] } }, children: [{ type: "text", value: CALLOUTS[kind] }] });
        }
        return;
      }

      // Unknown directive: show what the author typed instead of silently dropping it.
      const label = mdastToString(d);
      const prefix = d.type === "textDirective" ? ":" : d.type === "leafDirective" ? "::" : ":::";
      data.hName = d.type === "textDirective" ? "span" : "p";
      data.hChildren = [{ type: "text", value: `${prefix}${d.name}${label ? `[${label}]` : ""}` }];
    });
  };
}

/** Step 2 (HTML tree): external links get rel="noopener noreferrer". */
export function rehypeExternalLinks() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "a" || typeof node.properties?.href !== "string") return;
      try {
        const u = new URL(node.properties.href);
        if ((u.protocol === "http:" || u.protocol === "https:") && !SITE_HOSTS.has(u.hostname)) {
          node.properties.rel = ["noopener", "noreferrer"];
        }
      } catch {
        // relative or in-page link: leave as is
      }
    });
  };
}

/**
 * Step 3 (runs LAST): strict allowlist. Every tag and attribute not listed here is removed.
 * The only iframe that survives is a youtube-nocookie embed with an 11-character video id.
 */
export const SANITIZE_SCHEMA: Schema = {
  strip: ["script", "style", "noscript", "template"],
  clobber: [],
  tagNames: [
    "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "a", "strong", "em", "del", "code", "pre", "blockquote",
    "ul", "ol", "li", "input", "table", "thead", "tbody", "tr", "th", "td", "img", "sup", "section", "div", "aside", "iframe", "span",
  ],
  ancestors: { li: ["ol", "ul"], tbody: ["table"], thead: ["table"], tr: ["table"], th: ["table"], td: ["table"] },
  attributes: {
    a: ["href", "title", ["rel", "noopener", "noreferrer"], "ariaDescribedBy", "ariaLabel", "dataFootnoteRef", "dataFootnoteBackref", ["id", /^user-content-fnref-[\w-]+$/]],
    img: ["src", "alt", "title"],
    code: [["className", /^language-[\w+-]+$/]],
    input: [["type", "checkbox"], ["disabled", true], "checked"],
    th: [["align", "left", "center", "right"]],
    td: [["align", "left", "center", "right"]],
    ol: ["start"],
    ul: [["className", "contains-task-list"]],
    li: [["className", "task-list-item"], ["id", /^user-content-fn-[\w-]+$/]],
    h2: ["id", ["className", "sr-only"]],
    h3: ["id"], h4: ["id"], h5: ["id"], h6: ["id"],
    p: [["className", "callout-title"]],
    section: ["dataFootnotes", ["className", "footnotes"]],
    aside: [["className", "callout", "callout-note", "callout-tip", "callout-warning"], ["role", "note"]],
    div: [["className", "video-embed"]],
    iframe: [["src", YOUTUBE_SRC], "title", ["allow", IFRAME_ALLOW], ["allowFullScreen", true], ["loading", "lazy"], ["referrerPolicy", "strict-origin-when-cross-origin"]],
  },
  required: { input: { type: "checkbox", disabled: true } },
  protocols: { href: ["http", "https", "mailto"], src: ["https", "http"] },
};

export const REMARK_PLUGINS: PluggableList = [remarkGfm, remarkDirective, remarkInsightsDirectives];
export const REHYPE_PLUGINS: PluggableList = [rehypeSlug, rehypeExternalLinks, [rehypeSanitize, SANITIZE_SCHEMA]];

function toSafeHast(markdown: string): HastRoot {
  const processor = unified().use(remarkParse).use(REMARK_PLUGINS).use(remarkRehype).use(REHYPE_PLUGINS);
  return processor.runSync(processor.parse(markdown)) as HastRoot;
}

/** The h2 headings exactly as the article page renders them (same ids), for the table of contents. */
export type ArticleHeading = { id: string; label: string; level: 2 | 3 };

/** Topics (h2) and subtopics (h3) for the "On this page" list. Ids match the rendered headings. */
export function extractHeadings(markdown: string): ArticleHeading[] {
  const out: ArticleHeading[] = [];
  visit(toSafeHast(markdown), "element", (node: Element) => {
    if ((node.tagName === "h2" || node.tagName === "h3") && typeof node.properties?.id === "string" && !node.properties.className) {
      out.push({ id: node.properties.id, label: hastToString(node).trim(), level: node.tagName === "h2" ? 2 : 3 });
    }
  });
  return out;
}

/** A question and its answer, as written under the article's FAQ section. */
export type ArticleFaq = { question: string; answer: string };

const FAQ_HEADING = /^(frequently asked questions|faqs?)$/i;

/** Readable text of one block: paragraphs, list items and table cells are joined with spaces, not glued together. */
function blockText(node: RootContent): string {
  const parts: string[] = [];
  visit(node, (n) => {
    if (n.type === "paragraph" || n.type === "code" || n.type === "tableCell") {
      parts.push(mdastToString(n));
      return SKIP;
    }
  });
  return parts.length ? parts.join(" ") : mdastToString(node);
}

/**
 * Questions and answers for FAQPage structured data.
 * Reads the `## Frequently asked questions` (or `## FAQ`) section: each `###` heading is a question and the
 * text under it, up to the next `###` or `##`, is its answer. Empty answers are skipped.
 */
export function extractFaqs(markdown: string): ArticleFaq[] {
  const tree = unified().use(remarkParse).use(remarkGfm).use(remarkDirective).parse(markdown);
  const out: ArticleFaq[] = [];
  let inFaq = false;
  let current: { question: string; parts: string[] } | null = null;
  const flush = () => {
    const answer = current?.parts.join(" ").replace(/\s+/g, " ").trim();
    if (current && current.question && answer) out.push({ question: current.question, answer });
    current = null;
  };
  for (const node of tree.children) {
    if (node.type === "heading" && node.depth <= 2) {
      flush();
      inFaq = FAQ_HEADING.test(mdastToString(node).trim());
      continue;
    }
    if (!inFaq) continue;
    if (node.type === "heading" && node.depth === 3) {
      flush();
      current = { question: mdastToString(node).trim(), parts: [] };
      continue;
    }
    if (current) current.parts.push(blockText(node));
  }
  flush();
  return out;
}

/** Plain-text version of the body, used for word counts. */
export function markdownToPlainText(markdown: string): string {
  return mdastToString(unified().use(remarkParse).use(remarkGfm).parse(markdown));
}

/** Same formula the original article pages used. */
export function readingTimeMinutes(markdown: string): number {
  const words = markdownToPlainText(markdown).split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 200));
}
