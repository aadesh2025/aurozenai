const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://aurozenai.com").replace(/\/+$/, "");
const expectedOrigin = "https://aurozenai.com";
const key = process.env.INDEXNOW_KEY;

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

if (siteUrl !== expectedOrigin) {
  fail(`NEXT_PUBLIC_SITE_URL must be ${expectedOrigin}.`);
} else if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  fail("Set INDEXNOW_KEY to the owner-generated 8–128 character IndexNow key (letters, digits, or hyphens).");
} else {
  try {
    const keyLocation = `${siteUrl}/${key}.txt`;
    const keyResponse = await fetch(keyLocation);
    if (!keyResponse.ok || (await keyResponse.text()).trim() !== key) {
      throw new Error("The public IndexNow key file is missing or does not match INDEXNOW_KEY.");
    }

    const sitemapResponse = await fetch(`${siteUrl}/sitemap.xml`);
    if (!sitemapResponse.ok) throw new Error(`The canonical sitemap returned HTTP ${sitemapResponse.status}.`);
    const xml = await sitemapResponse.text();
    const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)]
      .map((match) => match[1].replaceAll("&amp;", "&").trim())
      .filter((url) => {
        try {
          return new URL(url).origin === expectedOrigin;
        } catch {
          return false;
        }
      });

    if (!urls.length) throw new Error("No canonical URLs were found in the sitemap.");
    if (urls.length > 10_000) throw new Error("IndexNow allows no more than 10,000 URLs per request.");

    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(siteUrl).host,
        key,
        keyLocation,
        urlList: urls,
      }),
    });

    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow returned HTTP ${response.status}; no key or credential values were logged.`);
    }

    console.log(`IndexNow accepted ${urls.length} canonical sitemap URLs (HTTP ${response.status}).`);
    console.log("Acceptance confirms receipt only; it does not guarantee crawling or indexing.");
  } catch (error) {
    fail(error instanceof Error ? error.message : "IndexNow submission failed.");
  }
}
