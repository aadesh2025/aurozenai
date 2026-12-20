import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleMarkdown } from "@/components/ArticleMarkdown";
import { ArticleCard, CoverFrame } from "@/components/insights/ArticleCard";
import { ShareLink } from "@/components/insights/ShareLink";
import { JsonLd } from "@/components/JsonLd";
import { Toc } from "@/components/Toc";
import { Container, Crumbs, FinalCta, Related, Section } from "@/components/ui";
import { formatArticleDate, toIstDate, toIstIso } from "@/lib/insights/format";
import { extractFaqs, extractHeadings } from "@/lib/insights/markdown";
import { articleUrl, getPublishedArticle, getPublishedSummaries } from "@/lib/insights/service";
import { createPageMetadata } from "@/lib/seo";
import { FOUNDER, SITE } from "@/lib/site";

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
    ...createPageMetadata({ pathname: `/blog/${a.slug}`, title, description: a.description }),
    authors: [{ name: a.author }],
    keywords: a.tags,
    alternates: {
      canonical: `/blog/${a.slug}`,
      types: { "text/markdown": `/blog/${a.slug}.md`, "application/rss+xml": "/blog/feed.xml" },
    },
    openGraph: {
      type: "article",
      siteName: SITE.name,
      title: shareTitle,
      description: a.description,
      url: `/blog/${a.slug}`,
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
  const isFounderAuthor = a.author === FOUNDER.name || a.author === FOUNDER.alternateName;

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
      : isFounderAuthor
        ? { "@type": "Person", "@id": FOUNDER.id, name: FOUNDER.name, url: FOUNDER.url, jobTitle: FOUNDER.jobTitle, worksFor: { "@id": `${SITE.url}/#org` }, sameAs: FOUNDER.sameAs }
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

  // An article with a "Frequently asked questions" section also gets FAQPage data for search and AI answer engines.
  const faqs = extractFaqs(a.bodyMarkdown);
  const faqLd = faqs.length >= 2
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${url}/#faq`,
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
      }
    : null;

  const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

  return (
    <>
      <JsonLd data={faqLd ? [ld, faqLd] : ld} />
      <header className="pt-28 md:pt-36">
        <Container>
          <Crumbs trail={[["Blog", "/blog"], [a.category]]} currentPath={`/blog/${a.slug}`} currentLabel={a.title} />
          <div className="mt-8 max-w-3xl">
            <Link href={`/blog?category=${encodeURIComponent(a.category)}`} className="font-mono text-xs uppercase tracking-widest text-accent hover:underline">{a.category}</Link>
            <h1 className="mt-3 text-balance font-display text-4xl leading-[1.1] text-ink sm:text-5xl">{a.title}</h1>
            <p className="mt-5 text-pretty text-xl leading-relaxed text-muted">{a.description}</p>
            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="font-medium text-ink">{a.author}</span>
              <span aria-hidden>·</span>
              <time dateTime={toIstDate(a.publishedAt)}>{formatArticleDate(a.publishedAt)}</time>
              {a.updatedAt ? <><span aria-hidden>·</span><span>Updated <time dateTime={toIstDate(a.updatedAt)}>{formatArticleDate(a.updatedAt)}</time></span></> : null}
              <span aria-hidden>·</span>
              <span>{a.readingTimeMinutes} min read</span>
            </p>
          </div>
        </Container>
      </header>

      <Container className="mt-10">
        <figure>
          <CoverFrame
            article={a}
            priority
            sizes="(min-width: 1280px) 1232px, 100vw"
            className="aspect-[16/9] rounded-2xl border border-line md:aspect-[21/9]"
          />
          {a.coverImageUrl && a.coverImageAlt ? <figcaption className="mt-3 text-sm text-muted">{a.coverImageAlt}</figcaption> : null}
        </figure>
      </Container>

      <Container className="grid gap-12 pb-20 pt-12 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-20">
        <article className="min-w-0 max-w-[44rem]">
          {headings.length > 1 ? (
            <details className="mb-10 rounded-xl border border-line bg-surface-2 p-4 lg:hidden">
              <summary className="cursor-pointer text-sm font-medium text-ink">On this page</summary>
              <ul className="mt-3 space-y-2 text-sm">
                {headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? "pl-4" : ""}>
                    <a href={`#${h.id}`} className="text-muted hover:text-ink">{h.label}</a>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          {a.takeaways.length ? (
            <aside aria-labelledby="article-takeaways" className="mb-12 rounded-2xl border border-line bg-surface-2 p-6">
              <h2 id="article-takeaways" className="font-mono text-xs uppercase tracking-widest text-muted">Key takeaways</h2>
              <ul className="mt-4 space-y-3 text-[16px] leading-relaxed">
                {a.takeaways.map((t) => <li key={t} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{t}</li>)}
              </ul>
            </aside>
          ) : null}

          <ArticleMarkdown markdown={a.bodyMarkdown} />

          {a.sources.length ? (
            <section aria-labelledby="article-sources" className="mt-16 border-t border-line pt-8">
              <h2 id="article-sources" className="font-display text-2xl text-ink">Sources</h2>
              <ol className="mt-5 space-y-3 text-[15px]">
                {a.sources.map((source, n) => (
                  <li key={source.url} className="flex gap-3">
                    <span className="w-6 shrink-0 font-mono text-xs leading-6 text-muted">{n + 1}.</span>
                    <span className="min-w-0">
                      <a href={source.url} rel="noopener noreferrer" className="text-accent underline underline-offset-4">{source.label}</a>
                      <span className="block truncate text-xs text-muted">{hostOf(source.url)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <div className="mt-10 flex flex-col gap-5 border-t border-line pt-8">
            {a.tags.length ? (
              <ul className="flex flex-wrap gap-2" aria-label="Tags">
                {a.tags.map((t) => (
                  <li key={t}>
                    <Link href={`/blog?tag=${encodeURIComponent(t)}`} className="inline-block rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-accent hover:text-ink">#{t}</Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <ShareLink url={url} title={a.title} />
          </div>
        </article>

        <Toc items={headings} />
      </Container>

      {next ? (
        <Container className="pb-16">
          <Link href={`/blog/${next.slug}`} className="group block rounded-2xl border border-line p-6 transition-colors hover:border-violet md:p-8">
            <span className="font-mono text-xs uppercase tracking-widest text-muted">Next article</span>
            <span className="mt-2 block font-display text-2xl text-ink group-hover:underline md:text-3xl">{next.title}</span>
            <span className="mt-2 block max-w-2xl text-[15px] text-muted">{next.description}</span>
          </Link>
        </Container>
      ) : null}

      {related.length ? (
        <Section title="Related articles">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ArticleCard key={r.slug} article={r} headingLevel={3} />)}
          </div>
        </Section>
      ) : null}
      {a.relatedServices.length ? <Related slugs={a.relatedServices} /> : null}
      <FinalCta />
    </>
  );
}
