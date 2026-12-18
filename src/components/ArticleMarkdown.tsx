import Markdown, { type Components } from "react-markdown";
import { REHYPE_PLUGINS, REMARK_PLUGINS } from "@/lib/insights/markdown";

const components: Components = {
  // Inline images can live on any https host, so they use a plain <img>; the cover image uses next/image.
  // Wrapped in spans (not <figure>) because Markdown puts images inside paragraphs. The alt text doubles as the caption.
  img: (props) => (
    <span className="article-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={props.src} alt={props.alt ?? ""} title={props.title} loading="lazy" decoding="async" />
      {props.alt ? <span className="article-caption">{props.alt}</span> : null}
    </span>
  ),
  table: ({ children }) => (
    <div className="table-scroll" role="region" aria-label="Table" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
};

/** Renders stored article Markdown on the server. Raw HTML in the Markdown is never rendered. */
export function ArticleMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="article-body">
      <Markdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS} components={components}>
        {markdown}
      </Markdown>
    </div>
  );
}
