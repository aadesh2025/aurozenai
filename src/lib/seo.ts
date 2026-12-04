import type { Metadata } from "next";
import { SITE } from "./site";

type PageMetadataInput = {
  pathname: string;
  title: string;
  description: string;
  indexable?: boolean;
};

export function createPageMetadata({
  pathname,
  title,
  description,
  indexable = true,
}: PageMetadataInput): Metadata {
  const shareTitle = title.includes(SITE.name) ? title : `${title} | ${SITE.name}`;

  return {
    title,
    description,
    alternates: { canonical: pathname },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: shareTitle,
      description,
      url: pathname,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name} social share image` }],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: ["/opengraph-image"] },
    ...(!indexable ? { robots: { index: false, follow: true } } : {}),
  };
}
