export const EMAILS = {
  founder: "aadesh@aurozenai.com",
  general: "hello@aurozenai.com",
  sales: "sales@aurozenai.com",
  support: "support@aurozenai.com",
  careers: "careers@aurozenai.com",
  partnership: "partnership@aurozenai.com",
} as const;

export const LEAD_FORMS = {
  contact: { recipient: EMAILS.general, label: "General enquiry", subject: "General enquiry" },
  "start-project": { recipient: EMAILS.sales, label: "Project enquiry", subject: "Project enquiry" },
  support: { recipient: EMAILS.support, label: "Support request", subject: "Support request" },
  careers: { recipient: EMAILS.careers, label: "Career application", subject: "Career application" },
  partnership: { recipient: EMAILS.partnership, label: "Partnership enquiry", subject: "Partnership enquiry" },
} as const;

export type LeadForm = keyof typeof LEAD_FORMS;

export function isLeadForm(value: unknown): value is LeadForm {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(LEAD_FORMS, value);
}
