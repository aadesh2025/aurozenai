import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/insights/ArticleCard";
import { Hero, Section } from "@/components/ui";
import { createPageMetadata } from "@/lib/seo";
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
  return s ? `/insights?${s}` : "/insights";
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const category = one(sp.category);
  const tag = one(sp.tag);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const filtered = Boolean(category || tag || one(sp.q));
  const base = createPageMetadata({
    pathname: filtered ? "/insights" : listHref({ page }),
    title: category ? `${category} articles` : tag ? `Articles tagged ${tag}` : page > 1 ? `Insights, page ${page}` : "Insights",
    description: "Practical articles on AI consulting, automation, agents, knowledge systems, voice, and integrating AI into existing software.",
    // Search and filter views point search engines at the main listing.
    indexable: !filtered,
  });
  return {
    ...base,
    alternates: { ...base.alternates, types: { "application/rss+xml": [{ url: "/insights/feed.xml", title: "AUROZEN AI Insights" }] } },
  };
}

export default async function Insights({ searchParams }: { searchParams: Promise<SP> }) {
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

  return (
    <>
      <Hero title="Insights" text="Practical writing on AI consulting, automation, agents, knowledge systems, and integration." trail={[["Insights"]]} breadcrumbPath="/insights" />
      <Section>
        <form action="/insights" method="get" role="search" className="flex max-w-md gap-2">
          <label htmlFor="asearch" className="sr-only">Search articles</label>
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <input id="asearch" name="q" defaultValue={q} placeholder="Search articles" className="w-full rounded-md border border-line bg-surface-2 px-3.5 py-3 text-base sm:text-sm" />
          <button type="submit" className="rounded-md border border-line px-4 text-sm hover:border-accent">Search</button>
        </form>

        {categories.length > 1 ? (
          <nav aria-label="Categories" className="mt-6">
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
        ) : null}

        {tag ? (
          <p className="mt-4 text-sm text-muted">
            Tagged <strong className="text-ink">#{tag}</strong> · <Link href={listHref({ category, q })} className="text-accent underline underline-offset-4">clear tag</Link>
          </p>
        ) : null}

        {shown.length ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((a, i) => <ArticleCard key={a.slug} article={a} priority={page === 1 && i < 3} />)}
          </div>
        ) : (
          <div className="card mt-8 p-8 text-center">
            <h2 className="font-ui text-lg font-medium">{all.length ? "No articles match" : "No articles yet"}</h2>
            <p className="mt-2 text-sm text-muted">{all.length ? "Try another search or category." : "New articles will appear here soon."}</p>
            {all.length ? <Link href="/insights" className="mt-4 inline-block text-accent underline underline-offset-4">Show all articles</Link> : null}
          </div>
        )}

        {pages > 1 ? (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-4 text-sm">
            {page > 1 ? <Link rel="prev" href={listHref({ category, tag, q, page: page - 1 })} className="rounded-md border border-line px-4 py-2 hover:border-accent">← Newer</Link> : <span />}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages ? <Link rel="next" href={listHref({ category, tag, q, page: page + 1 })} className="rounded-md border border-line px-4 py-2 hover:border-accent">Older →</Link> : <span />}
          </nav>
        ) : null}

        <p className="mt-10 text-sm text-muted">
          Follow new articles via <a href="/insights/feed.xml" className="text-accent underline underline-offset-4">RSS</a>.
        </p>
      </Section>
    </>
  );
}
