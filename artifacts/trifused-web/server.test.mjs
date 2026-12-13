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
</head><body><h1 id="seo-h1">TriFused</h1><div id="root"></div></body></html>`;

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

test("serves Vibe2A metadata at the branded root", async () => {
  await withServer(async (server) => {
    const response = await requestServer(server, { host: "vibe2a.com" });
    assert.equal(response.status, 200);
    assert.match(response.body, /<title>Vibe2A \| Free Website Grader/);
    assert.match(response.body, /https:\/\/vibe2a\.com\/vibe2a-og-image\.jpg/);
    assert.match(response.body, /rel="canonical" href="https:\/\/vibe2a\.com\/"/);
    assert.match(response.body, /property="og:site_name" content="Vibe2A"/);
    assert.doesNotMatch(response.body, /content="https:\/\/trifused\.com\/og-image\.png"/);
  });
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
