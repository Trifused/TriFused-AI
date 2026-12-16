import crypto from "node:crypto";
import { vibe2aService } from "./vibe2aService";
import { storage } from "./storage";
import type { Vibe2AError, Vibe2AFinding, Vibe2AResult } from "./shared/vibe2a";

export interface PublicGradeIssue {
  id: string;
  category: string;
  severity: "critical" | "important" | "optional";
  description: string;
  impact: string;
  affectedPage: string;
  suggestedFix: string;
  codeExample?: string;
}

export interface PublicGradeReport {
  success: true;
  url: string;
  grade: "A" | "B" | "C" | "D" | "F";
  overallScore: number;
  cached: boolean;
  scannedAt: string;
  scanDurationMs: number;
  reportUrl: string | null;
  categoryScores: {
    seo: number;
    security: number;
    performance: number;
    aiReadiness: number;
    structure: number;
  };
  summary: {
    passed: number;
    totalIssues: number;
    critical: number;
    important: number;
    optional: number;
  };
  issues: PublicGradeIssue[];
  metadata: {
    isSSR?: boolean;
    hasLlmsTxt?: boolean;
    hasMcpEndpoint?: boolean;
    jsonLdCount?: number;
  };
}

export interface PublicGradeError {
  success: false;
  code:
    | "INVALID_URL"
    | "BLOCKED_URL"
    | "URL_UNREACHABLE"
    | "TIMEOUT"
    | "RESPONSE_TOO_LARGE"
    | "RATE_LIMITED"
    | "INTERNAL_ERROR";
  error: string;
  message: string;
  retryAfter?: number;
  limit?: number;
  tier?: string;
}

export type PublicGradeOutcome =
  | { ok: true; status: 200; report: PublicGradeReport }
  | { ok: false; status: number; error: PublicGradeError };

export interface IssueFixGuidance {
  found: boolean;
  issueId: string;
  category: string;
  title: string;
  whyItMatters: string;
  steps: string[];
  codeExample?: string;
  verifyWith: string;
  matchedSiteIssue?: PublicGradeIssue;
}

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000;

export const PUBLIC_GRADE_TIER_LIMITS: Record<string, { windowMs: number; max: number }> = {
  anonymous: { windowMs: 10 * 60 * 1000, max: 5 },
  free: { windowMs: 10 * 60 * 1000, max: 30 },
  starter: { windowMs: 10 * 60 * 1000, max: 60 },
  pro: { windowMs: 10 * 60 * 1000, max: 120 },
  enterprise: { windowMs: 10 * 60 * 1000, max: 300 },
};

export function normalizePublicGradeUrl(
  rawUrl: unknown,
): { ok: true; url: string } | { ok: false; error: PublicGradeError } {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return {
      ok: false,
      error: {
        success: false,
        code: "INVALID_URL",
        error: "Missing URL",
        message: "Provide a public HTTP or HTTPS URL (for example: https://example.com).",
      },
    };
  }

  let candidate = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: {
        success: false,
        code: "INVALID_URL",
        error: "Invalid URL",
        message: `Could not parse "${rawUrl.trim()}" as a valid URL.`,
      },
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: {
        success: false,
        code: "INVALID_URL",
        error: "Unsupported URL scheme",
        message: "Only http:// and https:// URLs can be graded.",
      },
    };
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    return {
      ok: false,
      error: {
        success: false,
        code: "INVALID_URL",
        error: "Invalid hostname",
        message: "Provide a valid public domain name (for example: example.com).",
      },
    };
  }

  parsed.hash = "";
  const normalizedPath = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
  const normalized = `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ""}${normalizedPath}${parsed.search}`;

  return { ok: true, url: normalized };
}

