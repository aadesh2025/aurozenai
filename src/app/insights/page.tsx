import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { ARTICLES } from "@/lib/content";
import { ArticleSearch } from "@/components/Interactive";
import { Hero, Section } from "@/components/ui";

export const metadata: Metadata = createPageMetadata({ pathname: "/insights", title: "Insights", description: "Practical articles on AI consulting, automation, agents, knowledge systems, voice, and integrating AI into existing software." });

export default function Insights() {
  return (
    <>
      <Hero title="Insights" text="Practical writing on AI consulting, automation, agents, knowledge systems, and integration." trail={[["Insights"]]} breadcrumbPath="/insights" />
      <Section>
        <ArticleSearch items={ARTICLES.map(({ slug, title, category, intro }) => ({ slug, title, category, intro }))} />
      </Section>
    </>
  );
}
