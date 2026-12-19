import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleMarkdown } from "@/components/ArticleMarkdown";
import { extractFaqs, extractHeadings, readingTimeMinutes } from "./markdown";

const render = (md: string) => renderToStaticMarkup(<ArticleMarkdown markdown={md} />);

describe("sanitizer: dangerous input never renders", () => {
  it("drops <script> tags and their content", () => {
    const html = render("Hello\n\n<script>alert('xss')</script>\n\nInline <script>alert(2)</script> text");
    expect(html).not.toMatch(/<script/i);
    // The block script is removed entirely; inline, only the tags go and the words stay as plain text.
    expect(html).not.toContain("alert('xss')");
    expect(html).toContain("<p>Inline alert(2) text</p>");
    expect(html).toContain("Hello");
  });

  it("drops onerror= and other event handlers", () => {
    const html = render(`<img src="x" onerror="alert(1)">\n\n<a href="https://x.test" onclick="alert(1)">x</a>\n\n![ok](https://img.test/a.png "t")`);
    expect(html).not.toMatch(/onerror|onclick/i);
    expect(html).toContain('src="https://img.test/a.png"');
  });

  it("drops javascript: links in every Markdown form", () => {
    const html = render([
      "[click](javascript:alert(1))",
      "[upper](JAVASCRIPT:alert(1))",
      "[enc](jav&#x61;script:alert(1))",
      "[ref][r]\n\n[r]: javascript:alert(1)",
      "<javascript:alert(1)>",
      "![img](javascript:alert(1))",
      "[data](data:text/html;base64,PHNjcmlwdD4=)",
    ].join("\n\n"));
    // No link or image may point at javascript: or data: (the words may remain as plain text).
    expect(html).not.toMatch(/(href|src)="[^"]*(javascript|data):/i);
    expect(html.match(/<a\b[^>]*>/g)?.every((a) => a === "<a>")).toBe(true);
    expect(html).not.toMatch(/src="(?!https?:)/i);
  });

  it("drops raw HTML iframes, styles and forms", () => {
    const html = render(`<iframe src="https://evil.test"></iframe>\n\n<style>body{display:none}</style>\n\n<form action="https://evil.test"><input name="p"></form>`);
    expect(html).not.toMatch(/<iframe|<style|<form|evil\.test/i);
  });
});

describe("YouTube shortcode", () => {
  it("renders a youtube-nocookie iframe for a valid id", () => {
    const html = render("::youtube[Product demo]{id=dQw4w9WgXcQ}");
    expect(html).toContain('<iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
    expect(html).toContain('title="Product demo"');
    expect(html).toContain('loading="lazy"');
  });
  it("refuses ids that try to escape the embed URL", () => {
    for (const id of ["bad", "dQw4w9WgXcQ?autoplay=1", "../../evil", "x\" onload=\"alert(1)"]) {
      const html = render(`::youtube{id="${id}"}`);
      expect(html).not.toContain("<iframe");
      expect(html).toContain("[Invalid YouTube embed]");
    }
  });
});

describe("formatting", () => {
  it("gives external links rel=noopener noreferrer, but not internal ones", () => {
    const html = render("[ext](https://docs.n8n.io/) [int](https://aurozenai.com/services) [rel](/insights)");
    expect(html).toContain('<a href="https://docs.n8n.io/" rel="noopener noreferrer">ext</a>');
    expect(html).toContain('<a href="https://aurozenai.com/services">int</a>');
    expect(html).toContain('<a href="/insights">rel</a>');
  });

  it("renders GFM tables, task lists, strikethrough and code", () => {
    const html = render("| a | b |\n|:-|-:|\n| 1 | 2 |\n\n- [x] done\n\n~~old~~\n\n```ts\nconst a = 1;\n```");
    expect(html).toContain("<table>");
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("<del>old</del>");
    expect(html).toContain('<code class="language-ts">');
  });

  it("renders callouts and leaves unknown directives as text", () => {
    const html = render(":::tip\nUse a review step.\n:::\n\n:::warning[Careful]\nText\n:::\n\nTime 10:30 and :unknown[thing] here");
    expect(html).toContain('<aside class="callout callout-tip" role="note"><p class="callout-title">Tip</p>');
    expect(html).toContain('<p class="callout-title">Careful</p>');
    const text = html.replace(/<[^>]+>/g, "");
    expect(text).toContain("Time 10:30 and :unknown[thing] here");
  });

  it("turns h1 into h2 and gives headings ids that match the table of contents", () => {
    const md = "# Start here\n\n## Score each candidate\n\n### Detail\n\n## Score each candidate";
    const html = render(md);
    expect(html).not.toContain("<h1");
    expect(extractHeadings(md)).toEqual([
      { id: "start-here", label: "Start here", level: 2 },
      { id: "score-each-candidate", label: "Score each candidate", level: 2 },
      { id: "detail", label: "Detail", level: 3 },
      { id: "score-each-candidate-1", label: "Score each candidate", level: 2 },
    ]);
    for (const h of extractHeadings(md)) expect(html).toContain(`id="${h.id}"`);
  });

  it("computes reading time like the original pages", () => {
    expect(readingTimeMinutes("word ".repeat(100))).toBe(2);
    expect(readingTimeMinutes("word ".repeat(1000))).toBe(5);
  });
});

describe("extractFaqs", () => {
  it("reads questions and answers from the FAQ section only", () => {
    const md = [
      "## Intro", "", "### Not a question", "", "Body text.", "",
      "## Frequently asked questions", "",
      "### What is it?", "", "It is a **thing** with a [link](https://example.com).", "", "More detail.", "",
      "### Empty one?", "",
      "### Why?", "", "- one", "- two", "",
      "## About us", "", "### Who?", "", "Us.",
    ].join("\n");
    expect(extractFaqs(md)).toEqual([
      { question: "What is it?", answer: "It is a thing with a link. More detail." },
      { question: "Why?", answer: "one two" },
    ]);
  });

  it("accepts a plain FAQ heading and returns nothing without one", () => {
    expect(extractFaqs("## FAQ\n\n### Q?\n\nA.")).toEqual([{ question: "Q?", answer: "A." }]);
    expect(extractFaqs("## Intro\n\n### Q?\n\nA.")).toEqual([]);
  });
});
