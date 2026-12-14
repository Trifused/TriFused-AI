import { describe, it, expect, beforeEach } from "vitest";
import {
  buildIssueId,
  getIssueFixGuidance,
  normalizePublicGradeUrl,
  PublicGradeCache,
  PublicGradeRateLimiter,
  runPublicGrade,
} from "../publicGradeService";
import {
  ConsultationRateLimiter,
  handleMCPRequest,
  MCPHealthCheckService,
  MCP_SUPPORTED_PROTOCOL_VERSIONS,
  type MCPCallContext,
} from "../mcpService";
import { mcpJsonParseErrorHandler } from "../lib/mcpJsonParseError";
import type { Vibe2AResult } from "../shared/vibe2a";

function makeMockVibe2AResult(url: string): Vibe2AResult {
  return {
    success: true,
    overallScore: 81,
    grade: "B",
    categoryScores: {
      seo: 85,
      security: 65,
      performance: 90,
      aiReadiness: 78,
      structure: 88,
    },
    aiReadinessBreakdown: {
      contentAccessibility: 80,
      structuredData: 75,
      mcpCompliance: 70,
      crawlability: 85,
    },
    findings: [
      {
        category: "security",
        issue: "Missing Content-Security-Policy header",
        impact: "Leaves pages more vulnerable to XSS",
        priority: "important",
        howToFix: "Add a Content-Security-Policy response header restricting script, style, and frame sources",
        codeExample: "Content-Security-Policy: default-src 'self'",
        passed: false,
      },
      {
        category: "ai-readiness",
        issue: "No llms.txt file found",
        impact: "AI tools have less structured context about the site",
        priority: "important",
        howToFix: "Create /llms.txt describing what your site does and linking key pages",
        passed: false,
      },
      {
        category: "seo",
        issue: "Page title is well-optimized",
        impact: "Good title helps with search rankings",
        priority: "optional",
        howToFix: "",
        passed: true,
      },
    ],
    summary: {
      passed: 1,
      issues: 2,
      critical: 0,
      important: 2,
      optional: 0,
    },
    metadata: {
      url,
      scannedAt: "2026-12-14T00:00:00.000Z",
      scanDuration: 420,
      isSSR: true,
      hasLlmsTxt: false,
      hasMcpEndpoint: true,
      jsonLdCount: 1,
    },
  };
}

describe("Public Vibe2A Grading API & Service", () => {
  let cache: PublicGradeCache;

  beforeEach(() => {
    cache = new PublicGradeCache(60_000);
  });

  it("normalizes bare domains and rejects invalid or non-HTTP URLs", () => {
    const ok = normalizePublicGradeUrl("Example.COM/docs/");
    expect(ok).toEqual({ ok: true, url: "https://example.com/docs" });

    const missing = normalizePublicGradeUrl("");
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error.code).toBe("INVALID_URL");

    const badScheme = normalizePublicGradeUrl("javascript:alert(1)");
    expect(badScheme.ok).toBe(false);
    if (!badScheme.ok) expect(badScheme.error.code).toBe("INVALID_URL");

    const badHost = normalizePublicGradeUrl("not-a-domain");
    expect(badHost.ok).toBe(false);
    if (!badHost.ok) expect(badHost.error.code).toBe("INVALID_URL");
  });

  it("returns structured public grade report with category scores, reportUrl, and agent-actionable issues", async () => {
    let scanCalls = 0;
    const outcome = await runPublicGrade("example.com", {
      baseUrl: "https://vibe2a.com",
      cache,
      analyzer: async (url) => {
        scanCalls += 1;
        return makeMockVibe2AResult(url);
      },
      persistReport: async () => "tok12345",
    });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    expect(scanCalls).toBe(1);
    expect(outcome.report.url).toBe("https://example.com");
    expect(outcome.report.grade).toBe("B");
    expect(outcome.report.overallScore).toBe(81);
    expect(outcome.report.cached).toBe(false);
    expect(outcome.report.reportUrl).toBe("https://vibe2a.com/report/tok12345");
    expect(outcome.report.categoryScores).toEqual({
      seo: 85,
      security: 65,
      performance: 90,
      aiReadiness: 78,
      structure: 88,
    });
    expect(outcome.report.issues).toHaveLength(2);
    expect(outcome.report.issues[0]).toMatchObject({
      id: buildIssueId("security", "Missing Content-Security-Policy header"),
      category: "security",
      severity: "important",
      description: "Missing Content-Security-Policy header",
      affectedPage: "https://example.com",
    });
    expect(outcome.report.issues[0].suggestedFix).toContain("Content-Security-Policy");

    // Second call uses cache
    const cachedOutcome = await runPublicGrade("https://example.com/", {
      baseUrl: "https://vibe2a.com",
      cache,
      analyzer: async () => {
        scanCalls += 1;
        throw new Error("Should not call analyzer when cached");
      },
      persistReport: async () => "should-not-run",
    });
    expect(cachedOutcome.ok).toBe(true);
    if (cachedOutcome.ok) {
      expect(cachedOutcome.report.cached).toBe(true);
      expect(cachedOutcome.report.reportUrl).toBe("https://vibe2a.com/report/tok12345");
    }
    expect(scanCalls).toBe(1);

    // forceRefresh bypasses cache
    const refreshed = await runPublicGrade("https://example.com", {
      forceRefresh: true,
      baseUrl: "https://vibe2a.com",
      cache,
      analyzer: async (url) => {
        scanCalls += 1;
        return makeMockVibe2AResult(url);
      },
      persistReport: async () => "tok99999",
    });
    expect(refreshed.ok).toBe(true);
    if (refreshed.ok) {
      expect(refreshed.report.cached).toBe(false);
      expect(refreshed.report.reportUrl).toBe("https://vibe2a.com/report/tok99999");
    }
    expect(scanCalls).toBe(2);
  });

  it("maps unreachable and timeout errors to structured JSON errors", async () => {
    const unreachable = await runPublicGrade("https://down.example.com", {
      cache,
      analyzer: async () => ({
        success: false,
        code: "URL_UNREACHABLE",
        error: "ECONNREFUSED",
        message: "Could not reach https://down.example.com",
      }),
    });
    expect(unreachable.ok).toBe(false);
    if (!unreachable.ok) {
      expect(unreachable.status).toBe(502);
      expect(unreachable.error.code).toBe("URL_UNREACHABLE");
    }

    const timedOut = await runPublicGrade("https://slow.example.com", {
      cache,
      analyzer: async () => ({
        success: false,
        code: "TIMEOUT",
        error: "Request timed out",
        message: "Timed out fetching page",
      }),
    });
    expect(timedOut.ok).toBe(false);
    if (!timedOut.ok) {
      expect(timedOut.status).toBe(504);
      expect(timedOut.error.code).toBe("TIMEOUT");
    }
  });

  it("enforces tighter anonymous IP limits and higher API-key tier limits", () => {
    const limiter = new PublicGradeRateLimiter();
    const now = 1_700_000_000_000;

    for (let i = 0; i < 5; i++) {
      const check = limiter.check("203.0.113.10", "anonymous", now);
      expect(check.allowed).toBe(true);
    }
    const blocked = limiter.check("203.0.113.10", "anonymous", now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfter).toBeGreaterThan(0);

    // Free API key tier allows 30 requests in the same window
    for (let i = 0; i < 10; i++) {
      const keyCheck = limiter.check("key-abc", "free", now);
      expect(keyCheck.allowed).toBe(true);
      expect(keyCheck.limit).toBe(30);
    }
  });
});

