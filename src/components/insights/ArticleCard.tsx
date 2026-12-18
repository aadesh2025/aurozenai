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

/** Shown wherever an article has no cover image yet: a branded tile with the category. */
export function CoverPlaceholder({ category }: { category: string }) {
  return (
    <div aria-hidden className="absolute inset-0 flex items-end bg-gradient-to-br from-accent/25 via-violet/15 to-surface p-5">
      <div className="grid-bg absolute inset-0 opacity-60" />
      <span className="relative font-mono text-xs uppercase tracking-widest text-ink/70">{category}</span>
    </div>
  );
}

export function CoverFrame({ article, priority = false, sizes, className = "aspect-[16/9]" }: { article: Pick<ArticleSummary, "coverImageUrl" | "coverImageAlt" | "category">; priority?: boolean; sizes: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      {article.coverImageUrl ? <CoverImage url={article.coverImageUrl} alt={article.coverImageAlt ?? ""} priority={priority} sizes={sizes} /> : <CoverPlaceholder category={article.category} />}
    </div>
  );
}

/** Listing card: cover (or placeholder), category, title, description, date and reading time. */
export function ArticleCard({ article, headingLevel = 2, priority = false }: { article: ArticleSummary; headingLevel?: 2 | 3; priority?: boolean }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="group relative flex flex-col">
      <div className="overflow-hidden rounded-2xl border border-line transition-colors group-hover:border-violet">
        <CoverFrame article={article} priority={priority} sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-xs text-muted">
          <span className="font-mono text-accent">{article.category}</span>
          {" · "}
          {article.publishedAt ? <time dateTime={toIstDate(article.publishedAt)}>{formatArticleDate(article.publishedAt)}</time> : null}
        </p>
        <Heading className="mt-2 font-display text-[1.35rem] leading-snug text-ink">
          <Link href={`/blog/${article.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {article.title}
          </Link>
        </Heading>
        <p className="mt-2 line-clamp-3 text-[15px] text-muted">{article.description}</p>
        <p className="mt-3 text-xs text-muted">{article.readingTimeMinutes} min read</p>
      </div>
    </article>
  );
}
