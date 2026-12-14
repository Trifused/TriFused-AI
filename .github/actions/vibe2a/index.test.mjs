import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
  COMMENT_MARKER,
  evaluateThreshold,
  formatPrComment,
  runAction,
  upsertPrComment,
} from "./index.mjs";

const SAMPLE_REPORT = {
  success: true,
  url: "https://example.com",
  grade: "B",
  overallScore: 84,
  reportUrl: "https://vibe2a.com/report/abc123",
  categoryScores: {
    seo: 90,
    security: 75,
    performance: 88,
    aiReadiness: 82,
    structure: 85,
  },
  issues: [
    {
      id: "security-missing-csp",
      category: "security",
      severity: "important",
      description: "Missing Content-Security-Policy header",
      suggestedFix: "Add a Content-Security-Policy response header.",
    },
  ],
};

test("formatPrComment renders scorecard table, issues, marker, and threshold status", () => {
  const passBody = formatPrComment(SAMPLE_REPORT, { failUnder: 80 });
  assert.ok(passBody.includes(COMMENT_MARKER));
  assert.match(passBody, /B \(84\/100\)/);
  assert.match(passBody, /PASS \(threshold >= 80\)/);
  assert.match(passBody, /\| Security \| 75 \|/);
  assert.match(passBody, /Missing Content-Security-Policy header/);
  assert.match(passBody, /https:\/\/vibe2a\.com\/report\/abc123/);

  const failBody = formatPrComment(SAMPLE_REPORT, { failUnder: 90 });
  assert.match(failBody, /FAIL \(below 90\)/);
});

test("evaluateThreshold handles pass, fail, and unset thresholds", () => {
  assert.equal(evaluateThreshold(84, undefined).passed, true);
  assert.equal(evaluateThreshold(84, 80).passed, true);
  assert.equal(evaluateThreshold(84, 90).passed, false);
});

test("upsertPrComment creates a new comment when none exists and updates existing marker comment", async () => {
  const calls = [];
  const createResult = await upsertPrComment({
    repo: "trifused/demo",
    prNumber: 12,
    token: "ghs_test",
    body: `${COMMENT_MARKER}\nhello`,
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method });
      if (init.method === "GET") {
        return new Response(JSON.stringify([{ id: 1, body: "unrelated comment" }]), { status: 200 });
      }
      return new Response(JSON.stringify({ id: 99 }), { status: 201 });
    },
  });
  assert.equal(createResult.action, "created");
  assert.equal(createResult.commentId, 99);
  assert.deepEqual(
    calls.map((c) => c.method),
    ["GET", "POST"],
  );

  const updateCalls = [];
  const updateResult = await upsertPrComment({
    repo: "trifused/demo",
    prNumber: 12,
    token: "ghs_test",
    body: `${COMMENT_MARKER}\nupdated`,
    fetchImpl: async (url, init) => {
      updateCalls.push({ url, method: init.method });
      if (init.method === "GET") {
        return new Response(
          JSON.stringify([{ id: 77, body: `${COMMENT_MARKER}\nold report` }]),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ id: 77 }), { status: 200 });
    },
  });
  assert.equal(updateResult.action, "updated");
  assert.equal(updateResult.commentId, 77);
  assert.deepEqual(
    updateCalls.map((c) => c.method),
    ["GET", "PATCH"],
  );
  assert.match(updateCalls[1].url, /\/issues\/comments\/77$/);
});

test("runAction writes outputs/summary, comments on PR, and enforces fail-under exit code", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "vibe2a-action-"));
  const eventPath = path.join(dir, "event.json");
  const outputPath = path.join(dir, "output.txt");
  const summaryPath = path.join(dir, "summary.md");
  await writeFile(eventPath, JSON.stringify({ pull_request: { number: 42 } }));
  await writeFile(outputPath, "");
  await writeFile(summaryPath, "");

  try {
    const out = [];
    const err = [];
    let postedPrComment = false;

    const code = await runAction({
      env: {
        INPUT_URL: "example.com",
        "INPUT_FAIL-UNDER": "90",
        "INPUT_API-KEY": "key_123",
        "INPUT_COMMENT-ON-PR": "true",
        "INPUT_GITHUB-TOKEN": "ghs_tok",
        GITHUB_REPOSITORY: "trifused/site",
        GITHUB_EVENT_PATH: eventPath,
        GITHUB_OUTPUT: outputPath,
        GITHUB_STEP_SUMMARY: summaryPath,
      },
      stdout: (m) => out.push(m),
      stderr: (m) => err.push(m),
      fetchImpl: async (url, init) => {
        if (String(url).endsWith("/api/v1/grade")) {
          assert.equal(init.headers.Authorization, "Bearer key_123");
          return new Response(JSON.stringify(SAMPLE_REPORT), { status: 200 });
        }
        if (init.method === "GET") {
          return new Response(JSON.stringify([]), { status: 200 });
        }
        postedPrComment = true;
        return new Response(JSON.stringify({ id: 555 }), { status: 201 });
      },
    });

    assert.equal(code, 1);
    assert.equal(postedPrComment, true);
    assert.match(err.join("\n"), /below fail-under threshold \(90\)/);
    const outputs = await readFile(outputPath, "utf8");
    assert.match(outputs, /score=84/);
    assert.match(outputs, /grade=B/);
    assert.match(outputs, /passed=false/);
    const summary = await readFile(summaryPath, "utf8");
    assert.match(summary, /Vibe2A Website Grade/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