describe("Vibe2A MCP server tools", () => {
  let cache: PublicGradeCache;
  let service: MCPHealthCheckService;

  beforeEach(() => {
    cache = new PublicGradeCache(60_000);
    service = new MCPHealthCheckService("https://vibe2a.com", {
      cache,
      analyzer: async (url) => makeMockVibe2AResult(url),
      persistReport: async () => "mcp-token-1",
    });
  });

  it("exposes /api/mcp discovery and focused grade_site + get_issue_fix tools", async () => {
    const discovery = service.getDiscoveryDocument();
    expect(discovery.endpoints.mcp).toBe("https://vibe2a.com/api/mcp");
    expect(discovery.capabilities.tools[0]).toBe("grade_site");
    expect(discovery.capabilities.tools[1]).toBe("get_issue_fix");

    const listRes = await handleMCPRequest(
      { jsonrpc: "2.0", id: 1, method: "tools/list" },
      service,
    );
    expect(listRes.error).toBeUndefined();
    const tools = (listRes.result as any).tools as Array<{ name: string; description: string }>;
    const gradeTool = tools.find((t) => t.name === "grade_site");
    const fixTool = tools.find((t) => t.name === "get_issue_fix");
    expect(gradeTool?.description).toContain("after deploying");
    expect(fixTool?.description).toContain("step-by-step fix");
  });

  it("executes grade_site and get_issue_fix end-to-end via JSON-RPC", async () => {
    const gradeRes = await handleMCPRequest(
      {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "grade_site",
          arguments: { url: "example.com" },
        },
      },
      service,
    );
    expect(gradeRes.error).toBeUndefined();
    const report = JSON.parse((gradeRes.result as any).content[0].text);
    expect(report.success).toBe(true);
    expect(report.grade).toBe("B");
    expect(report.reportUrl).toBe("https://vibe2a.com/report/mcp-token-1");
    expect(report.issues.length).toBeGreaterThan(0);

    const firstIssueId = report.issues[0].id;
    const fixRes = await handleMCPRequest(
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "get_issue_fix",
          arguments: { issueId: firstIssueId, url: "https://example.com" },
        },
      },
      service,
    );
    expect(fixRes.error).toBeUndefined();
    const fix = JSON.parse((fixRes.result as any).content[0].text);
    expect(fix.found).toBe(true);
    expect(fix.issueId).toBe(firstIssueId);
    expect(fix.codeExample).toContain("Content-Security-Policy");
    expect(fix.matchedSiteIssue?.affectedPage).toBe("https://example.com");

    // Works by keyword even without a prior cached scan
    const llmsFix = getIssueFixGuidance({ issue: "missing llms.txt" }, new PublicGradeCache());
    expect(llmsFix.found).toBe(true);
    expect(llmsFix.category).toBe("ai-readiness");
    expect(llmsFix.codeExample).toContain("# Your Product");
  });
});

