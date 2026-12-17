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
    revalidatePath(`/insights/${slug}`);
    revalidatePath(`/insights/${slug}/md`);
  }
  revalidatePath("/insights");
  revalidatePath("/sitemap.xml");
  revalidatePath("/insights/feed.xml");
  revalidatePath("/llms.txt");
}
