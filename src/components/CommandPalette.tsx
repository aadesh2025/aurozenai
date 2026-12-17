"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { NAV } from "@/lib/site";
import { SERVICES } from "@/lib/services";
import { INDUSTRIES } from "@/lib/content";

type Item = { label: string; href: string; group: string; hint?: string };

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const [articles, setArticles] = useState<{ slug: string; title: string; description: string }[]>([]);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDivElement>(null);

  const items = useMemo<Item[]>(() => {
    const m = new Map<string, Item>();
    SERVICES.forEach((s) => m.set(`/services/${s.slug}`, { label: s.name, href: `/services/${s.slug}`, group: "Services", hint: s.short }));
    INDUSTRIES.forEach((i) => m.set(`/industries/${i.slug}`, { label: i.name, href: `/industries/${i.slug}`, group: "Industries", hint: i.intro }));
    articles.forEach((a) => m.set(`/insights/${a.slug}`, { label: a.title, href: `/insights/${a.slug}`, group: "Insights", hint: a.description }));
    NAV.forEach((g) => g.items?.forEach((i) => !m.has(i.href) && m.set(i.href, { label: i.label, href: i.href, group: g.label, hint: i.desc })));
    [["Start a project", "/start-project"], ["Contact", "/contact"], ["Legal Centre", "/legal"]].forEach(([label, href]) => m.set(href, { label, href, group: "Quick links" }));
    return [...m.values()];
  }, [articles]);

  // Published articles come from the public API, so new ones appear without a redeploy.
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/articles", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (Array.isArray(d?.articles)) setArticles(d.articles); })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const results = useMemo(() => {
    const t = q.toLowerCase().trim();
    if (!t) return items.slice(0, 9);
    return items.filter((i) => (i.label + " " + (i.hint ?? "") + " " + i.group).toLowerCase().includes(t)).slice(0, 9);
  }, [q, items]);

  useEffect(() => { input.current?.focus(); }, []);

  const go = (h: string) => { onClose(); router.push(h); };
  return (
    <div
      ref={dialog}
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/50 p-4 pt-[14vh] backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const focusable = dialog.current?.querySelectorAll<HTMLElement>('input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!dialog.current?.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Search the site"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl">
        <input
          ref={input}
          value={q}
          onChange={(e) => { setQ(e.target.value); setIdx(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
            if (e.key === "Enter" && results[idx]) go(results[idx].href);
          }}
          placeholder="Search services, industries, articles…"
          className="w-full border-b border-line bg-transparent px-5 py-4 text-base outline-none"
          aria-label="Search"
        />
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.map((r, i) => (
            <li key={r.href}>
              <button onMouseEnter={() => setIdx(i)} onClick={() => go(r.href)} className={`flex w-full items-baseline justify-between gap-4 rounded-2xl px-3 py-2.5 text-left ${i === idx ? "bg-ink/[0.07]" : ""}`}>
                <span><span className="block text-sm font-medium">{r.label}</span>{r.hint && <span className="line-clamp-1 block text-xs text-muted">{r.hint}</span>}</span>
                <span className="shrink-0 text-xs text-muted">{r.group}</span>
              </button>
            </li>
          ))}
          {!results.length && <li className="px-3 py-6 text-center text-sm text-muted">No match. Try a different word, or use the contact page.</li>}
        </ul>
      </div>
    </div>
  );
}
