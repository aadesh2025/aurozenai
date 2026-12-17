import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleMarkdown } from "@/components/ArticleMarkdown";
import { ArticleCard, CoverImage } from "@/components/insights/ArticleCard";
import { ShareLink } from "@/components/insights/ShareLink";
import { JsonLd } from "@/components/JsonLd";
import { Toc } from "@/components/Toc";
import { Container, FinalCta, Hero, Related, Section } from "@/components/ui";
import { formatArticleDate, toIstDate, toIstIso } from "@/lib/insights/format";
import { extractHeadings } from "@/lib/insights/markdown";
import { articleUrl, getPublishedArticle, getPublishedSummaries } from "@/lib/insights/service";
import { createPageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

type P = { params: Promise<{ slug: string }> };

// Published articles are prerendered at build time; ones published later render on first visit.
// Both are cached until a publish/update/unpublish/delete expires them (see lib/insights/revalidate.ts).
export async function generateStaticParams() {
  return (await getPublishedSummaries()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const a = await getPublishedArticle(slug);
  if (!a) return {};
  const title = a.metaTitle ?? a.title;
  const shareTitle = `${title} | ${SITE.name}`;
  const image = a.coverImageUrl
    ? { url: a.coverImageUrl, alt: a.coverImageAlt ?? a.title }
    : { url: `${SITE.url}/opengraph-image`, width: 1200, height: 630, alt: `${SITE.name} social share image` };
  return {
    ...createPageMetadata({ pathname: `/insights/${a.slug}`, title, description: a.description }),
    authors: [{ name: a.author }],
    keywords: a.tags,
    alternates: {
      canonical: `/insights/${a.slug}`,
      types: { "text/markdown": `/insights/${a.slug}.md`, "application/rss+xml": "/insights/feed.xml" },
    },
    openGraph: {
      type: "article",
      siteName: SITE.name,
      title: shareTitle,
      description: a.description,
      url: `/insights/${a.slug}`,
      images: [image],
      ...(a.publishedAt ? { publishedTime: toIstIso(a.publishedAt) } : {}),
      ...(a.updatedAt ? { modifiedTime: toIstIso(a.updatedAt) } : {}),
      authors: [a.author],
      section: a.category,
      tags: a.tags,
    },
    twitter: { card: "summary_large_image", title: shareTitle, description: a.description, images: [image.url] },
  };
}

export default async function Article({ params }: P) {
  const { slug } = await params;
  const a = await getPublishedArticle(slug);
  if (!a || !a.publishedAt) notFound();

  const all = await getPublishedSummaries();
  const i = all.findIndex((x) => x.slug === a.slug);
  const next = all.length > 1 ? all[(i + 1) % all.length] : null;
  const related = a.relatedSlugs.flatMap((s) => all.filter((x) => x.slug === s && x.slug !== a.slug));
  const headings = extractHeadings(a.bodyMarkdown);
  const url = articleUrl(a.slug);
  const isOrgAuthor = a.author === SITE.name;

  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}/#article`,
    headline: a.title,
    description: a.description,
    articleSection: a.category,
    ...(a.tags.length ? { keywords: a.tags.join(", ") } : {}),
    datePublished: toIstIso(a.publishedAt),
    ...(a.updatedAt ? { dateModified: toIstIso(a.updatedAt) } : {}),
    ...(a.sources.length ? { citation: a.sources.map((s) => s.url) } : {}),
    wordCount: a.bodyMarkdown.split(/\s+/).filter(Boolean).length,
    inLanguage: "en",
    image: [a.coverImageUrl ?? `${SITE.url}/opengraph-image`],
    author: isOrgAuthor
      ? { "@type": "Organization", "@id": `${SITE.url}/#org`, name: SITE.name, url: SITE.url }
      : { "@type": "Person", name: a.author },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE.url}/#org`,
      name: SITE.name,
      url: SITE.url,
      logo: { "@type": "ImageObject", url: `${SITE.url}/logo-mark.png`, width: 256, height: 256 },
    },
    isPartOf: { "@type": "WebSite", "@id": `${SITE.url}/#site`, url: SITE.url, name: SITE.name },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
  };

  return (
    <>
      <JsonLd data={ld} />
      <Hero title={a.title} text={a.description} trail={[["Insights", "/insights"], [a.category]]} breadcrumbPath={`/insights/${a.slug}`} breadcrumbLabel={a.title}>
        <span className="text-sm text-muted">
          {a.readingTimeMinutes} min read · Published <time dateTime={toIstDate(a.publishedAt)}>{formatArticleDate(a.publishedAt)}</time>
          {a.updatedAt ? <> · Updated <time dateTime={toIstDate(a.updatedAt)}>{formatArticleDate(a.updatedAt)}</time></> : null} by {a.author}
        </span>
      </Hero>

      {a.coverImageUrl ? (
        <Container className="pb-12">
          <figure className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-surface md:aspect-[21/9]">
            <CoverImage url={a.coverImageUrl} alt={a.coverImageAlt ?? ""} priority sizes="(min-width: 1280px) 1232px, 100vw" />
          </figure>
        </Container>
      ) : null}

      <Container className="grid gap-12 pb-20 lg:grid-cols-[200px_1fr] lg:gap-16">
        <Toc items={headings} />
        <article className="min-w-0 max-w-2xl">
          {a.takeaways.length ? (
            <div className="card mb-12 p-6">
              <h2 className="font-ui text-sm font-medium text-muted">Key takeaways</h2>
              <ul className="mt-3 space-y-2 text-[15px]">
                {a.takeaways.map((t) => <li key={t} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{t}</li>)}
              </ul>
            </div>
          ) : null}

          <ArticleMarkdown markdown={a.bodyMarkdown} />

          {a.sources.length ? (
            <section aria-labelledby="article-references" className="mt-14 border-t border-line pt-8">
              <h2 id="article-references" className="text-xl font-medium">References</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
                {a.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} rel="noopener noreferrer" className="text-accent underline underline-offset-4">{source.label}</a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8">
            {a.tags.length ? (
              <ul className="flex flex-wrap gap-2" aria-label="Tags">
                {a.tags.map((t) => (
                  <li key={t}>
                    <Link href={`/insights?tag=${encodeURIComponent(t)}`} className="inline-block rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-accent hover:text-ink">#{t}</Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <ShareLink url={url} title={a.title} />
          </div>

          {next ? (
            <Link href={`/insights/${next.slug}`} className="card mt-16 block p-6">
              <span className="text-sm text-muted">Next article</span>
              <span className="mt-1 block font-display text-2xl">{next.title}</span>
            </Link>
          ) : null}
        </article>
      </Container>

      {related.length ? (
        <Section title="Related articles">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ArticleCard key={r.slug} article={r} headingLevel={3} />)}
          </div>
        </Section>
      ) : null}
      {a.relatedServices.length ? <Related slugs={a.relatedServices} /> : null}
      <FinalCta />
    </>
  );
}
