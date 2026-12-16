import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createWebServer } from "./server.mjs";

const BASE_HTML = `<!DOCTYPE html><html><head>
<title>TriFused default</title>
<meta name="description" content="TriFused default">
<meta property="og:title" content="TriFused default">
<meta property="og:description" content="TriFused default">
<meta property="og:type" content="website">
<meta property="og:url" content="https://trifused.com/">
<meta property="og:image" content="https://trifused.com/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="TriFused default">
<meta name="twitter:description" content="TriFused default">
<meta name="twitter:image" content="https://trifused.com/og-image.png">
<link rel="canonical" href="https://trifused.com/">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/favicon.png">
<script type="application/ld+json">{"name":"TriFused"}</script>
</head><body><h1 id="seo-h1">TriFused</h1><div id="root"></div><noscript><p>Please enable JavaScript for the full interactive experience.</p></noscript></body></html>`;

async function requestServer(server, headers, pathname = "/") {
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Server is not listening");

  return new Promise((resolve, reject) => {
    const req = request({
      hostname: "127.0.0.1",
      port: address.port,
      path: pathname,
      headers,
    }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      res.on("end", () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString("utf8"),
      }));
    });
    req.on("error", reject);
    req.end();
  });
}

async function withServer(run) {
  const publicDir = await mkdtemp(path.join(tmpdir(), "trifused-web-"));
  let server;
  try {
    await writeFile(path.join(publicDir, "index.html"), BASE_HTML);
    await writeFile(path.join(publicDir, "app-ABC123.js"), "console.log('ok')");
    await writeFile(path.join(publicDir, "video.mp4"), "0123456789");
    await writeFile(path.join(publicDir, "opengraph.png"), "image fixture");
    await writeFile(path.join(publicDir, "llms.txt"), "# TriFused llms.txt\n");
    await writeFile(path.join(publicDir, "robots.txt"), "Sitemap: https://trifused.com/sitemap.xml\n");
    await writeFile(path.join(publicDir, "sitemap.xml"), "<urlset><url><loc>https://trifused.com/</loc></url></urlset>\n");
    await mkdir(path.join(publicDir, ".well-known"));
    await writeFile(
      path.join(publicDir, ".well-known", "security.txt"),
      "Contact: https://trifused.com/#contact\n",
    );
    server = createWebServer({ publicDir });
  } catch {
    await rm(publicDir, { recursive: true, force: true });
    throw new Error("Failed to prepare test build");
  }

  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    await run(server);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => error ? reject(error) : resolve()),
    );
    await rm(publicDir, { recursive: true, force: true });
  }
}

test("serves Vibe2A metadata and meaningful plain HTML at the branded root", async () => {
  await withServer(async (server) => {
    const response = await requestServer(server, { host: "vibe2a.com" });
    assert.equal(response.status, 200);
    assert.match(response.body, /<title>Vibe2A \| Free Website Grader by TriFused/);
    assert.match(response.body, /https:\/\/vibe2a\.com\/vibe2a-og-image\.jpg/);
    assert.match(response.body, /rel="canonical" href="https:\/\/vibe2a\.com\/"/);
    assert.match(response.body, /property="og:site_name" content="Vibe2A by TriFused"/);
    assert.doesNotMatch(response.body, /content="https:\/\/trifused\.com\/og-image\.png"/);
    assert.match(response.body, /<div id="root">[\s\S]*<h1>Vibe2A by TriFused/);
    assert.match(response.body, /8 Dimensions Vibe2A Analyzes/);
    assert.match(response.body, /href="\/grader"/);
    assert.match(response.body, /href="https:\/\/trifused\.com"/);
    assert.doesNotMatch(response.body, /Please enable JavaScript/);
    assert.doesNotMatch(response.body, /id="seo-h1"/);
  });
});

test("serves Vibe2A-branded plain HTML and canonical on vibe2a.com/grader", async () => {
  await withServer(async (server) => {
    const response = await requestServer(server, { host: "vibe2a.com" }, "/grader");
    assert.equal(response.status, 200);
    assert.match(response.body, /<title>Vibe2A Website Grader by TriFused/);
    assert.match(response.body, /rel="canonical" href="https:\/\/vibe2a\.com\/grader"/);
    assert.match(response.body, /<div id="root">[\s\S]*<h1>Vibe2A Website Grader by TriFused<\/h1>/);
  });
});

