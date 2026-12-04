import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { Bullets, FinalCta, Hero, Section } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({ pathname: "/products/custom-implementation", title: "SaaS and Custom Implementation", description: "Use VICERO as provided or commission AUROZEN AI to configure, integrate, and extend it for your business." });

export default function Page() {
  return (
    <>
      <Hero title="SaaS and Custom Implementation" text={`Use ${SITE.product.name} as provided, or commission a tailored implementation. Scope is determined after discovery.`} trail={[["Products"], ["Custom Implementation"]]} breadcrumbPath="/products/custom-implementation" />
      <Section title="When a custom implementation helps">
        <Bullets items={["Help configuring the platform", "Knowledge-base setup", "Integration with existing software", "Custom workflows", "Additional business-specific functionality", "Deployment guidance", "Ongoing support"]} />
      </Section>
      <Section>
        <p className="text-sm text-muted">For website development and implementation enquiries, email <a href={`mailto:${SITE.emails.sales}`} className="text-accent underline underline-offset-4">{SITE.emails.sales}</a>.</p>
      </Section>
      <FinalCta title="Discuss your implementation" label="Start a project" href="/start-project" />
    </>
  );
}
