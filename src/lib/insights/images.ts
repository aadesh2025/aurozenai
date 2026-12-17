import "server-only";
import { randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import sharp from "sharp";
import { InsightsError } from "./errors";
import { isHttpUrl } from "./validation";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
} as const;
type Format = keyof typeof ALLOWED_IMAGE_TYPES;
const EXT: Record<Format, string> = { png: "png", jpeg: "jpg", webp: "webp", avif: "avif" };
const MAX_PIXELS = 40_000_000;

export type ProcessedImage = { buffer: Buffer; contentType: string; ext: string; width: number; height: number };

/**
 * Checks the real file format (not the name or claimed type), then re-encodes it.
 * Re-encoding drops all metadata, including EXIF/GPS location, and applies the photo's rotation.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  if (input.byteLength === 0) throw new InsightsError("bad_request", "The image is empty");
  if (input.byteLength > MAX_IMAGE_BYTES) throw new InsightsError("payload_too_large", "Images must be 5 MB or smaller");

  let format: string | undefined;
  try {
    const meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
    format = meta.format === "heif" && meta.compression === "av1" ? "avif" : meta.format;
  } catch {
    throw new InsightsError("unsupported_media_type", "Only PNG, JPEG, WebP and AVIF images are accepted");
  }
  if (!format || !(format in ALLOWED_IMAGE_TYPES)) {
    throw new InsightsError("unsupported_media_type", "Only PNG, JPEG, WebP and AVIF images are accepted");
  }

  const f = format as Format;
  const pipeline = sharp(input, { limitInputPixels: MAX_PIXELS }).rotate();
  const encoded =
    f === "png" ? pipeline.png({ compressionLevel: 9 }) :
    f === "jpeg" ? pipeline.jpeg({ quality: 85, mozjpeg: true }) :
    f === "webp" ? pipeline.webp({ quality: 85 }) :
    pipeline.avif({ quality: 60 });
  const { data, info } = await encoded.toBuffer({ resolveWithObject: true });
  return { buffer: data, contentType: ALLOWED_IMAGE_TYPES[f], ext: EXT[f], width: info.width, height: info.height };
}

/** Decodes base64 (optionally a data: URL) without accepting more than the size limit. */
export function decodeBase64Image(value: string): Buffer {
  const raw = value.replace(/^data:[^,]*;base64,/, "").replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) throw new InsightsError("bad_request", "base64 is not valid base64");
  if (Math.floor((raw.length * 3) / 4) > MAX_IMAGE_BYTES + 3) throw new InsightsError("payload_too_large", "Images must be 5 MB or smaller");
  return Buffer.from(raw, "base64");
}

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") ||
    v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb") || v6.startsWith("ff");
}

/**
 * Downloads a public image. Refuses non-http(s) URLs, private/internal addresses, redirects,
 * and anything over 5 MB, so the server can't be pointed at internal systems.
 */
export async function fetchRemoteImage(url: string): Promise<Buffer> {
  if (!isHttpUrl(url)) throw new InsightsError("bad_request", "imageUrl must be an http(s) URL");
  const { hostname } = new URL(url);
  const host = hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (!addresses.length) throw new InsightsError("bad_request", "Could not resolve the image host");
  if (addresses.some(isPrivateAddress)) throw new InsightsError("bad_request", "That image host is not allowed");

  let res: Response;
  try {
    res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000), headers: { accept: "image/*" } });
  } catch {
    throw new InsightsError("bad_request", "Could not download the image (redirects are not followed; use the final URL)");
  }
  if (!res.ok || !res.body) throw new InsightsError("bad_request", `Could not download the image (HTTP ${res.status})`);
  if (Number(res.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES) throw new InsightsError("payload_too_large", "Images must be 5 MB or smaller");

  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_IMAGE_BYTES) {
      await reader.cancel();
      throw new InsightsError("payload_too_large", "Images must be 5 MB or smaller");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export type UploadedImage = { url: string; width: number; height: number; contentType: string; markdown: string };

/** Stores a processed image in Vercel Blob under insights/ with a random name. */
export async function storeImage(input: Buffer, alt: string): Promise<UploadedImage> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new InsightsError("service_unavailable", "Image storage is not configured");
  const img = await processImage(input);
  const { put } = await import("@vercel/blob");
  const blob = await put(`insights/${randomUUID()}.${img.ext}`, img.buffer, {
    access: "public",
    contentType: img.contentType,
    addRandomSuffix: false,
    cacheControlMaxAge: 31_536_000,
  });
  const safeAlt = alt.replace(/[[\]\n\r]/g, " ").trim();
  return { url: blob.url, width: img.width, height: img.height, contentType: img.contentType, markdown: `![${safeAlt}](${blob.url})` };
}
