import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES } from "@/lib/articles";
import { Container, FinalCta, Hero, Related } from "@/components/ui";
import { Toc } from "@/components/Toc";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";
import { createPageMetadata } from "@/lib/seo";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return {};
  const title = a.metaTitle ?? a.title;
  const baseMetadata = createPageMetadata({
    pathname: `/insights/${a.slug}`,
    title,
    description: a.intro,
  });
  return {
    ...baseMetadata,
    openGraph: {
      type: "article",
      siteName: "AUROZEN AI",
      title: `${title} | AUROZEN AI`,
      description: a.intro,
      url: `/insights/${a.slug}`,
      images: [{ url: `${SITE.url}/opengraph-image`, width: 1200, height: 630, alt: `${SITE.name} social share image` }],
      publishedTime: toArticleDateTime(a.date),
      ...(a.dateModified ? { modifiedTime: toArticleDateTime(a.dateModified) } : {}),
      authors: ["AUROZEN AI"],
      section: a.category,
    },
    twitter: { card: "summary_large_image", title: `${title} | AUROZEN AI`, description: a.intro, images: [`${SITE.url}/opengraph-image`] },
  };
}

const toArticleDateTime = (date: string) =>
  /^\\d{4}-\\d{2}-\\d{2}$/.test(date) ? `${date}T00:00:00+05:30` : date;

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export default async function Article({ params }: P) {
  const { slug } = await params;
  const i = ARTICLES.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const a = ARTICLES[i];
  const next = ARTICLES[(i + 1) % ARTICLES.length];
  const words = a.body.flatMap((b) => b.p).join(" ").split(/\s+/).length;
  const url = `${SITE.url}/insights/${a.slug}`;
  const published = new Date(`${a.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}/#article`,
    headline: a.title,
    description: a.intro,
    articleSection: a.category,
    datePublished: toArticleDateTime(a.date),
    ...(a.dateModified ? { dateModified: toArticleDateTime(a.dateModified) } : {}),
    ...(a.sources?.length ? { citation: a.sources.map((source) => source.url) } : {}),
    inLanguage: "en",
    image: [`${SITE.url}/opengraph-image`],
    author: { "@type": "Organization", "@id": `${SITE.url}/#org`, name: SITE.name, url: SITE.url },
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
      <Hero title={a.title} text={a.intro} trail={[["Insights", "/insights"], [a.category]]} breadcrumbPath={`/insights/${a.slug}`} breadcrumbLabel={a.title}>
        <span className="text-sm text-muted">
          {Math.max(2, Math.round(words / 200))} min read · Published <time dateTime={a.date}>{published}</time> by AUROZEN AI
        </span>
      </Hero>
      <Container className="grid gap-12 pb-20 lg:grid-cols-[200px_1fr] lg:gap-16">
        <Toc items={a.body.map((b) => ({ id: slugify(b.h), label: b.h }))} />
        <article className="max-w-2xl">
          <div className="card mb-12 p-6">
            <h2 className="font-ui text-sm font-medium text-muted">Key takeaways</h2>
            <ul className="mt-3 space-y-2 text-[15px]">{a.takeaways.map((t) => <li key={t} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{t}</li>)}</ul>
          </div>
          <div className="space-y-12">
            {a.body.map((b) => (
              <section key={b.h} id={slugify(b.h)} className="scroll-pop scroll-mt-28">
                <h2 className="text-3xl leading-tight md:text-4xl">{b.h}</h2>
                <div className="mt-4 space-y-4 text-[17px] leading-[1.75] text-ink/85">{b.p.map((p) => <p key={p}>{p}</p>)}</div>
              </section>
            ))}
          </div>
          {a.sources?.length ? (
            <section aria-labelledby="article-references" className="mt-14 border-t border-line pt-8">
              <h2 id="article-references" className="text-xl font-medium">References</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
                {a.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} rel="noopener noreferrer" className="text-accent underline underline-offset-4">
                      {source.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <Link href={`/insights/${next.slug}`} className="card mt-16 block p-6">
            <span className="text-sm text-muted">Next article</span>
            <span className="mt-1 block font-display text-2xl">{next.title}</span>
          </Link>
        </article>
      </Container>
      <Related slugs={a.related} />
      <FinalCta />
    </>
  );
}
