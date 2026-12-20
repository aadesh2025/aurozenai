import { EMAILS } from "@/lib/emails";

// Single source of truth for site config. Items marked TODO need real values from Aadesh.

// Canonical public origin. Every canonical, sitemap, Open Graph and JSON-LD URL derives from this.
// A trailing slash is stripped so `${SITE.url}/path` can never produce a double slash.
const FALLBACK_URL = "https://aurozenai.com";
const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const CANONICAL_URL = (configuredUrl || FALLBACK_URL).replace(/\/+$/, "");

if (process.env.VERCEL_ENV === "production" && !configuredUrl) {
  throw new Error("NEXT_PUBLIC_SITE_URL must be set to https://aurozenai.com for production deployments");
}

if (CANONICAL_URL !== FALLBACK_URL) {
  throw new Error(`NEXT_PUBLIC_SITE_URL must be ${FALLBACK_URL}`);
}

// The founder as a named, verifiable person. Used for the Organization's founder,
// the About page, and Article author schema when an article is credited to him.
// sameAs lists his own public profiles only.
export const FOUNDER = {
  name: "M.S. Sree Aadesh",
  alternateName: "Aadesh",
  jobTitle: "Founder",
  id: `${CANONICAL_URL}/company/about#founder`,
  url: `${CANONICAL_URL}/company/about`,
  sameAs: [
    "https://www.linkedin.com/in/m-s-sree-aadesh-664a8a369",
    "https://github.com/aadesh2025",
  ],
};

export const SITE = {
  name: "AUROZEN AI",
  url: CANONICAL_URL,
  // Markets AUROZEN can genuinely deliver to. Used by Organization and Service schema.
  markets: [
    { code: "IN", name: "India" },
    { code: "US", name: "United States" },
    { code: "GB", name: "United Kingdom" },
    { code: "CA", name: "Canada" },
    { code: "AU", name: "Australia" },
  ],
  // Official company profiles only. Never point sameAs at a product app.
  social: ["https://www.linkedin.com/company/110106539/"] as string[],
  description:
    "AUROZEN AI is an AI consultancy and automation agency. We assess AI opportunities, automate workflows, and build AI agents, chatbots and knowledge systems.",
  emails: EMAILS,
  // TODO: confirm product name + public URLs for the SaaS
  product: { name: "VICERO", appUrl: "https://vicero-ai.vercel.app/" as string | null },
  calProfile: "https://cal.com/aurozen-ai",
  // Cal.com meeting types. Each gets a full-page embed at /book/[slug].
  bookings: [
    { slug: "discovery-call", title: "Free Discovery Call", mins: "15 min", audience: "client", text: "Discuss your business needs and explore how AUROZEN AI can help with AI, automation, chatbots, or software development." },
    { slug: "ai-consultation", title: "AI & Automation Strategy Consultation", mins: "45 min", audience: "client", text: "Expert guidance on applying AI and automation to your business: challenges, opportunities, and practical solutions." },
    { slug: "business-partnership", title: "Business Partnership Discussion", mins: "30 min", audience: "partner", text: "An introductory conversation about partnerships, sales collaboration, and ways to work with AUROZEN AI." },
  ] as { slug: string; title: string; mins: string; audience: "client" | "partner"; text: string }[],
  clientPortalUrl: null as string | null, // TODO
};

// Pricing policy: consulting and chatbots may show a starting price. Amounts are in USD.
// Set these to the approved amounts, e.g. "$1,500". null => no price is rendered.
export const PRICING = {
  consulting: "$100" as string | null,
  audit: null as string | null,
  chatbots: "$50/month" as string | null,
};