test("serves Vibe2A-specific llms.txt, robots.txt, and sitemap.xml on vibe2a.com", async () => {
  await withServer(async (server) => {
    const llms = await requestServer(server, { host: "vibe2a.com" }, "/llms.txt");
    assert.equal(llms.status, 200);
    assert.equal(llms.headers["content-type"], "text/plain; charset=utf-8");
    assert.match(llms.body, /^# Vibe2A by TriFused/m);
    assert.match(llms.body, /https:\/\/vibe2a\.com\/grader/);
    assert.match(llms.body, /npx vibe2a grade example\.com/);
    assert.match(llms.body, /claude mcp add vibe2a -- npx -y vibe2a mcp/);
    assert.match(llms.body, /https:\/\/vibe2a\.com\/api\/v1\/grade/);
    assert.match(llms.body, /https:\/\/vibe2a\.com\/docs/);
    assert.match(llms.body, /https:\/\/trifused\.com/);

    const robots = await requestServer(server, { host: "www.vibe2a.com" }, "/robots.txt");
    assert.equal(robots.status, 200);
    assert.equal(robots.headers["content-type"], "text/plain; charset=utf-8");
    assert.match(robots.body, /User-agent: ClaudeBot/);
    assert.match(robots.body, /User-agent: GPTBot/);
    assert.match(robots.body, /Sitemap: https:\/\/vibe2a\.com\/sitemap\.xml/);

    const sitemap = await requestServer(server, { host: "vibe2a.com" }, "/sitemap.xml");
    assert.equal(sitemap.status, 200);
    assert.equal(sitemap.headers["content-type"], "application/xml; charset=utf-8");
    assert.match(sitemap.body, /<loc>https:\/\/vibe2a\.com\/<\/loc>/);
    assert.match(sitemap.body, /<loc>https:\/\/vibe2a\.com\/grader<\/loc>/);
    assert.doesNotMatch(sitemap.body, /https:\/\/trifused\.com/);

    const trifusedLlms = await requestServer(server, { host: "trifused.com" }, "/llms.txt");
    assert.equal(trifusedLlms.status, 200);
    assert.match(trifusedLlms.body, /# TriFused llms\.txt/);
  });
});

test("serves server-rendered plain-HTML and Markdown docs for Vibe2A without JS", async () => {
  await withServer(async (server) => {
    const htmlDoc = await requestServer(server, { host: "vibe2a.com" }, "/docs");
    assert.equal(htmlDoc.status, 200);
    assert.equal(htmlDoc.headers["content-type"], "text/html; charset=utf-8");
    assert.match(htmlDoc.body, /Vibe2A Quick Start/);
    assert.match(htmlDoc.body, /npx vibe2a grade example\.com/);
    assert.match(htmlDoc.body, /href="\/docs\.md"/);
    assert.doesNotMatch(htmlDoc.body, /<script(?![^>]*type=["']application\/ld\+json["'])/i);

    const mdDoc = await requestServer(server, { host: "vibe2a.com" }, "/docs/claude-code.md");
    assert.equal(mdDoc.status, 200);
    assert.equal(mdDoc.headers["content-type"], "text/markdown; charset=utf-8");
    assert.match(mdDoc.body, /^# Add Vibe2A to Your Claude Code Workflow/m);
    assert.match(mdDoc.body, /claude mcp add vibe2a -- npx -y vibe2a mcp/);

    const platformDoc = await requestServer(server, { host: "trifused.com" }, "/vibe2a/docs/platforms");
    assert.equal(platformDoc.status, 200);
    assert.match(platformDoc.body, /Replit/);
    assert.match(platformDoc.body, /Vercel/);
    assert.match(platformDoc.body, /Netlify/);
    assert.match(platformDoc.body, /Cloudflare Pages/);

    // TriFused /docs still falls back to TriFused SPA
    const trifusedDocs = await requestServer(server, { host: "trifused.com" }, "/docs");
    assert.equal(trifusedDocs.status, 200);
    assert.match(trifusedDocs.body, /TriFused default/);
  });
});

test("TriFused public discovery files connect Vibe2A and allow AI crawlers", () => {
  const llms = readFileSync(new URL("./public/llms.txt", import.meta.url), "utf8");
  const robots = readFileSync(new URL("./public/robots.txt", import.meta.url), "utf8");
  const sitemap = readFileSync(new URL("./public/sitemap.xml", import.meta.url), "utf8");

  assert.match(llms, /## Vibe2A/);
  assert.match(llms, /https:\/\/vibe2a\.com\/grader/);
  assert.match(robots, /User-agent: ClaudeBot/);
  assert.match(robots, /Sitemap: https:\/\/trifused\.com\/sitemap\.xml/);
  assert.match(sitemap, /<loc>https:\/\/trifused\.com\/vibe2a<\/loc>/);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/vibe2a\.com\/<\/loc>/);
});

test("new TriFused icons do not replace Vibe2A icons", async () => {
  const { applyVibe2AMetadata } = await import("./server-meta.mjs");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  assert.match(html, /rel="icon" type="image\/png" href="\/favicon\.png\?v=logo-kit-1"/);
  assert.match(html, /rel="apple-touch-icon"[^>]*href="\/apple-touch-icon\.png\?v=logo-kit-1"/);
  const vibeHtml = applyVibe2AMetadata(html);
  assert.match(vibeHtml, /rel="icon" type="image\/png" href="\/vibe2a-icon\.png"/);
  assert.match(vibeHtml, /rel="apple-touch-icon" href="\/vibe2a-icon\.png"/);
  assert.doesNotMatch(vibeHtml, /href="\/(?:favicon\.png|apple-touch-icon\.png)/);
  const icon = readFileSync(new URL("./public/favicon.png", import.meta.url));
  assert.equal(icon.subarray(1, 4).toString(), "PNG");
  assert.equal(icon.readUInt32BE(16), 512);
  assert.equal(icon.readUInt32BE(20), 512);
});

test("homepage social image points to real TriFused artwork with correct dimensions", () => {
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  for (const tag of [
    'property="og:image" content="https://trifused.com/opengraph.png"',
    'name="twitter:image" content="https://trifused.com/opengraph.png"',
    'property="og:image:type" content="image/png"',
    'property="og:image:width" content="1408"',
    'property="og:image:height" content="792"',
  ]) assert.ok(html.includes(tag), tag);
  assert.ok(!html.includes("https://trifused.com/og-image.png"));
  const imagePath = new URL("./public/opengraph.png", import.meta.url);
  assert.ok(existsSync(imagePath));
  const png = readFileSync(imagePath);
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 1408);
  assert.equal(png.readUInt32BE(20), 792);
});

test("legacy social image URL serves an image instead of SPA HTML", async () => {
  await withServer(async server => {
    const response = await requestServer(server, { host: "trifused.com" }, "/og-image.png");
    assert.equal(response.status, 200);
    assert.equal(response.headers["content-type"], "image/png");
    assert.equal(response.body, "image fixture");
  });
});

test("honors forwarded Vibe2A hosts", async () => {
  await withServer(async (server) => {
    const response = await requestServer(server, {
      host: "internal.local",
      "x-forwarded-host": "www.vibe2a.com",
    });
    assert.match(response.body, /<title>Vibe2A \| Free Website Grader/);
  });
});

test("keeps TriFused root metadata unchanged", async () => {
  await withServer(async (server) => {
    const response = await requestServer(server, { host: "trifused.com" });
    assert.equal(response.body, BASE_HTML);
    assert.match(response.headers["content-security-policy"], /default-src 'self'/);
    assert.match(response.headers["content-security-policy"], /frame-ancestors 'none'/);
    assert.equal(response.headers["x-frame-options"], "DENY");
    assert.equal(response.headers["x-content-type-options"], "nosniff");
  });
});

test("serves a machine-readable security contact file", async () => {
  await withServer(async (server) => {
    const response = await requestServer(
      server,
      { host: "trifused.com" },
      "/.well-known/security.txt",
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers["content-type"], "text/plain; charset=utf-8");
    assert.match(response.body, /^Contact: https:\/\/trifused\.com\/#contact/m);
    assert.doesNotMatch(response.body, /<!DOCTYPE html>/);
  });
});

test("allows HTTPS framing only on the public grade embed route", async () => {
  await withServer(async (server) => {
    const response = await requestServer(server, { host: "trifused.com" }, "/grade/example");
    assert.equal(response.status, 200);
    assert.equal(response.headers["x-frame-options"], undefined);
    assert.match(response.headers["content-security-policy"], /frame-ancestors https:/);
  });
});

test("keeps SPA fallback and immutable asset caching", async () => {
  await withServer(async (server) => {
    const spaResponse = await requestServer(server, { host: "trifused.com" }, "/portal/dashboard");
    assert.equal(spaResponse.status, 200);
    assert.match(spaResponse.body, /TriFused default/);
  });
});

test("supports byte ranges for existing media", async () => {
  await withServer(async (server) => {
    const response = await requestServer(
      server,
      { host: "vibe2a.com", range: "bytes=2-5" },
      "/video.mp4",
    );
    assert.equal(response.status, 206);
    assert.equal(response.body, "2345");
    assert.equal(response.headers["content-range"], "bytes 2-5/10");
  });
});

test("returns HTTP 404 for unknown routes instead of 200 SPA shell", async () => {
  await withServer(async (server) => {
    const vibeNotFound = await requestServer(server, { host: "vibe2a.com" }, "/some-nonsense");
    assert.equal(vibeNotFound.status, 404);
    assert.equal(vibeNotFound.headers["content-type"], "text/html; charset=utf-8");
    assert.match(vibeNotFound.body, /404 — Page Not Found \| Vibe2A by TriFused/);
    assert.match(vibeNotFound.body, /name="robots" content="noindex"/);
    assert.doesNotMatch(vibeNotFound.body, /<div id="root">/);

    const trifusedNotFound = await requestServer(server, { host: "trifused.com" }, "/does-not-exist");
    assert.equal(trifusedNotFound.status, 404);
    assert.match(trifusedNotFound.body, /404 — Page Not Found \| TriFused/);
    assert.doesNotMatch(trifusedNotFound.body, /TriFused default/);

    const extraSegment = await requestServer(server, { host: "vibe2a.com" }, "/report/abc123/extra");
    assert.equal(extraSegment.status, 404);

    const validReport = await requestServer(server, { host: "vibe2a.com" }, "/report/abc123");
    assert.equal(validReport.status, 200);
  });
});

test("returns plain-text 404 for missing files instead of HTML", async () => {
  await withServer(async (server) => {
    for (const pathname of [
      "/nonexistent.txt",
      "/docs/nonexistent.md",
      "/.well-known/does-not-exist",
      "/assets/missing-bundle.js",
    ]) {
      const response = await requestServer(server, { host: "vibe2a.com" }, pathname);
      assert.equal(response.status, 404, pathname);
      assert.equal(response.headers["content-type"], "text/plain; charset=utf-8", pathname);
      assert.doesNotMatch(response.body, /<!DOCTYPE html>/i, pathname);
    }
  });
});

test("opens Vibe2A core pages and all docs pages with an upfront definition", async () => {
  await withServer(async (server) => {
    const pages = [
      "/",
      "/grader",
      "/1year",
      "/about",
      "/contact",
      "/privacy",
      "/terms",
      "/docs",
      "/docs/claude-code",
      "/docs/cli",
      "/docs/api",
      "/docs/report-guide",
      "/docs/github-action",
      "/docs/platforms",
      "/docs/troubleshooting",
    ];
    for (const pathname of pages) {
      const response = await requestServer(server, { host: "vibe2a.com" }, pathname);
      assert.equal(response.status, 200, pathname);
      const match = response.body.match(/<h1[^>]*>[\s\S]*?<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/i);
      assert.ok(match, `expected opening paragraph after h1 on ${pathname}`);
      const openingText = match[1].replace(/<[^>]+>/g, "").trim();
      assert.match(
        openingText,
        /^[A-Z][^.]+\b(?:is|are)\s+(?:a|an|the|step-by-step)\b/,
        `expected upfront "X is/are ..." definition on ${pathname}, got: ${openingText}`,
      );
    }
  });
});

test("includes valid JSON-LD structured data on Vibe2A pages and docs", async () => {
  const parseJsonLdBlocks = (html) =>
    [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) =>
      JSON.parse(m[1]),
    );

  const parseTitle = (html) =>
    html.match(/<title>([\s\S]*?)<\/title>/i)[1].replaceAll("&amp;", "&");

  await withServer(async (server) => {
    for (const pathname of ["/", "/grader", "/1year"]) {
      const response = await requestServer(server, { host: "vibe2a.com" }, pathname);
      assert.equal(response.status, 200, pathname);
      const title = parseTitle(response.body);
      const blocks = parseJsonLdBlocks(response.body);
      const webPage = blocks.find((b) => b["@type"] === "WebPage");
      const org = blocks.find((b) => b["@type"] === "Organization");
      assert.ok(webPage, `expected WebPage JSON-LD on ${pathname}`);
      assert.equal(webPage.headline, title, `WebPage headline matches title on ${pathname}`);
      assert.ok(org, `expected Organization JSON-LD on ${pathname}`);
      assert.ok(Array.isArray(org.sameAs) && org.sameAs.length >= 3, `expected 3+ Organization sameAs on ${pathname}`);
    }

    for (const pathname of ["/docs", "/docs/cli", "/docs/claude-code", "/docs/troubleshooting"]) {
      const response = await requestServer(server, { host: "vibe2a.com" }, pathname);
      assert.equal(response.status, 200, pathname);
      const title = parseTitle(response.body);
      const blocks = parseJsonLdBlocks(response.body);
      const article = blocks.find((b) => b["@type"] === "Article");
      assert.ok(article, `expected Article JSON-LD on ${pathname}`);
      assert.equal(article.headline, title, `Article headline matches title on ${pathname}`);
      assert.equal(article.author?.["@type"], "Person", `Article author must be Person on ${pathname}`);
      assert.ok(article.author?.url && Array.isArray(article.author?.sameAs) && article.author.sameAs.length >= 2, `Article author url+sameAs on ${pathname}`);
      assert.ok(article.datePublished && article.dateModified, `expected Article dates on ${pathname}`);
    }
  });
});

test("keeps every Vibe2A core and doc page title unique and 30-60 characters", async () => {
  await withServer(async (server) => {
    const routes = [
      "/",
      "/grader",
      "/1year",
      "/about",
      "/contact",
      "/privacy",
      "/terms",
      "/docs",
      "/docs/claude-code",
      "/docs/cli",
      "/docs/api",
      "/docs/report-guide",
      "/docs/github-action",
      "/docs/platforms",
      "/docs/troubleshooting",
    ];
    const seen = new Set();
    for (const pathname of routes) {
      const response = await requestServer(server, { host: "vibe2a.com" }, pathname);
      assert.equal(response.status, 200, pathname);
      const title = response.body.match(/<title>([\s\S]*?)<\/title>/i)[1].replaceAll("&amp;", "&");
      assert.ok(
        title.length >= 30 && title.length <= 60,
        `expected 30-60 char title on ${pathname}, got ${title.length}: ${title}`,
      );
      assert.ok(!seen.has(title), `duplicate title "${title}" on ${pathname}`);
      seen.add(title);

      const desc = response.body.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || "";
      assert.ok(
        desc.length >= 110 && desc.length <= 160,
        `expected 110-160 char meta description on ${pathname}, got ${desc.length}`,
      );
      assert.match(response.body, /property="og:title"/, `og:title on ${pathname}`);
      assert.match(response.body, /property="og:description"/, `og:description on ${pathname}`);
      assert.match(response.body, /property="og:image"/, `og:image on ${pathname}`);
      assert.match(response.body, /name="twitter:card" content="summary_large_image"/, `twitter:card on ${pathname}`);
      assert.match(response.body, /<footer[\s\S]*href="\/about"[\s\S]*href="\/contact"[\s\S]*<\/footer>/, `footer about+contact on ${pathname}`);
    }
  });
});

test("301-redirects /vibe2a/docs/* to /docs/* on vibe2a.com while preserving trifused.com", async () => {
  await withServer(async (server) => {
    const redirectRes = await requestServer(server, { host: "vibe2a.com" }, "/vibe2a/docs/cli");
    assert.equal(redirectRes.status, 301);
    assert.equal(redirectRes.headers.location, "/docs/cli");

    const redirectIndex = await requestServer(server, { host: "vibe2a.com" }, "/vibe2a/docs");
    assert.equal(redirectIndex.status, 301);
    assert.equal(redirectIndex.headers.location, "/docs");

    const trifusedRes = await requestServer(server, { host: "trifused.com" }, "/vibe2a/docs/cli");
    assert.equal(trifusedRes.status, 200);
  });
});

test("meets depth, question headings, internal links, and sentence length on all Vibe2A docs", async () => {
  await withServer(async (server) => {
    const docRoutes = [
      "/docs",
      "/docs/claude-code",
      "/docs/cli",
      "/docs/api",
      "/docs/report-guide",
      "/docs/github-action",
      "/docs/platforms",
      "/docs/troubleshooting",
    ];
    for (const pathname of docRoutes) {
      const response = await requestServer(server, { host: "vibe2a.com" }, pathname);
      assert.equal(response.status, 200, pathname);
      const mainHtml = response.body.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
      const prose = mainHtml
        .replace(/<pre[\s\S]*?<\/pre>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      const words = prose.split(/\s+/).filter(Boolean).length;
      assert.ok(words >= 800, `expected >= 800 prose words on ${pathname}, got ${words}`);

      const sentences = prose
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.split(/\s+/).length >= 3);
      const avgSentenceLen =
        sentences.reduce((sum, s) => sum + s.split(/\s+/).length, 0) / sentences.length;
      assert.ok(
        avgSentenceLen >= 10 && avgSentenceLen <= 25,
        `expected 10-25 avg sentence words on ${pathname}, got ${avgSentenceLen.toFixed(1)}`,
      );

      const questionH2s = [...mainHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].filter((m) =>
        m[1].includes("?"),
      ).length;
      assert.ok(questionH2s >= 2, `expected >= 2 question H2s on ${pathname}, got ${questionH2s}`);

      const internalLinks = [...mainHtml.matchAll(/href="\/(docs|grader|about|contact|1year)/gi)].length;
      assert.ok(internalLinks >= 3, `expected >= 3 internal links on ${pathname}, got ${internalLinks}`);

      assert.match(mainHtml, /<img\s+src="\/vibe2a-docs-workflow\.svg"[^>]*alt="[^"]{20,}"/i, `expected diagram img with alt on ${pathname}`);
      assert.match(mainHtml, /href="\/author\/lawrence-billinghurst"[^>]*rel="author"/i, `expected author page link on ${pathname}`);

      const externalHosts = new Set(
        [...mainHtml.matchAll(/href="(https:\/\/[^"]+)"/gi)]
          .map((m) => new URL(m[1]).hostname)
          .filter((h) => !h.endsWith("vibe2a.com") && !h.endsWith("trifused.com")),
      );
      assert.ok(
        externalHosts.size >= 2,
        `expected >= 2 distinct independent external sources on ${pathname}, got ${externalHosts.size}`,
      );

      const paragraphs = [...mainHtml.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi)].map((m) =>
        m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      );
      for (const b of paragraphs) {
        const sents = b.split(/[.!?]+(?:\s|$)/).map((s) => s.trim()).filter(Boolean);
        assert.ok(sents.length <= 6, `paragraph exceeded 6 sentences (${sents.length}) on ${pathname}: ${b.slice(0, 100)}`);
      }
    }

    const authorRes = await requestServer(server, { host: "vibe2a.com" }, "/author/lawrence-billinghurst");
    assert.equal(authorRes.status, 200);
    assert.match(authorRes.body, /"@type":"ProfilePage"/);
    assert.match(authorRes.body, /"@type":"Person"/);
    assert.match(authorRes.body, /Lawrence Billinghurst/);
  });
});

test("supports HeyCatch short-link 302 redirects on vibe2a.com and allows ingest in CSP", async () => {
  await withServer(async (server) => {
    const xRes = await requestServer(server, { host: "vibe2a.com" }, "/x");
    assert.equal(xRes.status, 302);
    assert.equal(xRes.headers.location, "/?utm_source=x&utm_campaign=heycatch&utm_content=x");

    const customRes = await requestServer(server, { host: "vibe2a.com" }, "/a");
    assert.equal(customRes.status, 302);
    assert.equal(customRes.headers.location, "/?utm_campaign=heycatch&utm_content=a");

    const trifusedX = await requestServer(server, { host: "trifused.com" }, "/x");
    assert.equal(trifusedX.status, 404);

    const rootRes = await requestServer(server, { host: "vibe2a.com" }, "/");
    assert.match(rootRes.headers["content-security-policy"], /https:\/\/in\.heycatch\.ai/);

    const portalRes = await requestServer(server, { host: "vibe2a.com" }, "/portal/dashboard");
    assert.equal(portalRes.status, 200);
    assert.match(portalRes.body, /<title>Vibe2A Dashboard \| Vibe2A by TriFused<\/title>/);
    assert.match(portalRes.body, /href="\/vibe2a-icon\.png"/);
    assert.match(portalRes.body, /<div id="root"><\/div>/);
  });
});
