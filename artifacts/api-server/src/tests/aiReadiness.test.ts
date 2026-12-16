import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  collectJsonLdTypes,
  isPathAllowed,
  looksLikeHtmlPage,
  parseRobotsTxt,
} from "../utils/aiReadinessHelpers";

// ---------------------------------------------------------------------------
// Fake site: map of path -> response, served through the mocked fetch helper.
// ---------------------------------------------------------------------------
type FakeResponse = { status?: number; contentType?: string; body: string };
let site: Record<string, FakeResponse> = {};
let spaFallback: FakeResponse | null = null;

vi.mock("../utils/ssrfProtection", () => ({
  validateUrlForSSRF: async () => ({ valid: true, resolvedIp: "203.0.113.1" }),
  pinnedFetchFull: async (url: string) => {
    const path = new URL(url).pathname;
    const res = site[path] ?? spaFallback;
    if (!res) {
      return { status: 404, ok: false, headers: {}, location: null, text: async () => "", json: async () => { throw new Error("no body"); } };
    }
    const status = res.status ?? 200;
    return {
      status,
      ok: status >= 200 && status < 300,
      headers: res.contentType ? { "content-type": res.contentType } : {},
      location: null,
      text: async () => res.body,
      json: async () => JSON.parse(res.body),
    };
  },
}));

const { validateAIReadiness } = await import("../aiReadinessService");

const SPA_SHELL: FakeResponse = {
  contentType: "text/html; charset=utf-8",
  body: "<!DOCTYPE html><html><head><title>App</title></head><body><div id=root></div></body></html>",
};

const page = (jsonLd: unknown[] = []) =>
  `<!DOCTYPE html><html><head>${jsonLd
    .map((d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`)
    .join("")}<meta property="og:title" content="t"><meta property="og:description" content="d"><meta property="og:image" content="i"><meta property="og:url" content="u"></head>
  <body><header></header><nav></nav><main><h1>Hello</h1><p>${"Real content. ".repeat(120)}</p></main><footer></footer></body></html>`;

const run = (html = page()) => validateAIReadiness("https://example.com/", html, null, {});
const issues = (r: Awaited<ReturnType<typeof run>>) => r.findings.filter((f) => !f.passed).map((f) => f.issue);

beforeEach(() => {
  site = {};
  spaFallback = null;
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
describe("robots.txt evaluation", () => {
  const VIBE2A_ROBOTS = `User-agent: *
Allow: /
Disallow: /portal/
Disallow: /api/

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /
`;

  it("does not treat Disallow: /portal/ as blocking the site", () => {
    const robots = parseRobotsTxt(VIBE2A_ROBOTS);
    expect(isPathAllowed(robots, "GPTBot")).toBe(true);
    expect(isPathAllowed(robots, "ClaudeBot")).toBe(true);
    expect(isPathAllowed(robots, "PerplexityBot")).toBe(true); // falls back to *
    expect(isPathAllowed(robots, "PerplexityBot", "/portal/x")).toBe(false);
  });

  it("applies specific groups, shared groups and longest-match precedence", () => {
    const robots = parseRobotsTxt(`User-agent: GPTBot
User-agent: CCBot
Disallow: /

