import { InsightsError } from "@/lib/insights/errors";
import { MAX_IMAGE_BYTES } from "@/lib/insights/images";
import { handle, json, readJson, requireAdmin } from "@/lib/insights/http";
import { uploadImage, uploadImageBuffer } from "@/lib/insights/service";

export const dynamic = "force-dynamic";

/**
 * POST /api/articles/images
 * - multipart/form-data with fields "file" and "alt", or
 * - JSON { "base64": "...", "alt": "..." } or { "imageUrl": "https://...", "alt": "..." }
 * Returns { image: { url, width, height, contentType, markdown } }.
 */
export const POST = handle(async (request: Request) => {
  const ctx = await requireAdmin(request, "api");
  const type = (request.headers.get("content-type") ?? "").toLowerCase();
  if (type.startsWith("multipart/form-data")) {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES + 64 * 1024) {
      throw new InsightsError("payload_too_large", "Images must be 5 MB or smaller");
    }
    const form = await request.formData();
    const file = form.get("file");
    const alt = form.get("alt");
    if (!(file instanceof File)) throw new InsightsError("bad_request", 'Send the image in a form field named "file"');
    if (typeof alt !== "string" || !alt.trim()) throw new InsightsError("validation_error", 'alt: send alt text in a form field named "alt"');
    if (file.size > MAX_IMAGE_BYTES) throw new InsightsError("payload_too_large", "Images must be 5 MB or smaller");
    return json({ image: await uploadImageBuffer(Buffer.from(await file.arrayBuffer()), alt, ctx) }, 201);
  }
  const body = await readJson(request, Math.ceil(MAX_IMAGE_BYTES * 1.4) + 4096);
  return json({ image: await uploadImage(body, ctx) }, 201);
});
