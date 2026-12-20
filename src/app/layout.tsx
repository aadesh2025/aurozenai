import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CommandPaletteHost } from "@/components/CommandPaletteHost";
import { MobileBar } from "@/components/MobileBar";
import { JsonLd } from "@/components/JsonLd";
import { FOUNDER, SITE } from "@/lib/site";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const grotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap", preload: false });

const TITLE = "AI Automation & Consulting Agency | AUROZEN AI";
const GOOGLE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
const BING_VERIFICATION = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f8" },
    { media: "(prefers-color-scheme: dark)", color: "#090910" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: TITLE, template: "%s | AUROZEN AI" },
  description: SITE.description,
  applicationName: "AUROZEN AI",
  keywords: ["AI consulting", "AI automation", "AI agents", "RAG", "AI chatbots", "AI voice agents", "AI integration", "n8n workflows", "AI audit"],
  authors: [{ name: "AUROZEN AI", url: SITE.url }],
  creator: "AUROZEN AI",
  publisher: "AUROZEN AI",
  category: "Technology",
  // No canonical here: a layout-level canonical is inherited by any page that forgets one.
  // Every indexable page sets its own self-referencing canonical.
  // Share images come from src/app/opengraph-image.tsx and twitter-image.tsx.
  openGraph: { type: "website", siteName: "AUROZEN AI", title: TITLE, description: SITE.description, url: SITE.url, locale: "en" },
  twitter: { card: "summary_large_image", title: TITLE, description: SITE.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: GOOGLE_VERIFICATION || BING_VERIFICATION ? { ...(GOOGLE_VERIFICATION ? { google: GOOGLE_VERIFICATION } : {}), ...(BING_VERIFICATION ? { other: { "msvalidate.01": BING_VERIFICATION } } : {}) } : undefined,
  formatDetection: { telephone: false },
};

// Runs before first paint so there is no flash: saved choice, else the device preference.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

const ORG = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE.url}/#org`,
      name: SITE.name,
      url: SITE.url,
      logo: { "@type": "ImageObject", url: `${SITE.url}/logo-mark.png`, width: 256, height: 256 },
      image: `${SITE.url}/opengraph-image`,
      email: SITE.emails.general,
      description: SITE.description,
      slogan: "Engineering intelligent systems for business growth.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chennai",
        addressRegion: "Tamil Nadu",
        addressCountry: "IN",
      },
      contactPoint: [
        { "@type": "ContactPoint", contactType: "general inquiries", email: SITE.emails.general, url: `${SITE.url}/contact`, availableLanguage: ["en"] },
        { "@type": "ContactPoint", contactType: "sales", email: SITE.emails.sales, url: `${SITE.url}/start-project`, availableLanguage: ["en"] },
        { "@type": "ContactPoint", contactType: "customer support", email: SITE.emails.support, url: `${SITE.url}/support`, availableLanguage: ["en"] },
        { "@type": "ContactPoint", contactType: "careers", email: SITE.emails.careers, url: `${SITE.url}/partners`, availableLanguage: ["en"] },
        { "@type": "ContactPoint", contactType: "partnerships", email: SITE.emails.partnership, url: `${SITE.url}/partners`, availableLanguage: ["en"] },
        { "@type": "ContactPoint", contactType: "founder", email: SITE.emails.founder, url: `${SITE.url}/company/about`, availableLanguage: ["en"] },
      ],
      areaServed: SITE.markets.map((m) => ({ "@type": "Country", name: m.name })),
      knowsAbout: [
        "AI consulting",
        "AI auditing",
        "AI automation",
        "AI agents",
        "AI chatbots",
        "Retrieval-augmented generation",
        "AI voice agents",
        "AI integration",
        "Business process automation",
      ],
      founder: { "@id": FOUNDER.id },
      ...(SITE.social.length ? { sameAs: SITE.social } : {}),
    },
    {
      "@type": "Person",
      "@id": FOUNDER.id,
      name: FOUNDER.name,
      alternateName: FOUNDER.alternateName,
      jobTitle: FOUNDER.jobTitle,
      url: FOUNDER.url,
      worksFor: { "@id": `${SITE.url}/#org` },
      sameAs: FOUNDER.sameAs,
    },
    { "@type": "WebSite", "@id": `${SITE.url}/#site`, url: SITE.url, name: SITE.name, publisher: { "@id": `${SITE.url}/#org` }, inLanguage: "en" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${serif.variable} ${grotesk.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <JsonLd data={ORG} />
      </head>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:rounded focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        <MobileBar />
        <CommandPaletteHost />
      </body>
    </html>
  );
}
