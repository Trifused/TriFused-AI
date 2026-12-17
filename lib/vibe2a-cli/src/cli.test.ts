import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { CLI_VERSION, parseArgs, runCli } from "./cli.js";
import { startStdioMcpServer } from "./mcp.js";
import type { GradeReport } from "./client.js";

const execFileAsync = promisify(execFile);

const SAMPLE_REPORT: GradeReport = {
  success: true,
  url: "https://example.com",
  grade: "B",
  overallScore: 84,
  cached: false,
  scannedAt: "2026-12-14T00:00:00.000Z",
  scanDurationMs: 510,
  reportUrl: "https://vibe2a.com/report/abc123",
  categoryScores: {
    seo: 90,
    security: 75,
    performance: 88,
    aiReadiness: 82,
    structure: 85,
  },
  summary: {
    passed: 16,
    totalIssues: 2,
    critical: 0,
    important: 2,
    optional: 0,
  },
  issues: [
    {
      id: "security-missing-content-security-policy-header",
      category: "security",
      severity: "important",
      description: "Missing Content-Security-Policy header",
      impact: "Increases XSS exposure",
      affectedPage: "https://example.com",
      suggestedFix: "Add a Content-Security-Policy response header.",
    },
    {
      id: "ai-readiness-no-llms-txt-file-found",
      category: "ai-readiness",
      severity: "important",
      description: "No llms.txt file found",
      impact: "AI tools have less structured context",
      affectedPage: "https://example.com",
      suggestedFix: "Publish /llms.txt at the site root.",
    },
  ],
};

function makeMockFetch(
  handler: (url: string, init?: RequestInit) => { status: number; body: unknown; headers?: Record<string, string> },
): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = handler(String(input), init);
    return new Response(JSON.stringify(res.body), {
      status: res.status,
      headers: { "Content-Type": "application/json", ...(res.headers || {}) },
    });
  }) as typeof fetch;
}

test("prints human-readable summary and passes --fail-under when score meets threshold", async () => {
  const out: string[] = [];
  const err: string[] = [];
  let authHeader = "";

  const code = await runCli(["grade", "example.com", "--fail-under", "80"], {
    stdout: (t) => out.push(t),
    stderr: (t) => err.push(t),
    env: { VIBE2A_API_KEY: "test-key-123" },
    fetchImpl: makeMockFetch((url, init) => {
      assert.equal(url, "https://vibe2a.com/api/v1/grade");
      authHeader = (init?.headers as Record<string, string>)?.Authorization || "";
      return { status: 200, body: SAMPLE_REPORT };
    }),
  });

  assert.equal(code, 0);
  assert.equal(err.length, 0);
  assert.equal(authHeader, "Bearer test-key-123");
  const text = out.join("\n");
  assert.match(text, /Overall: B \(84\/100\) \[PASS >= 80\]/);
  assert.match(text, /SEO 90 \| Security 75/);
  assert.match(text, /Missing Content-Security-Policy header/);
  assert.match(text, /Report: https:\/\/vibe2a\.com\/report\/abc123/);
});

test("returns exit code 1 when score is below --fail-under and supports --json", async () => {
  const out: string[] = [];
  const code = await runCli(["grade", "https://example.com", "--json", "--fail-under", "90"], {
    stdout: (t) => out.push(t),
    stderr: () => {},
    fetchImpl: makeMockFetch(() => ({ status: 200, body: SAMPLE_REPORT })),
  });

  assert.equal(code, 1);
  const parsed = JSON.parse(out.join("\n"));
  assert.equal(parsed.overallScore, 84);
  assert.equal(parsed.grade, "B");
  assert.equal(parsed.issues.length, 2);
});

