import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { InsightsError } from "./errors";
import { decodeBase64Image, fetchRemoteImage, MAX_IMAGE_BYTES, processImage } from "./images";

const solid = (fmt: "png" | "jpeg" | "webp" | "avif" | "gif") =>
  sharp({ create: { width: 8, height: 8, channels: 3, background: "#5b4bff" } }).toFormat(fmt).toBuffer();

const errCode = async (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof InsightsError ? e.code : String(e)));

describe("image checks", () => {
  it.each(["png", "jpeg", "webp", "avif"] as const)("accepts %s", async (fmt) => {
    const out = await processImage(await solid(fmt));
    expect(out.contentType).toBe(`image/${fmt}`);
    expect(out.width).toBe(8);
  });

  it("rejects GIF, SVG and non-images regardless of what they claim to be", async () => {
    expect(await errCode(processImage(await solid("gif")))).toBe("unsupported_media_type");
    expect(await errCode(processImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')))).toBe("unsupported_media_type");
    expect(await errCode(processImage(Buffer.from("just text")))).toBe("unsupported_media_type");
  });

  it("rejects files over 5 MB", async () => {
    expect(await errCode(processImage(Buffer.alloc(MAX_IMAGE_BYTES + 1)))).toBe("payload_too_large");
  });

  it("strips EXIF metadata, including GPS", async () => {
    const withExif = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#000" } })
      .jpeg()
      .withExif({ IFD0: { Copyright: "secret-owner", Make: "PhoneCo" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "12/1 58/1 0/1" } })
      .toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();
    const out = await processImage(withExif);
    const meta = await sharp(out.buffer).metadata();
    expect(meta.exif).toBeUndefined();
    expect(out.buffer.includes(Buffer.from("secret-owner"))).toBe(false);
  });

  it("decodes base64 and data URLs, and rejects junk", async () => {
    const png = await solid("png");
    expect(decodeBase64Image(png.toString("base64")).equals(png)).toBe(true);
    expect(decodeBase64Image(`data:image/png;base64,${png.toString("base64")}`).equals(png)).toBe(true);
    expect(() => decodeBase64Image("not base64 !!!")).toThrow(InsightsError);
  });

  it("refuses to download from internal addresses", async () => {
    for (const url of ["http://127.0.0.1/a.png", "http://localhost/a.png", "http://169.254.169.254/latest/meta-data", "http://[::1]/a.png", "http://10.0.0.5/a.png", "file:///etc/passwd"]) {
      expect(await errCode(fetchRemoteImage(url))).toBe("bad_request");
    }
  });
});
