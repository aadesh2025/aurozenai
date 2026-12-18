"use client";
import { useEffect, useState } from "react";

type Item = { id: string; label: string; level?: 2 | 3 };

/** Sticky "On this page" list. Items with level 3 are indented as subtopics under their topic. */
export function Toc({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-25% 0px -65% 0px" },
    );
    items.forEach((i) => { const el = document.getElementById(i.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label="On this page" className="sticky top-28 hidden max-h-[calc(100vh-8rem)] self-start overflow-y-auto lg:block">
      <p className="mb-4 text-sm text-muted">On this page</p>
      <ul className="space-y-1 border-l border-line">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              aria-current={active === i.id ? "location" : undefined}
              className={`-ml-px block border-l py-1.5 text-sm leading-snug transition-colors ${i.level === 3 ? "pl-8 text-[13px]" : "pl-4"} ${active === i.id ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
