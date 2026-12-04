import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Hero } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({ pathname: "/book-consultation", title: "Book a Consultation", description: "Book a call with AUROZEN AI about your process, your tools, and whether AI fits." });

export default function Page() {
  return (
    <>
      <Hero title="Book a consultation" text="Pick a time that suits you. No obligation." trail={[["Consulting & Auditing"], ["Book a Consultation"]]} breadcrumbPath="/book-consultation" />
      <section className="mx-auto w-full max-w-7xl px-6 pb-20">
        <div className="grid gap-4 md:grid-cols-2">
          {SITE.bookings.filter((b) => b.audience === "client").map((b) => (
            <Link key={b.slug} href={`/book/${b.slug}`} className="card block p-7 transition hover:-translate-y-0.5">
              <span className="font-mono text-xs text-accent">{b.mins}</span>
              <h2 className="mt-2 text-2xl">{b.title}</h2>
              <p className="mt-2 text-muted">{b.text}</p>
              <span className="mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper">Choose a time</span>
            </Link>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">Prefer to see every option? <a href={SITE.calProfile} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">Talk with me →</a>. For consultation questions, email <a href={`mailto:${SITE.emails.sales}`} className="text-accent underline underline-offset-4">{SITE.emails.sales}</a>.</p>
      </section>
    </>
  );
}
