import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { SimpleForm } from "@/components/Forms";
import { Hero, Info, Split } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({ pathname: "/start-project", title: "Start a Project", description: "Tell AUROZEN AI about your AI or automation project and get a tailored response.", indexable: false });

export default function Page() {
  return (
    <>
      <Hero title="Start a Project" text="Tell us what you want to build. We reply by email." trail={[["Contact"], ["Start a Project"]]} breadcrumbPath="/start-project" />
      <Split aside={<Info title="What to include" points={["The problem you want solved.", "The tools and systems involved.", "What a good outcome looks like."]} foot={<>This is not a proposal or a promise of feasibility. Prefer email? <a href={`mailto:${SITE.emails.sales}`} className="text-accent underline underline-offset-4">{SITE.emails.sales}</a></>} />}><SimpleForm form="start-project" messageLabel="Project details" /></Split>
    </>
  );
}
