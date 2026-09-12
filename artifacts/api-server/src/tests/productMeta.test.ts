import { describe, expect, it } from "vitest";
import { applyProductMeta, selectProductImage } from "../meta";

const baseHtml = `<!DOCTYPE html>
<html>
  <head>
    <title>TriFused</title>
    <meta name="description" content="">
    <meta property="og:title" content="">
    <meta property="og:description" content="">
    <meta property="og:type" content="website">
    <meta property="og:url" content="https://trifused.com/">
    <meta property="og:image" content="https://trifused.com/opengraph.png">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="">
    <meta name="twitter:description" content="">
    <meta name="twitter:image" content="">
    <link rel="canonical" href="https://trifused.com/">
    <link rel="icon" type="image/png" href="/favicon.png">
    <link rel="apple-touch-icon" href="/favicon.png">
  </head>
  <body><div id="root"></div></body>
</html>`;

const product = {
  id: "prod_ABC123",
  name: "Vibe2A Pro",
  description: "A Vibe2A subscription",
  price: {
    unitAmount: 1267,
    currency: "usd",
    interval: "year",
  },
};

describe("applyProductMeta", () => {
  it("uses Vibe2A branding and fallback media on the Vibe2A domain", () => {
    const html = applyProductMeta(baseHtml, product, "https://vibe2a.com");

    expect(html).toContain("<title>Vibe2A Pro | Vibe2A</title>");
    expect(html).toContain('content="https://vibe2a.com/products/prod_ABC123"');
    expect(html).toContain('content="https://vibe2a.com/vibe2a-og-image.jpg"');
    expect(html).toContain('property="og:site_name" content="Vibe2A"');
    expect(html).toContain('href="/vibe2a-icon.png"');
    expect(html).toContain('"brand":{"@type":"Brand","name":"Vibe2A"}');
  });

  it("keeps TriFused branding on the TriFused domain", () => {
    const html = applyProductMeta(
      baseHtml,
      { ...product, image: "https://cdn.example.com/product.jpg" },
      "https://trifused.com",
    );

    expect(html).toContain("<title>Vibe2A Pro | TriFused</title>");
    expect(html).toContain('content="https://trifused.com/products/prod_ABC123"');
    expect(html).toContain('content="https://cdn.example.com/product.jpg"');
    expect(html).toContain('property="og:site_name" content="TriFused"');
    expect(html).toContain('"brand":{"@type":"Brand","name":"TriFused"}');
  });
});

describe("selectProductImage", () => {
  it("prefers the managed metadata image over Stripe's native image", () => {
    expect(selectProductImage(
      { image_url: "https://cdn.example.com/managed.jpg" },
      ["https://files.stripe.com/native.jpg"],
    )).toBe("https://cdn.example.com/managed.jpg");
  });

  it("uses Stripe's native image when no managed image exists", () => {
    expect(selectProductImage(
      {},
      ["https://files.stripe.com/native.jpg"],
    )).toBe("https://files.stripe.com/native.jpg");
  });

  it("returns null when neither image source exists", () => {
    expect(selectProductImage({}, [])).toBeNull();
  });
});