describe("MCP access control and protocol handling", () => {
  const callTool = (
    service: MCPHealthCheckService,
    name: string,
    args: Record<string, unknown>,
    context?: MCPCallContext,
  ) =>
    handleMCPRequest(
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
      service,
      context,
    ).then((r) => JSON.parse((r.result as any).content[0].text));

  it("refuses list_graded_websites without an API key", async () => {
    let called = false;
    const service = new MCPHealthCheckService("https://vibe2a.com", undefined, {
      listGradesForUser: async () => {
        called = true;
        return [];
      },
    });
    const result = await callTool(service, "list_graded_websites", {}, { ipAddress: "203.0.113.5" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("requires an API key");
    expect(called).toBe(false);
  });

  it("lists only the API key owner's grades, with a clamped limit", async () => {
    const seen: Array<{ userId: string; limit: number }> = [];
    const service = new MCPHealthCheckService("https://vibe2a.com", undefined, {
      listGradesForUser: async (userId, limit) => {
        seen.push({ userId, limit });
        return [{ url: "https://mine.example", overallScore: 90, domain: "mine.example", createdAt: null }];
      },
    });
    const result = await callTool(service, "list_graded_websites", { limit: 999 }, { userId: "user-1" });
    expect(seen).toEqual([{ userId: "user-1", limit: 50 }]);
    expect(result).toEqual([{ url: "https://mine.example", overallScore: 90, domain: "mine.example", createdAt: null }]);
  });

  it("validates and rate-limits book_consultation", async () => {
    const created: any[] = [];
    const service = new MCPHealthCheckService("https://vibe2a.com", undefined, {
      consultationLimiter: new ConsultationRateLimiter(2, 60_000),
      createContactSubmission: (async (data: any) => {
        created.push(data);
        return { id: `sub-${created.length}`, ...data };
      }) as any,
    });
    const ctx = { ipAddress: "203.0.113.9" };
    const valid = { name: "Pat", email: "pat@example.com", message: "Hi" };

    expect((await callTool(service, "book_consultation", { ...valid, email: "not-an-email@" }, ctx)).success).toBe(false);
    expect((await callTool(service, "book_consultation", { ...valid, message: "x".repeat(5001) }, ctx)).error).toContain("too long");
    expect(created).toHaveLength(0);

    expect((await callTool(service, "book_consultation", valid, ctx)).success).toBe(true);
    expect((await callTool(service, "book_consultation", valid, ctx)).success).toBe(true);
    const limited = await callTool(service, "book_consultation", valid, ctx);
    expect(limited.success).toBe(false);
    expect(limited.error).toContain("Too many");
    expect(created).toHaveLength(2);

    // A different caller is not affected by the first caller's limit.
    expect((await callTool(service, "book_consultation", valid, { ipAddress: "203.0.113.10" })).success).toBe(true);
  });

  it("negotiates the protocol version on initialize", async () => {
    const service = new MCPHealthCheckService("https://vibe2a.com");
    const init = (protocolVersion?: string) =>
      handleMCPRequest(
        { jsonrpc: "2.0", id: 1, method: "initialize", params: protocolVersion ? { protocolVersion } : {} },
        service,
      ).then((r) => (r.result as any).protocolVersion);
    expect(await init("2024-11-05")).toBe("2024-11-05");
    expect(await init("2025-06-18")).toBe("2025-06-18");
    expect(await init("1999-01-01")).toBe(MCP_SUPPORTED_PROTOCOL_VERSIONS[0]);
    expect(await init()).toBe(MCP_SUPPORTED_PROTOCOL_VERSIONS[0]);
  });

  it("returns a JSON-RPC parse error for malformed JSON on MCP paths only", () => {
    const makeRes = () => {
      const res: any = { statusCode: 0, body: undefined };
      res.status = (c: number) => ((res.statusCode = c), res);
      res.json = (b: unknown) => ((res.body = b), res);
      return res;
    };
    const parseErr = Object.assign(new SyntaxError("bad"), { type: "entity.parse.failed" });

    const res = makeRes();
    let nextArg: unknown = "unset";
    mcpJsonParseErrorHandler(parseErr, { path: "/api/mcp" } as any, res, (e?: unknown) => (nextArg = e));
    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe(-32700);
    expect(nextArg).toBe("unset");

    const other = makeRes();
    mcpJsonParseErrorHandler(parseErr, { path: "/api/contact" } as any, other, (e?: unknown) => (nextArg = e));
    expect(nextArg).toBe(parseErr);
    expect(other.statusCode).toBe(0);
  });
});
