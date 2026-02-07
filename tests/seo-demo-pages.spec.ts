import { test, expect } from "@playwright/test";

test.describe("SEO Demo Pages - Grade F (/testseo-f)", () => {
  test("loads successfully", async ({ page }) => {
    const response = await page.goto("/testseo-f");
    expect(response?.status()).toBe(200);
  });

  test("has NO title tag", async ({ page }) => {
    await page.goto("/testseo-f");
    const title = await page.title();
    expect(title).toBe("");
  });

  test("has NO meta description", async ({ page }) => {
    await page.goto("/testseo-f");
    const metaDesc = await page.$('meta[name="description"]');
    expect(metaDesc).toBeNull();
  });

  test("has NO h1 tag", async ({ page }) => {
    await page.goto("/testseo-f");
    const h1 = await page.$("h1");
    expect(h1).toBeNull();
  });

  test("has NO lang attribute on html", async ({ page }) => {
    await page.goto("/testseo-f");
    const lang = await page.$eval("html", (el) => el.getAttribute("lang"));
    expect(lang).toBeFalsy();
  });

  test("images have NO alt text", async ({ page }) => {
    await page.goto("/testseo-f");
    const images = await page.$$eval("img", (imgs) =>
      imgs.map((img) => img.getAttribute("alt"))
    );
    expect(images.length).toBeGreaterThan(0);
    const allMissingAlt = images.every((alt) => !alt || alt.trim() === "");
    expect(allMissingAlt).toBe(true);
  });
});

test.describe("SEO Demo Pages - Grade E (/testseo-e)", () => {
  test("loads successfully", async ({ page }) => {
    const response = await page.goto("/testseo-e");
    expect(response?.status()).toBe(200);
  });

  test("has a title but it is too short", async ({ page }) => {
    await page.goto("/testseo-e");
    const title = await page.title();
    expect(title.length).toBeGreaterThan(0);
    expect(title.length).toBeLessThan(30);
  });

  test("has NO meta description", async ({ page }) => {
    await page.goto("/testseo-e");
    const metaDesc = await page.$('meta[name="description"]');
    expect(metaDesc).toBeNull();
  });

  test("has NO h1 tag", async ({ page }) => {
    await page.goto("/testseo-e");
    const h1 = await page.$("h1");
    expect(h1).toBeNull();
  });

  test("has lang attribute", async ({ page }) => {
    await page.goto("/testseo-e");
    const lang = await page.$eval("html", (el) => el.getAttribute("lang"));
    expect(lang).toBe("en");
  });
});

test.describe("SEO Demo Pages - Grade D (/testseo-d)", () => {
  test("loads successfully", async ({ page }) => {
    const response = await page.goto("/testseo-d");
    expect(response?.status()).toBe(200);
  });

  test("has title present but short", async ({ page }) => {
    await page.goto("/testseo-d");
    const title = await page.title();
    expect(title.length).toBeGreaterThan(20);
    expect(title.length).toBeLessThan(50);
  });

  test("has meta description but too short", async ({ page }) => {
    await page.goto("/testseo-d");
    const content = await page.$eval(
      'meta[name="description"]',
      (el) => el.getAttribute("content") || ""
    );
    expect(content.length).toBeGreaterThan(0);
    expect(content.length).toBeLessThan(100);
  });

  test("has DUPLICATE h1 tags", async ({ page }) => {
    await page.goto("/testseo-d");
    const h1Count = await page.$$eval("h1", (els) => els.length);
    expect(h1Count).toBeGreaterThan(1);
  });
});

test.describe("SEO Demo Pages - Grade C (/testseo-c)", () => {
  test("loads successfully", async ({ page }) => {
    const response = await page.goto("/testseo-c");
    expect(response?.status()).toBe(200);
  });

  test("has proper title length", async ({ page }) => {
    await page.goto("/testseo-c");
    const title = await page.title();
    expect(title.length).toBeGreaterThan(40);
    expect(title.length).toBeLessThan(80);
  });

  test("has meta description", async ({ page }) => {
    await page.goto("/testseo-c");
    const content = await page.$eval(
      'meta[name="description"]',
      (el) => el.getAttribute("content") || ""
    );
    expect(content.length).toBeGreaterThan(50);
  });

  test("has single h1 tag", async ({ page }) => {
    await page.goto("/testseo-c");
    const h1Count = await page.$$eval("h1", (els) => els.length);
    expect(h1Count).toBe(1);
  });

  test("uses semantic HTML elements", async ({ page }) => {
    await page.goto("/testseo-c");
    const header = await page.$("header");
    const main = await page.$("main");
    const footer = await page.$("footer");
    expect(header).not.toBeNull();
    expect(main).not.toBeNull();
    expect(footer).not.toBeNull();
  });

  test("has NO Open Graph tags", async ({ page }) => {
    await page.goto("/testseo-c");
    const ogTitle = await page.$('meta[property="og:title"]');
    expect(ogTitle).toBeNull();
  });
});

