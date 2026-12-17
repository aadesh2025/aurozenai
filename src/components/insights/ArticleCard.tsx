import Image from "next/image";
import Link from "next/link";
import { formatArticleDate, isBlobImage, toIstDate } from "@/lib/insights/format";
import type { ArticleSummary } from "@/lib/insights/service";

export function CoverImage({ url, alt, priority = false, sizes }: { url: string; alt: string; priority?: boolean; sizes: string }) {
  if (isBlobImage(url)) {
    return <Image src={url} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />;
  }
  // Covers hosted elsewhere are shown as-is (next/image only optimizes our own Blob store).
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />;
}

/** Listing card: cover (if any), category, title, description, date and reading time, tags. */
export function ArticleCard({ article, headingLevel = 2, priority = false }: { article: ArticleSummary; headingLevel?: 2 | 3; priority?: boolean }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="card group relative flex flex-col overflow-hidden bg-surface-2 transition-colors hover:border-violet">
      {article.coverImageUrl ? (
        <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-surface">
          <CoverImage url={article.coverImageUrl} alt={article.coverImageAlt ?? ""} priority={priority} sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        <span className="font-mono text-xs text-accent">{article.category}</span>
        <Heading className="mt-1 font-ui text-lg font-medium leading-snug">
          <Link href={`/insights/${article.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {article.title}
          </Link>
        </Heading>
        <p className="mt-2 text-sm text-muted">{article.description}</p>
        <p className="mt-auto pt-5 text-xs text-muted">
          {article.publishedAt ? <time dateTime={toIstDate(article.publishedAt)}>{formatArticleDate(article.publishedAt)}</time> : null}
          {" · "}
          {article.readingTimeMinutes} min read
        </p>
        {article.tags.length ? (
          <ul className="relative z-10 mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
            {article.tags.slice(0, 4).map((t) => (
              <li key={t}>
                <Link href={`/insights?tag=${encodeURIComponent(t)}`} className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted hover:border-accent hover:text-ink">
                  #{t}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
