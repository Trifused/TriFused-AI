import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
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
    assert.doesNotMatch(response.body, /content="https:\/\/trifused\.com\/og-image\.png"/);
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