test("returns exit code 2 with clear messages for unreachable sites, rate limits, and bad args", async () => {
  const errRate: string[] = [];
  const rateCode = await runCli(["grade", "example.com"], {
    stdout: () => {},
    stderr: (t) => errRate.push(t),
    fetchImpl: makeMockFetch(() => ({
      status: 429,
      headers: { "retry-after": "45" },
      body: {
        success: false,
        code: "RATE_LIMITED",
        error: "Rate limit exceeded",
        message: "Limit reached.",
        retryAfter: 45,
      },
    })),
  });
  assert.equal(rateCode, 2);
  assert.match(errRate.join("\n"), /RATE_LIMITED/);
  assert.match(errRate.join("\n"), /VIBE2A_API_KEY/);

  const errDown: string[] = [];
  const downCode = await runCli(["grade", "down.example.com"], {
    stdout: () => {},
    stderr: (t) => errDown.push(t),
    fetchImpl: makeMockFetch(() => ({
      status: 502,
      body: {
        success: false,
        code: "URL_UNREACHABLE",
        error: "ECONNREFUSED",
        message: "Could not reach https://down.example.com",
      },
    })),
  });
  assert.equal(downCode, 2);
  assert.match(errDown.join("\n"), /URL_UNREACHABLE/);

  const errArg: string[] = [];
  const badArgCode = await runCli(["grade", "example.com", "--fail-under", "150"], {
    stdout: () => {},
    stderr: (t) => errArg.push(t),
  });
  assert.equal(badArgCode, 2);
  assert.match(errArg.join("\n"), /between 0 and 100/);
});

test("stdio MCP server handles initialize, tools/list, grade_site, and get_issue_fix", async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks: string[] = [];
  output.on("data", (c) => chunks.push(c.toString("utf8")));

  const done = startStdioMcpServer({
    apiBase: "https://vibe2a.com",
    input,
    output,
    fetchImpl: makeMockFetch((url) => {
      if (url.endsWith("/api/v1/grade")) {
        return { status: 200, body: SAMPLE_REPORT };
      }
      return {
        status: 200,
        body: {
          jsonrpc: "2.0",
          id: 1,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  found: true,
                  issueId: "security-missing-content-security-policy-header",
                  codeExample: "Content-Security-Policy: default-src 'self'",
                }),
              },
            ],
          },
        },
      };
    }),
  });

  input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })}\n`);
  input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })}\n`);
  input.write(
    `${JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "grade_site", arguments: { url: "example.com" } },
    })}\n`,
  );
  input.write(
    `${JSON.stringify({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "get_issue_fix",
        arguments: { issueId: "security-missing-content-security-policy-header" },
      },
    })}\n`,
  );
  input.end();
  await done;

  const responses = chunks
    .join("")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

  assert.equal(responses.length, 4);
  assert.equal(responses[0].result.serverInfo.name, "vibe2a-cli-mcp");
  assert.deepEqual(
    responses[1].result.tools.map((t: any) => t.name),
    ["grade_site", "get_issue_fix"],
  );
  const graded = JSON.parse(responses[2].result.content[0].text);
  assert.equal(graded.grade, "B");
  const fixed = JSON.parse(responses[3].result.content[0].text);
  assert.equal(fixed.found, true);
  assert.match(fixed.codeExample, /Content-Security-Policy/);
});

test("preserves '=' characters inside --flag=value arguments", () => {
  const parsed = parseArgs([
    "grade",
    "example.com",
    "--api-key=abc=def==",
    "--api-url=https://vibe2a.com?x=1",
  ]);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.apiKey, "abc=def==");
  assert.equal(parsed.apiUrl, "https://vibe2a.com?x=1");
});

test("compiled CLI binary executes end-to-end when invoked through a bin symlink", async () => {
  const server = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(SAMPLE_REPORT));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  const tempDir = await mkdtemp(path.join(tmpdir(), "vibe2a-bin-"));
  const distCliPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../dist/cli.js",
  );
  const symlinkPath = path.join(tempDir, "vibe2a");
  await symlink(distCliPath, symlinkPath);

  try {
    const { stdout } = await execFileAsync(process.execPath, [
      symlinkPath,
      "grade",
      "example.com",
      "--api-url",
      `http://127.0.0.1:${address.port}`,
    ]);
    assert.match(stdout, /Overall: B \(84\/100\)/);
    assert.match(stdout, /Report: https:\/\/vibe2a\.com\/report\/abc123/);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("keeps CLI_VERSION, package.json, and server.json metadata in sync", async () => {
  const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const pkg = JSON.parse(await readFile(path.join(pkgRoot, "package.json"), "utf8"));
  const server = JSON.parse(await readFile(path.join(pkgRoot, "server.json"), "utf8"));

  assert.equal(CLI_VERSION, pkg.version);
  assert.equal(server.version, pkg.version);
  assert.equal(server.packages[0].version, pkg.version);
  assert.equal(server.packages[0].identifier, pkg.name);
  assert.equal(server.name, pkg.mcpName);
});