export function buildIssueId(category: string, issue: string): string {
  const slug = `${category}-${issue}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return slug || "general-issue";
}

export function formatFindingsAsIssues(
  findings: Vibe2AFinding[],
  affectedPage: string,
): PublicGradeIssue[] {
  const seen = new Map<string, number>();
  return findings
    .filter((f) => !f.passed)
    .map((f) => {
      const baseId = buildIssueId(f.category, f.issue);
      const count = seen.get(baseId) ?? 0;
      seen.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
      return {
        id,
        category: f.category,
        severity: f.priority,
        description: f.issue,
        impact: f.impact,
        affectedPage,
        suggestedFix: f.howToFix || `Resolve "${f.issue}" on ${affectedPage}.`,
        ...(f.codeExample ? { codeExample: f.codeExample } : {}),
      };
    });
}

export class PublicGradeCache {
  private entries = new Map<string, { report: PublicGradeReport; expiresAt: number }>();
  private ttlMs: number;

  constructor(ttlMs: number = DEFAULT_CACHE_TTL_MS) {
    this.ttlMs = ttlMs;
  }

  get(normalizedUrl: string, now: number = Date.now()): PublicGradeReport | null {
    const entry = this.entries.get(normalizedUrl);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.entries.delete(normalizedUrl);
      return null;
    }
    return entry.report;
  }

  set(normalizedUrl: string, report: PublicGradeReport, now: number = Date.now()): void {
    this.entries.set(normalizedUrl, {
      report,
      expiresAt: now + this.ttlMs,
    });
  }

  findIssue(query: { issueId?: string; issue?: string; url?: string }): PublicGradeIssue | undefined {
    const reports: PublicGradeReport[] = [];
    if (query.url) {
      const normalized = normalizePublicGradeUrl(query.url);
      if (normalized.ok) {
        const specific = this.get(normalized.url);
        if (specific) reports.push(specific);
      }
    }
    if (reports.length === 0) {
      const now = Date.now();
      this.entries.forEach((entry) => {
        if (entry.expiresAt > now) reports.push(entry.report);
      });
    }

    const targetId = query.issueId?.trim().toLowerCase();
    const targetText = query.issue?.trim().toLowerCase();

    for (const report of reports) {
      for (const item of report.issues) {
        if (targetId && item.id.toLowerCase() === targetId) {
          return item;
        }
        if (
          targetText &&
          (item.description.toLowerCase().includes(targetText) ||
            item.id.toLowerCase().includes(targetText))
        ) {
          return item;
        }
      }
    }
    return undefined;
  }

  clear(): void {
    this.entries.clear();
  }
}

export class PublicGradeRateLimiter {
  private buckets = new Map<string, { count: number; resetAt: number }>();

  check(
    identifier: string,
    tier: string = "anonymous",
    now: number = Date.now(),
  ): {
    allowed: boolean;
    limit: number;
    remaining: number;
    retryAfter: number;
    tier: string;
  } {
    const config = PUBLIC_GRADE_TIER_LIMITS[tier] || PUBLIC_GRADE_TIER_LIMITS.anonymous;
    const key = `${tier}:${identifier}`;
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + config.windowMs };
      this.buckets.set(key, bucket);
    }

    bucket.count += 1;
    const allowed = bucket.count <= config.max;
    const remaining = Math.max(0, config.max - bucket.count);
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    return {
      allowed,
      limit: config.max,
      remaining,
      retryAfter,
      tier,
    };
  }

  clear(): void {
    this.buckets.clear();
  }
}

export const publicGradeCache = new PublicGradeCache();
export const publicGradeRateLimiter = new PublicGradeRateLimiter();

export interface RunPublicGradeOptions {
  forceRefresh?: boolean;
  baseUrl?: string;
  analyzer?: (url: string, options?: { includeAiReadiness?: boolean; forceRefresh?: boolean }) => Promise<Vibe2AResult | Vibe2AError>;
  persistReport?: (report: PublicGradeReport, raw: Vibe2AResult) => Promise<string | null>;
  cache?: PublicGradeCache;
}

async function defaultPersistReport(
  report: PublicGradeReport,
  raw: Vibe2AResult,
): Promise<string | null> {
  try {
    const shareToken = crypto.randomBytes(8).toString("hex");
    await storage.createWebsiteGrade({
      url: report.url,
      overallScore: report.overallScore,
      seoScore: report.categoryScores.seo,
      securityScore: report.categoryScores.security,
      performanceScore: report.categoryScores.performance,
      keywordsScore: report.categoryScores.seo,
      accessibilityScore: report.categoryScores.structure,
      // Vibe2A does not measure these; null keeps them off reports instead of showing 0.
      emailSecurityScore: null,
      mobileScore: null,
      aiReadinessScore: report.categoryScores.aiReadiness,
      aiReadinessBreakdown: raw.aiReadinessBreakdown ?? null,
      findings: raw.findings,
      shareToken,
      source: "vibe2a",
    } as any);
    return shareToken;
  } catch {
    return null;
  }
}

function mapErrorStatus(code: Vibe2AError["code"]): number {
  switch (code) {
    case "INVALID_URL":
    case "BLOCKED_URL":
      return 400;
    case "TIMEOUT":
      return 504;
    case "URL_UNREACHABLE":
    case "RESPONSE_TOO_LARGE":
      return 502;
    case "RATE_LIMITED":
      return 429;
    default:
      return 500;
  }
}

export async function runPublicGrade(
  rawUrl: unknown,
  options: RunPublicGradeOptions = {},
): Promise<PublicGradeOutcome> {
  const normalized = normalizePublicGradeUrl(rawUrl);
  if (!normalized.ok) {
    return { ok: false, status: 400, error: normalized.error };
  }

  const cache = options.cache ?? publicGradeCache;
  const forceRefresh = Boolean(options.forceRefresh);
  if (!forceRefresh) {
    const cachedReport = cache.get(normalized.url);
    if (cachedReport) {
      return {
        ok: true,
        status: 200,
        report: { ...cachedReport, cached: true },
      };
    }
  }

  const analyzer =
    options.analyzer ??
    ((targetUrl, opts) => vibe2aService.analyzeUrl(targetUrl, opts));

  const startTime = Date.now();
  const result = await analyzer(normalized.url, {
    includeAiReadiness: true,
    forceRefresh,
  });

  if (!result.success) {
    const status = mapErrorStatus(result.code);
    return {
      ok: false,
      status,
      error: {
        success: false,
        code: result.code,
        error: result.error,
        message: result.message,
      },
    };
  }

  const issues = formatFindingsAsIssues(result.findings, normalized.url);
  const baseUrl = (options.baseUrl || "https://vibe2a.com").replace(/\/+$/, "");

  const report: PublicGradeReport = {
    success: true,
    url: normalized.url,
    grade: result.grade,
    overallScore: result.overallScore,
    cached: false,
    scannedAt: result.metadata.scannedAt || new Date().toISOString(),
    scanDurationMs: result.metadata.scanDuration ?? Date.now() - startTime,
    reportUrl: null,
    categoryScores: {
      seo: result.categoryScores.seo,
      security: result.categoryScores.security ?? 70,
      performance: result.categoryScores.performance,
      aiReadiness: result.categoryScores.aiReadiness,
      structure: result.categoryScores.structure,
    },
    summary: {
      passed: result.summary.passed,
      totalIssues: result.summary.issues,
      critical: result.summary.critical,
      important: result.summary.important,
      optional: result.summary.optional,
    },
    issues,
    metadata: {
      isSSR: result.metadata.isSSR,
      hasLlmsTxt: result.metadata.hasLlmsTxt,
      hasMcpEndpoint: result.metadata.hasMcpEndpoint,
      jsonLdCount: result.metadata.jsonLdCount,
    },
  };

  const persistFn = options.persistReport ?? defaultPersistReport;
  const shareToken = await persistFn(report, result);
  if (shareToken) {
    report.reportUrl = `${baseUrl}/report/${shareToken}`;
  }

  cache.set(normalized.url, report);

  return { ok: true, status: 200, report };
}

interface BuiltinFixPlaybook {
  keywords: string[];
  category: string;
  title: string;
  whyItMatters: string;
  steps: string[];
  codeExample: string;
  verifyWith: string;
}

const FIX_PLAYBOOKS: BuiltinFixPlaybook[] = [
  {
    keywords: ["content-security-policy", "csp"],
    category: "security",
    title: "Add a Content-Security-Policy (CSP) header",
    whyItMatters: "CSP restricts which scripts, styles, and frames the browser may load, reducing XSS and injection risk.",
    steps: [
      "Add a Content-Security-Policy response header in your web server, reverse proxy, or hosting config.",
      "Start with default-src 'self', object-src 'none', and frame-ancestors 'none', then allow only the external font/script origins your site actually uses.",
      "Redeploy and check the browser console to confirm no legitimate assets are blocked.",
    ],
    codeExample: "Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: https:",
    verifyWith: "Run curl -I https://yourdomain.com and confirm the Content-Security-Policy header is present.",
  },
  {
    keywords: ["strict-transport-security", "hsts"],
    category: "security",
    title: "Enable Strict-Transport-Security (HSTS)",
    whyItMatters: "HSTS tells browsers to always connect over HTTPS, preventing protocol downgrade attacks.",
    steps: [
      "Confirm your entire domain works over valid HTTPS.",
      "Add the Strict-Transport-Security header to HTTPS responses with a max-age of at least one year (31536000) or two years (63072000).",
    ],
    codeExample: "Strict-Transport-Security: max-age=63072000; includeSubDomains",
    verifyWith: "Run curl -I https://yourdomain.com and verify Strict-Transport-Security appears in response headers.",
  },
  {
    keywords: ["x-frame-options", "clickjacking", "frame-ancestors"],
    category: "security",
    title: "Add clickjacking protection",
    whyItMatters: "Prevents malicious sites from embedding your pages inside invisible iframes.",
    steps: [
      "Add X-Frame-Options: DENY (or SAMEORIGIN if you embed your own pages) to HTTP responses.",
      "Also include frame-ancestors 'none' inside your Content-Security-Policy header.",
    ],
    codeExample: "X-Frame-Options: DENY",
    verifyWith: "Check response headers with curl -I https://yourdomain.com.",
  },
  {
    keywords: ["x-content-type-options", "nosniff"],
    category: "security",
    title: "Set X-Content-Type-Options: nosniff",
    whyItMatters: "Stops browsers from guessing (MIME-sniffing) response types and executing non-script files as scripts.",
    steps: [
      "Add X-Content-Type-Options: nosniff to all HTTP responses in your server or CDN config.",
    ],
    codeExample: "X-Content-Type-Options: nosniff",
    verifyWith: "Run curl -I https://yourdomain.com and verify X-Content-Type-Options: nosniff.",
  },
  {
    keywords: ["llms.txt", "llms-txt"],
    category: "ai-readiness",
    title: "Publish /llms.txt at the site root",
    whyItMatters: "AI coding tools and LLM crawlers read /llms.txt to quickly understand what your product does and which URLs matter.",
    steps: [
      "Create a plain UTF-8 Markdown file at public/llms.txt served at https://yourdomain.com/llms.txt.",
      "Start with an H1 product title, a one-paragraph blockquote summary, and bulleted links to your core pages, docs, and API.",
    ],
    codeExample: "# Your Product\n\n> Concise description of what your product does.\n\n## Core Pages\n- [Home](https://yourdomain.com/)\n- [Docs](https://yourdomain.com/docs)",
    verifyWith: "Fetch https://yourdomain.com/llms.txt and confirm HTTP 200 with text/plain or text/markdown.",
  },
  {
    keywords: ["meta description", "missing-meta-description"],
    category: "seo",
    title: "Add a descriptive meta description",
    whyItMatters: "Search engines and AI summaries use the meta description to understand and display your page.",
    steps: [
      "Add a single <meta name=\"description\" content=\"...\"> tag inside <head>.",
      "Write 150–160 characters clearly summarizing what the page offers.",
    ],
    codeExample: '<meta name="description" content="Clear 150-character summary of your product and key value proposition." />',
    verifyWith: "Inspect the raw HTML returned by curl -s https://yourdomain.com | grep -i description.",
  },
  {
    keywords: ["title", "missing-page-title"],
    category: "seo",
    title: "Optimize the HTML <title> tag",
    whyItMatters: "The title tag is the strongest on-page signal for search engines, browser tabs, and AI citations.",
    steps: [
      "Ensure every page has a unique <title> inside <head> between 50 and 60 characters.",
      "Lead with the product or page name followed by its primary benefit.",
    ],
    codeExample: "<title>Your Product | Short Clear Value Proposition</title>",
    verifyWith: "Run curl -s https://yourdomain.com | grep -i '<title>'.",
  },
  {
    keywords: ["ssr", "plain html", "javascript", "content-accessibility", "empty root"],
    category: "ai-readiness",
    title: "Serve meaningful plain HTML without requiring JavaScript",
    whyItMatters: "Many AI fetchers and lightweight crawlers do not execute JavaScript and only see empty SPA shells.",
    steps: [
      "Render or inject semantic HTML (H1, summary paragraphs, key links) into the initial HTML response before client hydration.",
      "Avoid relying solely on a <noscript> 'please enable JavaScript' notice.",
    ],
    codeExample: '<div id="root"><main><h1>Your Product</h1><p>Plain-HTML overview replaced when JS mounts.</p></main></div>',
    verifyWith: "Fetch the page with curl -s https://yourdomain.com and confirm readable headings and copy appear in the raw HTML.",
  },
  {
    keywords: ["json-ld", "structured-data", "schema"],
    category: "ai-readiness",
    title: "Add JSON-LD structured data",
    whyItMatters: "Schema.org JSON-LD gives search engines and LLMs unambiguous machine-readable facts about your site and organization.",
    steps: [
      "Insert a <script type=\"application/ld+json\"> block inside <head> describing your Organization or WebApplication.",
      "Include name, url, description, and provider/creator fields.",
    ],
    codeExample: '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"Your App","url":"https://yourdomain.com/"}</script>',
    verifyWith: "Confirm the JSON-LD script block appears in raw HTML and parses as valid JSON.",
  },
  {
    keywords: ["robots.txt", "crawlability", "sitemap"],
    category: "ai-readiness",
    title: "Publish robots.txt and sitemap.xml allowing crawlers",
    whyItMatters: "Search engines and AI crawlers check /robots.txt for permissions and /sitemap.xml to discover pages.",
    steps: [
      "Serve /robots.txt allowing public routes (and AI bots such as GPTBot, ClaudeBot, PerplexityBot) and pointing to your sitemap.",
      "Serve /sitemap.xml listing only canonical URLs on that same domain.",
    ],
    codeExample: "User-agent: *\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nSitemap: https://yourdomain.com/sitemap.xml",
    verifyWith: "Fetch /robots.txt and /sitemap.xml and verify HTTP 200 responses.",
  },
];

export function getIssueFixGuidance(
  params: { issueId?: string; issue?: string; category?: string; url?: string },
  cache: PublicGradeCache = publicGradeCache,
): IssueFixGuidance {
  const matchedSiteIssue = cache.findIssue({
    issueId: params.issueId,
    issue: params.issue,
    url: params.url,
  });

  const searchText = [
    params.issueId,
    params.issue,
    matchedSiteIssue?.id,
    matchedSiteIssue?.description,
    params.category,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const playbook = FIX_PLAYBOOKS.find((p) =>
    p.keywords.some((kw) => searchText.includes(kw)),
  );

  if (matchedSiteIssue && playbook) {
    return {
      found: true,
      issueId: matchedSiteIssue.id,
      category: matchedSiteIssue.category,
      title: matchedSiteIssue.description,
      whyItMatters: matchedSiteIssue.impact || playbook.whyItMatters,
      steps: [matchedSiteIssue.suggestedFix, ...playbook.steps],
      codeExample: matchedSiteIssue.codeExample || playbook.codeExample,
      verifyWith: playbook.verifyWith,
      matchedSiteIssue,
    };
  }

  if (matchedSiteIssue) {
    return {
      found: true,
      issueId: matchedSiteIssue.id,
      category: matchedSiteIssue.category,
      title: matchedSiteIssue.description,
      whyItMatters: matchedSiteIssue.impact,
      steps: [
        matchedSiteIssue.suggestedFix,
        `Redeploy ${matchedSiteIssue.affectedPage} and re-run grade_site with forceRefresh: true to confirm the issue is resolved.`,
      ],
      codeExample: matchedSiteIssue.codeExample,
      verifyWith: `Re-grade ${matchedSiteIssue.affectedPage} with Vibe2A.`,
      matchedSiteIssue,
    };
  }

  if (playbook) {
    return {
      found: true,
      issueId: params.issueId || buildIssueId(playbook.category, playbook.title),
      category: playbook.category,
      title: playbook.title,
      whyItMatters: playbook.whyItMatters,
      steps: playbook.steps,
      codeExample: playbook.codeExample,
      verifyWith: playbook.verifyWith,
    };
  }

  return {
    found: false,
    issueId: params.issueId || "unknown-issue",
    category: params.category || "general",
    title: params.issue || params.issueId || "Website issue fix guidance",
    whyItMatters: "Run grade_site on your target URL first to get exact issue IDs and site-specific fix recommendations.",
    steps: [
      "Call grade_site with your live website URL to retrieve the list of issues and their IDs.",
      "Call get_issue_fix with an issueId from the grade report or a specific topic (such as 'csp', 'hsts', 'llms.txt', 'meta description', or 'json-ld').",
    ],
    verifyWith: "Re-run grade_site with forceRefresh: true after deploying changes.",
  };
}