User-agent: *
Disallow: /private
Allow: /private/public$
`);
    expect(isPathAllowed(robots, "gptbot")).toBe(false);
    expect(isPathAllowed(robots, "CCBot")).toBe(false);
    expect(isPathAllowed(robots, "ClaudeBot")).toBe(true);
    expect(isPathAllowed(robots, "ClaudeBot", "/private/x")).toBe(false);
    expect(isPathAllowed(robots, "ClaudeBot", "/private/public")).toBe(true);
  });

  it("treats an empty Disallow as allow-all and supports wildcards", () => {
    expect(isPathAllowed(parseRobotsTxt("User-agent: *\nDisallow:"), "GPTBot")).toBe(true);
    const robots = parseRobotsTxt("User-agent: *\nDisallow: /*.pdf$");
    expect(isPathAllowed(robots, "GPTBot", "/a/b.pdf")).toBe(false);
    expect(isPathAllowed(robots, "GPTBot", "/a/b.pdf.html")).toBe(true);
  });
});

describe("helpers", () => {
  it("detects HTML fallback pages by content type or body", () => {
    expect(looksLikeHtmlPage("text/html; charset=utf-8", "# Title")).toBe(true);
    expect(looksLikeHtmlPage(undefined, "  <!doctype html><html>")).toBe(true);
    expect(looksLikeHtmlPage("text/plain", "# My Site\n\n> summary")).toBe(false);
  });

  it("collects JSON-LD types from @graph, arrays and nested nodes", () => {
    const types = collectJsonLdTypes({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": ["Organization", "Brand"], name: "Acme" },
        { "@type": "WebPage", isPartOf: { "@type": "schema:WebSite" } },
      ],
    });
    expect([...types].sort()).toEqual(["Brand", "Organization", "WebPage", "WebSite"]);
  });
});

// ---------------------------------------------------------------------------
// validateAIReadiness end-to-end (network mocked)
// ---------------------------------------------------------------------------
describe("validateAIReadiness", () => {
  it("does not report allowed AI crawlers as blocked (vibe2a.com robots.txt)", async () => {
    site["/robots.txt"] = {
      contentType: "text/plain",
      body: "User-agent: *\nAllow: /\nDisallow: /portal/\n\nUser-agent: GPTBot\nAllow: /\n\nSitemap: https://example.com/sitemap.xml",
    };
    const r = await run();
    expect(issues(r).some((i) => /blocked/i.test(i))).toBe(false);
  });

  it("reports crawlers that really are blocked, using current crawler names", async () => {
    site["/robots.txt"] = { contentType: "text/plain", body: "User-agent: ClaudeBot\nUser-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: *\nAllow: /" };
    const blocked = issues(await run()).find((i) => /blocked/i.test(i));
    expect(blocked).toContain("ClaudeBot");
    expect(blocked).toContain("OAI-SearchBot");
    expect(blocked).not.toContain("GPTBot");
  });

  it("treats SPA fallback pages as missing files, without penalties for bad JSON", async () => {
    spaFallback = SPA_SHELL;
    const r = await run();
    expect(r.metadata.hasLlmsTxt).toBe(false);
    expect(r.metadata.hasMcpEndpoint).toBe(false);
    expect(r.metadata.hasWebMcpEndpoint).toBe(false);
    expect(issues(r).some((i) => /invalid JSON/i.test(i))).toBe(false);
    expect(issues(r)).toContain("No llms.txt file found");
    expect(r.breakdown.mcpCompliance).toBeNull();
  });

  it("does not penalise sites without WebMCP", async () => {
    const r = await run();
    const webmcp = r.findings.filter((f) => f.subcategory === "webmcp");
    expect(webmcp.every((f) => f.priority === "optional")).toBe(true);
    expect(r.breakdown.webmcp).toBeNull();
  });

  it("recognises WebMCP tools registered in page script", async () => {
    const html = page().replace(
      "</body>",
      `<script>document.modelContext?.registerTool({ name: "search", description: "Search", execute() {} });</script></body>`,
    );
    const r = await run(html);
    expect(r.metadata.hasWebMcpEndpoint).toBe(true);
    expect(r.findings.some((f) => f.subcategory === "webmcp" && f.passed)).toBe(true);
  });

  it("finds Organization inside a Yoast-style @graph", async () => {
    const r = await run(page([{ "@context": "https://schema.org", "@graph": [{ "@type": "Organization", name: "Acme" }, { "@type": "WebSite" }] }]));
    expect(issues(r)).not.toContain("Missing Organization or WebSite schema");
  });

  it("still flags a page with neither Organization nor WebSite", async () => {
    const r = await run(page([{ "@context": "https://schema.org", "@type": "WebApplication", name: "App" }]));
    expect(issues(r)).toContain("Missing Organization or WebSite schema");
  });

  it("accepts a real llms.txt and a real MCP discovery document", async () => {
    site["/llms.txt"] = { contentType: "text/plain", body: "# Example\n\n> Example grades websites for SEO, security and AI readiness.\n\n## Docs\n\n- [Docs](https://example.com/docs): how to use it\n- [API](https://example.com/api): API reference\n" };
    site["/.well-known/mcp"] = { contentType: "application/json", body: JSON.stringify({ name: "example", tools: [{ name: "t" }] }) };
    const r = await run();
    expect(r.metadata.hasLlmsTxt).toBe(true);
    expect(r.metadata.hasMcpEndpoint).toBe(true);
    expect(issues(r).some((i) => /llms\.txt/.test(i))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Optional MCP / WebMCP: "not detected" is left out of the score, never 100.
// ---------------------------------------------------------------------------
describe("MCP and WebMCP scoring", () => {
  const weighted = (r: Awaited<ReturnType<typeof run>>) => {
    const b = r.breakdown;
    const parts: Array<[number | null, number]> = [
      [b.contentAccessibility, 0.3], [b.structuredData, 0.25], [b.mcpCompliance, 0.2], [b.crawlability, 0.25],
    ];
    const used = parts.filter(([v]) => v !== null) as Array<[number, number]>;
    return Math.round(used.reduce((s, [v, w]) => s + v * w, 0) / used.reduce((s, [, w]) => s + w, 0));
  };

  it("leaves a missing MCP endpoint out of the score", async () => {
    const r = await run(); // no JSON-LD, so structured data < 100
    expect(r.breakdown.mcpCompliance).toBeNull();
    expect(r.score).toBe(weighted(r));
    // Not the old behaviour, where "no MCP" counted as a perfect 20%.
    const old = Math.round(r.breakdown.contentAccessibility * 0.3 + r.breakdown.structuredData * 0.25 + 100 * 0.2 + r.breakdown.crawlability * 0.25);
    expect(r.score).toBeLessThan(old);
  });

  it("a valid MCP endpoint is counted and lifts the score", async () => {
    const without = await run();
    site["/.well-known/mcp"] = { contentType: "application/json", body: JSON.stringify({ name: "example", tools: [{ name: "t" }] }) };
    const withMcp = await run();
    expect(withMcp.breakdown.mcpCompliance).toBe(100);
    expect(withMcp.score).toBeGreaterThan(without.score);
  });

  it("a broken MCP endpoint is counted with a low score", async () => {
    site["/.well-known/mcp"] = { contentType: "application/json", body: "{not json" };
    const r = await run();
    expect(r.breakdown.mcpCompliance).toBe(40);
    expect(r.score).toBe(weighted(r));
  });

  it("WebMCP is only blended into crawlability when present", async () => {
    site["/robots.txt"] = { contentType: "text/plain", body: "User-agent: *\nAllow: /" }; // no sitemap: crawlability < 100
    const without = await run();
    expect(without.breakdown.webmcp).toBeNull();
    const html = page().replace("</body>", `<script>navigator.modelContext.registerTool({ name: "s" });</script></body>`);
    const withWebMcp = await run(html);
    expect(withWebMcp.breakdown.webmcp).toBe(100);
    expect(withWebMcp.breakdown.crawlability).toBeGreaterThan(without.breakdown.crawlability);
  });
});

// ---------------------------------------------------------------------------
// Our own robots.txt files: AI crawlers welcome, private paths still blocked.
// ---------------------------------------------------------------------------
describe("TriFused and Vibe2A robots.txt", async () => {
  const { readFileSync } = await import("node:fs");
  const { VIBE2A_ROBOTS_TXT } = await import("../../../trifused-web/server-meta.mjs");
  const trifused = readFileSync(new URL("../../../trifused-web/public/robots.txt", import.meta.url), "utf8");
  const { AI_CRAWLERS } = await import("../utils/aiReadinessHelpers");

  for (const [name, content] of [["vibe2a.com", VIBE2A_ROBOTS_TXT as string], ["trifused.com", trifused]] as const) {
    it(`${name}: every AI crawler may crawl / but not /portal/ or /api/`, () => {
      const robots = parseRobotsTxt(content);
      for (const c of AI_CRAWLERS) {
        expect(isPathAllowed(robots, c.token, "/"), `${c.token} /`).toBe(true);
        expect(isPathAllowed(robots, c.token, "/portal/account"), `${c.token} /portal/`).toBe(false);
        expect(isPathAllowed(robots, c.token, "/api/user"), `${c.token} /api/`).toBe(false);
      }
    });
  }
});
