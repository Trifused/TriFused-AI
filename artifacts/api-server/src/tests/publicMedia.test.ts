import assert from "node:assert/strict";
import { request } from "node:http";
import { Readable } from "node:stream";
import test from "node:test";
import express from "express";
import type { File } from "@google-cloud/storage";
import { ObjectStorageService } from "../objectStorage";

const bytes = Buffer.from("0123456789");

async function mediaRequest(range?: string, method = "GET") {
  const app = express();
  const file = {
    getMetadata: async () => [{
      size: String(bytes.length),
      contentType: "video/mp4",
      metadata: { "custom:aclPolicy": JSON.stringify({ owner: "site", visibility: "public" }) },
    }],
    createReadStream: (options?: { start: number; end: number }) =>
      Readable.from(options ? bytes.subarray(options.start, options.end + 1) : bytes),
  } as unknown as File;
  app.get("/clip.mp4", async (req, res) => {
    await new ObjectStorageService().downloadObject(file, res, 3600, req);
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.listening ? resolve() : server.once("listening", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server unavailable");
    return await new Promise<{ status: number; headers: Record<string, any>; body: string }>((resolve, reject) => {
      const req = request({
        hostname: "127.0.0.1", port: address.port, path: "/clip.mp4", method,
        headers: range ? { Range: range } : {},
      }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => resolve({
          status: res.statusCode!, headers: res.headers, body: Buffer.concat(chunks).toString(),
        }));
      });
      req.on("error", reject);
      req.end();
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
}

test("public clip supports Safari's initial byte probe", async () => {
  const res = await mediaRequest("bytes=0-1");
  assert.equal(res.status, 206);
  assert.equal(res.headers["content-range"], "bytes 0-1/10");
  assert.equal(res.headers["content-length"], "2");
  assert.equal(res.headers["accept-ranges"], "bytes");
  assert.equal(res.headers["content-type"], "video/mp4");
  assert.equal(res.body, "01");
});

test("public clip supports open-ended and suffix ranges", async () => {
  const open = await mediaRequest("bytes=7-");
  assert.equal(open.status, 206);
  assert.equal(open.body, "789");
  const suffix = await mediaRequest("bytes=-3");
  assert.equal(suffix.status, 206);
  assert.equal(suffix.body, "789");
});

test("public clip rejects unsatisfiable ranges", async () => {
  const res = await mediaRequest("bytes=50-60");
  assert.equal(res.status, 416);
  assert.equal(res.headers["content-range"], "bytes */10");
  assert.equal(res.body, "");
});

test("public clip can be downloaded fully and inspected without a body", async () => {
  const full = await mediaRequest();
  assert.equal(full.status, 200);
  assert.equal(full.body, bytes.toString());
  assert.equal(full.headers["cache-control"], "public, max-age=3600");
  const head = await mediaRequest(undefined, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.headers["content-length"], "10");
  assert.equal(head.body, "");
});

test("unsupported multipart ranges fall back to the full representation", async () => {
  const res = await mediaRequest("bytes=0-1,5-6");
  assert.equal(res.status, 200);
  assert.equal(res.body, bytes.toString());
});
