/** Articles are dated in India Standard Time (UTC+05:30, no daylight saving). */
const IST_OFFSET_MINUTES = 330;
const pad = (n: number) => String(n).padStart(2, "0");

/** ISO 8601 with an explicit +05:30 offset, e.g. 2026-10-15T00:00:00+05:30 (for JSON-LD and Open Graph). */
export function toIstIso(value: string | Date): string {
  const d = new Date(new Date(value).getTime() + IST_OFFSET_MINUTES * 60_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+05:30`;
}

/** Calendar date in IST, e.g. 2026-10-15. */
export const toIstDate = (value: string | Date) => toIstIso(value).slice(0, 10);

/** Human date in IST, e.g. "15 October 2026". */
export function formatArticleDate(value: string | Date): string {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Midnight IST of a YYYY-MM-DD date, as a Date. */
export function istMidnight(date: string): Date {
  return new Date(`${date}T00:00:00+05:30`);
}

/** True for images stored in this project's Vercel Blob store (safe to pass through next/image). */
export function isBlobImage(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com") && u.pathname.startsWith("/insights/");
  } catch {
    return false;
  }
}

export const escapeXml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