test.describe("SEO Demo Pages - Grade B (/testseo-b)", () => {
  test("loads successfully", async ({ page }) => {
    const response = await page.goto("/testseo-b");
    expect(response?.status()).toBe(200);
  });

  test("has well-optimized title", async ({ page }) => {
    await page.goto("/testseo-b");
    const title = await page.title();
    expect(title.length).toBeGreaterThan(40);
    expect(title.length).toBeLessThanOrEqual(70);
  });

  test("has good meta description length", async ({ page }) => {
    await page.goto("/testseo-b");
    const content = await page.$eval(
      'meta[name="description"]',
      (el) => el.getAttribute("content") || ""
    );
    expect(content.length).toBeGreaterThan(100);
  });

  test("has Open Graph tags", async ({ page }) => {
    await page.goto("/testseo-b");
    const ogTitle = await page.$('meta[property="og:title"]');
    const ogDesc = await page.$('meta[property="og:description"]');
    const ogImage = await page.$('meta[property="og:image"]');
    expect(ogTitle).not.toBeNull();
    expect(ogDesc).not.toBeNull();
    expect(ogImage).not.toBeNull();
  });

  test("all images have alt text", async ({ page }) => {
    await page.goto("/testseo-b");
    const images = await page.$$eval("img", (imgs) =>
      imgs.map((img) => img.getAttribute("alt"))
    );
    expect(images.length).toBeGreaterThan(0);
    const allHaveAlt = images.every((alt) => alt && alt.trim().length > 0);
    expect(allHaveAlt).toBe(true);
  });

  test("has skip navigation link", async ({ page }) => {
    await page.goto("/testseo-b");
    const skipNav = await page.$('a[href="#main-content"]');
    expect(skipNav).not.toBeNull();
  });

  test("has viewport meta tag", async ({ page }) => {
    await page.goto("/testseo-b");
    const viewport = await page.$('meta[name="viewport"]');
    expect(viewport).not.toBeNull();
  });
});

test.describe("SEO Demo Pages - Grade A (/testseo-a)", () => {
  test("loads successfully", async ({ page }) => {
    const response = await page.goto("/testseo-a");
    expect(response?.status()).toBe(200);
  });

  test("has perfectly optimized title", async ({ page }) => {
    await page.goto("/testseo-a");
    const title = await page.title();
    expect(title.length).toBeGreaterThan(50);
    expect(title.length).toBeLessThanOrEqual(80);
  });

  test("has optimal meta description", async ({ page }) => {
    await page.goto("/testseo-a");
    const content = await page.$eval(
      'meta[name="description"]',
      (el) => el.getAttribute("content") || ""
    );
    expect(content.length).toBeGreaterThanOrEqual(120);
    expect(content.length).toBeLessThanOrEqual(160);
  });

  test("has complete Open Graph tags", async ({ page }) => {
    await page.goto("/testseo-a");
    const ogTags = ["og:title", "og:description", "og:image", "og:type", "og:url"];
    for (const tag of ogTags) {
      const el = await page.$(`meta[property="${tag}"]`);
      expect(el, `Missing ${tag}`).not.toBeNull();
    }
  });

  test("has Twitter Card tags", async ({ page }) => {
    await page.goto("/testseo-a");
    const twitterCard = await page.$('meta[name="twitter:card"]');
    const twitterTitle = await page.$('meta[name="twitter:title"]');
    expect(twitterCard).not.toBeNull();
    expect(twitterTitle).not.toBeNull();
  });

  test("has JSON-LD structured data", async ({ page }) => {
    await page.goto("/testseo-a");
    const jsonLd = await page.$('script[type="application/ld+json"]');
    expect(jsonLd).not.toBeNull();
    const content = await jsonLd!.textContent();
    const parsed = JSON.parse(content!);
    expect(parsed["@type"]).toBeTruthy();
  });

  test("has canonical URL", async ({ page }) => {
    await page.goto("/testseo-a");
    const canonical = await page.$('link[rel="canonical"]');
    expect(canonical).not.toBeNull();
  });

  test("has robots meta tag", async ({ page }) => {
    await page.goto("/testseo-a");
    const robots = await page.$('meta[name="robots"]');
    expect(robots).not.toBeNull();
  });

  test("has skip navigation link", async ({ page }) => {
    await page.goto("/testseo-a");
    const skipNav = await page.$('a[href="#main-content"]');
    expect(skipNav).not.toBeNull();
  });

  test("all images have descriptive alt text", async ({ page }) => {
    await page.goto("/testseo-a");
    const images = await page.$$eval("img", (imgs) =>
      imgs.map((img) => img.getAttribute("alt"))
    );
    expect(images.length).toBeGreaterThan(0);
    const allHaveDescriptiveAlt = images.every(
      (alt) => alt && alt.trim().length > 10
    );
    expect(allHaveDescriptiveAlt).toBe(true);
  });
});
