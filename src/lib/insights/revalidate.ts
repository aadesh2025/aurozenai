import { revalidatePath, revalidateTag } from "next/cache";

/** Cache tag on every public article read. */
export const INSIGHTS_TAG = "insights";

/**
 * Makes a change visible right away: expires cached article data and the pages built from it.
 * Called from Route Handlers, where `{ expire: 0 }` is the documented way to expire data immediately.
 */
export function revalidateInsights(slugs: string[] = []) {
  revalidateTag(INSIGHTS_TAG, { expire: 0 });
  for (const slug of new Set(slugs)) {
    revalidatePath(`/blog/${slug}`);
    revalidatePath(`/blog/${slug}/md`);
  }
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  revalidatePath("/blog/feed.xml");
  revalidatePath("/llms.txt");
}
