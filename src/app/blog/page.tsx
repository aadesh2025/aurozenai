import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard, CoverFrame } from "@/components/insights/ArticleCard";
import { Container, Section } from "@/components/ui";
import { createPageMetadata } from "@/lib/seo";
import { formatArticleDate, toIstDate } from "@/lib/insights/format";
import { getPublishedSummaries } from "@/lib/insights/service";

const PAGE_SIZE = 12;
type SP = { category?: string | string[]; tag?: string | string[]; q?: string | string[]; page?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function listHref(p: { category?: string; tag?: string; q?: string; page?: number }) {
  const sp = new URLSearchParams();
  if (p.category) sp.set("category", p.category);
  if (p.tag) sp.set("tag", p.tag);
  if (p.q) sp.set("q", p.q);
  if (p.page && p.page > 1) sp.set("page", String(p.page));
  const s = sp.toString();
  return s ? `/blog?${s}` : "/blog";
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const category = one(sp.category);
  const tag = one(sp.tag);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const filtered = Boolean(category || tag || one(sp.q));
  const base = createPageMetadata({
    pathname: filtered ? "/blog" : listHref({ page }),
    title: category ? `${category} articles` : tag ? `Articles tagged ${tag}` : page > 1 ? `Blog, page ${page}` : "Blog",
    description: "Practical articles on AI consulting, automation, agents, knowledge systems, voice, and integrating AI into existing software.",
    // Search and filter views point search engines at the main listing.
    indexable: !filtered,
  });
  return {
    ...base,
    alternates: { ...base.alternates, types: { "application/rss+xml": [{ url: "/blog/feed.xml", title: "AUROZEN AI Blog" }] } },
  };
}

export default async function Blog({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const category = one(sp.category);
  const tag = one(sp.tag)?.toLowerCase();
  const q = one(sp.q)?.slice(0, 100);
  const all = await getPublishedSummaries();

  const categories = [...new Set(all.map((a) => a.category))].sort((a, b) => a.localeCompare(b));
  const needle = q?.toLowerCase();
  const matches = all.filter(
    (a) =>
      (!category || a.category.toLowerCase() === category.toLowerCase()) &&
      (!tag || a.tags.includes(tag)) &&
      (!needle || `${a.title} ${a.description} ${a.category} ${a.tags.join(" ")}`.toLowerCase().includes(needle)),
  );
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(one(sp.page)) || 1));
  const shown = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const chip = (active: boolean) =>
    `inline-block rounded-full border px-3.5 py-1.5 text-sm transition-colors ${active ? "border-accent bg-accent/10 text-ink" : "border-line text-muted hover:border-accent hover:text-ink"}`;

  const featured = page === 1 && !category && !tag && !needle ? shown[0] : undefined;
  const rest = featured ? shown.slice(1) : shown;

  return (
    <>
      <header className="pt-28 md:pt-36">
        <Container>
          <h1 className="font-display text-5xl text-ink sm:text-6xl">Blog</h1>
          <p className="mt-4 max-w-2xl text-pretty text-xl text-muted">Practical writing on AI consulting, automation, agents, knowledge systems, and integration.</p>
        </Container>
      </header>
      <Section>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          {categories.length > 1 ? (
            <nav aria-label="Categories">
              <ul className="flex flex-wrap gap-2">
                <li><Link href={listHref({ q })} className={chip(!category)} aria-current={!category ? "page" : undefined}>All</Link></li>
                {categories.map((c) => {
                  const active = category?.toLowerCase() === c.toLowerCase();
                  return (
                    <li key={c}>
                      <Link href={listHref({ category: c, q })} className={chip(active)} aria-current={active ? "page" : undefined}>{c}</Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : <span />}
          <form action="/blog" method="get" role="search" className="flex w-full max-w-sm gap-2">
            <label htmlFor="asearch" className="sr-only">Search articles</label>
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <input id="asearch" name="q" defaultValue={q} placeholder="Search articles" className="w-full rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-base sm:text-sm" />
            <button type="submit" className="rounded-md border border-line px-4 text-sm hover:border-accent">Search</button>
          </form>
        </div>

        {tag ? (
          <p className="mt-4 text-sm text-muted">
            Tagged <strong className="text-ink">#{tag}</strong> · <Link href={listHref({ category, q })} className="text-accent underline underline-offset-4">clear tag</Link>
          </p>
        ) : null}

        {featured ? (
          <article className="group relative mt-10 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center md:gap-10">
            <div className="overflow-hidden rounded-2xl border border-line transition-colors group-hover:border-violet">
              <CoverFrame article={featured} priority sizes="(min-width: 768px) 60vw, 100vw" className="aspect-[16/9]" />
            </div>
            <div>
              <p className="text-xs text-muted">
                <span className="font-mono uppercase tracking-widest text-accent">{featured.category}</span>
                {featured.publishedAt ? <> · <time dateTime={toIstDate(featured.publishedAt)}>{formatArticleDate(featured.publishedAt)}</time></> : null}
              </p>
              <h2 className="mt-3 text-balance font-display text-3xl leading-tight text-ink md:text-4xl">
                <Link href={`/blog/${featured.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">{featured.title}</Link>
              </h2>
              <p className="mt-3 text-pretty text-lg text-muted">{featured.description}</p>
              <p className="mt-4 text-sm text-muted">{featured.readingTimeMinutes} min read</p>
            </div>
          </article>
        ) : null}

        {rest.length ? (
          <div className={`grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3 ${featured ? "mt-14 border-t border-line pt-12" : "mt-10"}`}>
            {rest.map((a, i) => <ArticleCard key={a.slug} article={a} priority={page === 1 && i < 3} />)}
          </div>
        ) : !featured ? (
          <div className="card mt-8 p-8 text-center">
            <h2 className="font-ui text-lg font-medium">{all.length ? "No articles match" : "No articles yet"}</h2>
            <p className="mt-2 text-sm text-muted">{all.length ? "Try another search or category." : "New articles will appear here soon."}</p>
            {all.length ? <Link href="/blog" className="mt-4 inline-block text-accent underline underline-offset-4">Show all articles</Link> : null}
          </div>
        ) : null}

        {pages > 1 ? (
          <nav aria-label="Pagination" className="mt-12 flex items-center justify-between gap-4 text-sm">
            {page > 1 ? <Link rel="prev" href={listHref({ category, tag, q, page: page - 1 })} className="rounded-md border border-line px-4 py-2 hover:border-accent">← Newer</Link> : <span />}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages ? <Link rel="next" href={listHref({ category, tag, q, page: page + 1 })} className="rounded-md border border-line px-4 py-2 hover:border-accent">Older →</Link> : <span />}
          </nav>
        ) : null}

        <p className="mt-12 text-sm text-muted">
          Follow new articles via <a href="/blog/feed.xml" className="text-accent underline underline-offset-4">RSS</a>.
        </p>
      </Section>
    </>
  );
}