export type NavItem = { label: string; href: string; desc?: string };
export type NavGroup = { label: string; href?: string; items?: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Services",
    items: [
      { label: "AI Consulting", href: "/services/ai-consulting", desc: "Where AI is useful, and what to do first" },
      { label: "AI Auditing", href: "/services/ai-audit", desc: "Structured assessment of readiness and systems" },
      { label: "AI Automation", href: "/services/ai-automation", desc: "Automate repetitive business processes" },
      { label: "AI Agents", href: "/services/ai-agents", desc: "Tool-using agents with approval checkpoints" },
      { label: "AI Chatbots", href: "/services/ai-chatbots", desc: "FAQ to business-integrated assistants" },
      { label: "RAG & Knowledge Systems", href: "/services/rag-knowledge-systems", desc: "AI that works with your own information" },
      { label: "AI Voice Agents", href: "/services/ai-voice-agents", desc: "Custom voice solutions" },
      { label: "AI Integration", href: "/services/ai-integration", desc: "Fit AI into your existing software" },
      { label: "Intelligent Business Systems", href: "/services/intelligent-business-systems", desc: "Combined, cohesive solutions" },
      { label: "Support & Maintenance", href: "/services/ai-support-maintenance", desc: "Ongoing support after deployment" },
    ],
  },
  {
    label: "Solutions",
    items: [
      { label: "Consulting Levels", href: "/consulting/levels" },
      { label: "Audit Types", href: "/auditing/audit-types" },
      { label: "AI Readiness Assessment", href: "/assessment" },
      { label: "Book a Consultation", href: "/book-consultation" },
    ],
  },
  {
    label: "Industries",
    items: [
      { label: "Professional Services", href: "/industries/professional-services" },
      { label: "Healthcare & Clinics", href: "/industries/healthcare" },
      { label: "E-commerce & Retail", href: "/industries/ecommerce" },
      { label: "Real Estate", href: "/industries/real-estate" },
      { label: "Small & Medium Businesses", href: "/industries/smbs" },
    ],
  },
  {
    label: "Our Work",
    items: [
      { label: "Portfolio", href: "/work" },
      { label: "Technology & Integrations", href: "/technology-integrations" },
      { label: "Engineering Standards", href: "/engineering-standards" },
      { label: "VICERO", href: "/products/vicero" },
      { label: "Custom Implementation", href: "/products/custom-implementation" },
    ],
  },
  {
    label: "Blog",
    items: [
      { label: "Latest articles", href: "/blog" },
      { label: "FAQs", href: "/resources/faq" },
    ],
  },
  {
    label: "Company",
    items: [
      { label: "About", href: "/company/about" },
      { label: "Our Approach", href: "/company/approach" },
      { label: "How We Work", href: "/company/how-we-work" },
      { label: "Partner With Us", href: "/partners", desc: "Sales partners, developers, and AI specialists" },
      { label: "Contact", href: "/contact" },
      { label: "Client Support", href: "/support" },
    ],
  },
];

export const PHASES = [
  { name: "Discover", text: "Understand the business, processes, current technology, and desired outcomes." },
  { name: "Assess", text: "Evaluate feasibility, risks, constraints, data availability, integrations, and approaches." },
  { name: "Design", text: "Define the architecture, workflow, components, permissions, and implementation plan." },
  { name: "Build", text: "Implement the agreed solution using suitable technologies." },
  { name: "Integrate", text: "Connect the solution to existing systems where technically feasible." },
  { name: "Validate", text: "Test functionality, integration behavior, failure scenarios, and agreed performance criteria." },
  { name: "Deploy", text: "Deploy to the agreed environment: client-managed, cloud, or another supported arrangement." },
  { name: "Support", text: "Provide the agreed maintenance, troubleshooting, monitoring, and improvements." },
];

export const SERVICE_OPTIONS = [
  "AI Consulting",
  "AI Auditing",
  "AI Automation",
  "AI Agents",
  "AI Chatbots",
  "RAG & Knowledge Systems",
  "AI Voice Agents",
  "AI Integration",
  "Intelligent Business Systems",
  "Support & Maintenance",
  "VICERO / Custom Implementation",
  "Not sure yet",
];
