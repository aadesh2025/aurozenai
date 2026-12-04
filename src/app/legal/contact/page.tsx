import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { Legal } from "@/components/Legal";
import { SITE } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({ pathname: "/legal/contact", title: "Contact and Legal Notices", description: "How to contact AUROZEN AI for general, project, support, privacy, and legal matters." });

export default function Page() {
  return (
    <Legal
      title="Contact and Legal Notices"
      todo={["Exact legal name and structure", "Registration details, if any", "Business address, only if you decide to publish it (do not publish a home address by default)", "Whether formal notices need a specific channel", "A dedicated privacy contact address"]}
      sections={[
        ["Who we are", "AUROZEN AI, an AI consultancy operated from India. Legal name: [TO BE CONFIRMED]. Structure: [TO BE CONFIRMED]. Registration: [IF APPLICABLE]."],
        ["General inquiries", `Use the contact form or email ${SITE.emails.general}.`],
        ["Project inquiries", `Use the Start a Project page or email ${SITE.emails.sales}.`],
        ["Client support", "Existing clients: use the Client Support page."],
        ["Privacy requests", `Email ${SITE.emails.general} with the subject "Privacy request".`],
        ["Formal legal notices", `Send to ${SITE.emails.general}. [A postal address will be added here if required.]`],
      ]}
    />
  );
}
