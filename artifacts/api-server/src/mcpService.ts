import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { storage } from "./storage";
import dns from "dns/promises";
import { checkBlacklists } from "./reputation";
import { validateUrlForSSRF, pinnedFetch } from "./utils/ssrfProtection";
import {
  getIssueFixGuidance,
  runPublicGrade,
  type RunPublicGradeOptions,
} from "./publicGradeService";

export interface HealthCheckResult {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  url: string;
  checks: {
    availability: {
      status: "pass" | "fail" | "warn";
      responseTime: number;
      statusCode?: number;
    };
    ssl: {
      status: "pass" | "fail" | "warn";
      expiryDate?: string;
      issuer?: string;
    };
    performance: {
      status: "pass" | "fail" | "warn";
      loadTime: number;
      performanceScore?: number;
    };
    seo?: {
      status: "pass" | "fail" | "warn";
      score: number;
    };
    security?: {
      status: "pass" | "fail" | "warn";
      score: number;
    };
    accessibility?: {
      status: "pass" | "fail" | "warn";
      score: number;
    };
  };
  overallScore?: number;
  message: string;
}

const GRADE_SITE_TOOL: Tool = {
  name: "grade_site",
  description:
    "Grade a live website URL with Vibe2A by TriFused across SEO, security headers, performance, structure, and AI crawler readiness. Call this after deploying a site or whenever asked to audit, check, or improve a website's SEO, security, performance, or AI discoverability. Returns an overall letter grade, numeric score, category scores, a shareable report URL, and prioritized issues with concrete fixes.",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Public website URL or domain to grade (e.g., https://example.com or example.com)",
      },
      forceRefresh: {
        type: "boolean",
        description: "Optional: bypass the 10-minute cache and run a fresh scan after deploying fixes. Default: false",
      },
    },
    required: ["url"],
  },
};

const GET_ISSUE_FIX_TOOL: Tool = {
  name: "get_issue_fix",
  description:
    "Get step-by-step fix instructions, code snippets, and verification steps for a specific Vibe2A website issue (for example an issueId returned by grade_site, or a topic like Content-Security-Policy, HSTS, llms.txt, meta description, robots.txt, or JSON-LD). Call this when implementing fixes after grading a site.",
  inputSchema: {
    type: "object",
    properties: {
      issueId: {
        type: "string",
        description: "Exact issue ID from a grade_site report (e.g., security-missing-content-security-policy-header)",
      },
      issue: {
        type: "string",
        description: "Short issue description or keyword (e.g., 'missing llms.txt', 'CSP header', 'meta description')",
      },
      category: {
        type: "string",
        description: "Optional category hint (seo, security, performance, structure, ai-readiness)",
      },
      url: {
        type: "string",
        description: "Optional website URL from a recent grade_site call to pull site-specific findings",
      },
    },
  },
};

const CHECK_WEBSITE_HEALTH_TOOL: Tool = {
  name: "check_website_health",
  description: "Checks the health status of a company website including availability, SSL, performance, SEO, security, and accessibility scores",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Full URL of website to check (e.g., https://example.com)",
      },
      checks: {
        type: "array",
        items: { type: "string" },
        description: "Optional: specific checks to run. Available: ssl, performance, availability, seo, security, accessibility. Defaults to all.",
      },
      useLighthouse: {
        type: "boolean",
        description: "Optional: use Lighthouse for detailed performance metrics. Default: false (faster)",
      },
    },
    required: ["url"],
  },
};

const GET_WEBSITE_GRADE_TOOL: Tool = {
  name: "get_website_grade",
  description: "Get the most recent full grade report for a website URL",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Full URL of website to get grade for",
      },
    },
    required: ["url"],
  },
};

const LIST_GRADED_WEBSITES_TOOL: Tool = {
  name: "list_graded_websites",
  description: "List websites recently graded by your own account, with their scores. Requires an API key (Authorization: Bearer <key> or x-api-key); scans run by other users are never returned.",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        description: "Maximum number of results to return (default: 10, max: 50)",
      },
    },
  },
};

const GET_BLOG_POSTS_TOOL: Tool = {
  name: "get_blog_posts",
  description: "Get recent blog posts from TriFused about technology, cybersecurity, and AI",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        description: "Maximum number of posts to return (default: 10)",
      },
    },
  },
};

const GET_SERVICES_TOOL: Tool = {
  name: "get_services",
  description: "Get information about TriFused services including AI integration, cybersecurity, and infrastructure",
  inputSchema: {
    type: "object",
    properties: {},
  },
};

const GET_API_DOCUMENTATION_TOOL: Tool = {
  name: "get_api_documentation",
  description: "Get documentation for the TriFused Website Health Check API including endpoints, authentication, and rate limits",
  inputSchema: {
    type: "object",
    properties: {
      section: {
        type: "string",
        description: "Optional: specific section to get (authentication, endpoints, rate-limits, examples)",
      },
    },
  },
};

const GET_ABOUT_TOOL: Tool = {
  name: "get_about",
  description: "Get information about TriFused company, mission, and capabilities",
  inputSchema: {
    type: "object",
    properties: {},
  },
};

const GET_WEBSITE_SCORECARD_TOOL: Tool = {
  name: "get_website_scorecard",
  description: "Get a formatted scorecard summary for a website with letter grades and key metrics. Perfect for quick status reports.",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Full URL of website to get scorecard for",
      },
    },
    required: ["url"],
  },
};

const ANALYZE_AI_READINESS_TOOL: Tool = {
  name: "analyze_ai_readiness",
  description: "Get detailed AI readiness analysis for a website including content accessibility, structured data, MCP compliance, and crawlability scores with specific recommendations",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Full URL of website to analyze for AI readiness",
      },
    },
    required: ["url"],
  },
};

const GET_IMPROVEMENT_RECOMMENDATIONS_TOOL: Tool = {
  name: "get_improvement_recommendations",
  description: "Get prioritized actionable recommendations to improve a website's score. Returns critical issues first, then important, then optional improvements.",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Full URL of website to get recommendations for",
      },
      category: {
        type: "string",
        description: "Optional: filter by category (seo, security, performance, accessibility, mobile, email, ai-readiness)",
      },
    },
    required: ["url"],
  },
};

const COMPARE_WEBSITES_TOOL: Tool = {
  name: "compare_websites",
  description: "Compare two websites side-by-side across all scoring categories. Useful for competitive analysis or before/after comparisons.",
  inputSchema: {
    type: "object",
    properties: {
      url1: {
        type: "string",
        description: "First website URL",
      },
      url2: {
        type: "string",
        description: "Second website URL",
      },
    },
    required: ["url1", "url2"],
  },
};

const SCAN_DOMAIN_TOOL: Tool = {
  name: "scan_domain",
  description: "Scan a domain for DNS, hosting geo-location, IP info, redirects, and blacklist status. Returns detailed domain intelligence.",
  inputSchema: {
    type: "object",
    properties: {
      domain: {
        type: "string",
        description: "Domain to scan (e.g., example.com)",
      },
    },
    required: ["domain"],
  },
};

const SCAN_EMAIL_SECURITY_TOOL: Tool = {
  name: "scan_email_security",
  description: "Check email security configuration including MX records, SPF, DKIM, and DMARC. Returns authentication status and recommendations.",
  inputSchema: {
    type: "object",
    properties: {
      domain: {
        type: "string",
        description: "Domain to check email security for (e.g., example.com)",
      },
    },
    required: ["domain"],
  },
};

const SCAN_COMPLIANCE_TOOL: Tool = {
  name: "scan_compliance",
  description: "Scan a website for regulatory compliance indicators including FDIC, PCI-DSS, GDPR, SEC, ADA/WCAG, and FCA requirements.",
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Full URL of website to scan for compliance",
      },
    },
    required: ["url"],
  },
};

const BOOK_CONSULTATION_TOOL: Tool = {
  name: "book_consultation",
  description: "Submit a consultation request to discuss website improvements or TriFused services. Creates a contact submission for follow-up. Limited to a few requests per hour per caller.",
  inputSchema: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Contact name",
      },
      email: {
        type: "string",
        description: "Contact email address",
      },
      company: {
        type: "string",
        description: "Company name (optional)",
      },
      website: {
        type: "string",
        description: "Website URL to discuss (optional)",
      },
      message: {
        type: "string",
        description: "Brief description of what you'd like to discuss",
      },
    },
    required: ["name", "email", "message"],
  },
};

/**
 * Who is calling an MCP tool. Supplied by the HTTP route from the validated
 * API key (never from request params), so tools can enforce per-caller access.
 */
export interface MCPCallContext {
  /** Owner of the validated API key, if the caller sent one. */
  userId?: string | null;
  /** Client IP, used to rate-limit unauthenticated write tools. */
  ipAddress?: string | null;
}

export const MCP_SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"] as const;

/** Pick the protocol version to answer `initialize` with (spec: echo it if supported, else our latest). */
export function negotiateProtocolVersion(requested: unknown): string {
  return typeof requested === "string" &&
    (MCP_SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(requested)
    ? requested
    : MCP_SUPPORTED_PROTOCOL_VERSIONS[0];
}

/** Simple fixed-window limiter for book_consultation, keyed by user or IP. */
export class ConsultationRateLimiter {
  private hits = new Map<string, number[]>();
  constructor(private maxRequests = 3, private windowMs = 60 * 60 * 1000) {}

  /** Records an attempt and returns false if the key is over its limit. */
  tryConsume(key: string, now: number = Date.now()): boolean {
    const recent = (this.hits.get(key) || []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) {
      for (const [k, times] of this.hits) {
        if (times.every((t) => now - t >= this.windowMs)) this.hits.delete(k);
      }
    }
    return true;
  }
}

const CONSULTATION_EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const CONSULTATION_LIMITS = { name: 200, email: 254, company: 200, website: 500, message: 5000 };

export interface MCPServiceDeps {
  listGradesForUser?: (userId: string, limit: number) => Promise<Array<{ url: string; overallScore: number; domain: string | null; createdAt: Date | null }>>;
  createContactSubmission?: typeof storage.createContactSubmission;
  consultationLimiter?: ConsultationRateLimiter;
}

const defaultConsultationLimiter = new ConsultationRateLimiter();

export class MCPHealthCheckService {
  private baseUrl: string;
  private gradeOptions?: RunPublicGradeOptions;

  private deps: MCPServiceDeps;

  constructor(baseUrl: string = "", gradeOptions?: RunPublicGradeOptions, deps: MCPServiceDeps = {}) {
    this.baseUrl = baseUrl;
    this.gradeOptions = gradeOptions;
    this.deps = deps;
  }

  getDiscoveryDocument() {
    const tools = this.getTools();
    return {
      version: "1.0",
      name: "Vibe2A by TriFused — Website Grader & Health Check MCP",
      description:
        "MCP server for grading live websites across SEO, security, performance, structure, and AI readiness, and retrieving actionable fixes.",
      endpoints: {
        mcp: `${this.baseUrl}/api/mcp`,
        legacyMcp: `${this.baseUrl}/mcp/v1`,
        publicGradeApi: `${this.baseUrl}/api/v1/grade`,
      },
      tools,
      capabilities: {
        tools: tools.map((t) => t.name),
        resources: [],
        prompts: [],
      },
      authentication: {
        type: "optional-bearer",
        description:
          "Free anonymous tier available without authentication. Pass a TriFused/Vibe2A API key via Authorization: Bearer <key> or x-api-key for higher rate limits.",
      },
      rateLimit: {
        anonymous: { requests: 5, period: "10 minutes" },
        freeApiKey: { requests: 30, period: "10 minutes" },
      },
    };
  }

  getTools(): Tool[] {
    return [
      GRADE_SITE_TOOL,
      GET_ISSUE_FIX_TOOL,
      CHECK_WEBSITE_HEALTH_TOOL, 
      GET_WEBSITE_GRADE_TOOL, 
      GET_WEBSITE_SCORECARD_TOOL,
      ANALYZE_AI_READINESS_TOOL,
      GET_IMPROVEMENT_RECOMMENDATIONS_TOOL,
      COMPARE_WEBSITES_TOOL,
      SCAN_DOMAIN_TOOL,
      SCAN_EMAIL_SECURITY_TOOL,
      SCAN_COMPLIANCE_TOOL,
      LIST_GRADED_WEBSITES_TOOL,
      GET_BLOG_POSTS_TOOL,
      GET_SERVICES_TOOL,
      GET_API_DOCUMENTATION_TOOL,
      GET_ABOUT_TOOL,
      BOOK_CONSULTATION_TOOL,
    ];
  }

  async gradeSite(url: string, forceRefresh: boolean = false) {
    const outcome = await runPublicGrade(url, {
      ...this.gradeOptions,
      forceRefresh,
      baseUrl: this.baseUrl || this.gradeOptions?.baseUrl || "https://vibe2a.com",
    });
    if (!outcome.ok) {
      return outcome.error;
    }
    return outcome.report;
  }

  getIssueFix(params: {
    issueId?: string;
    issue?: string;
    category?: string;
    url?: string;
  }) {
    return getIssueFixGuidance(params, this.gradeOptions?.cache);
  }

  async checkWebsiteHealth(
    url: string,
    checks?: string[],
    useLighthouse: boolean = false
  ): Promise<HealthCheckResult> {
    // SSRF protection: validate URL before making any outbound request
    const ssrfCheck = await validateUrlForSSRF(url);
    if (!ssrfCheck.valid) {
      throw new Error(ssrfCheck.error || "URL not allowed");
    }

    const startTime = Date.now();
    
    const result: HealthCheckResult = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      url,
      checks: {
        availability: { status: "pass", responseTime: 0 },
        ssl: { status: "pass" },
        performance: { status: "pass", loadTime: 0 },
      },
      message: "All systems operational",
    };

    const checksToRun = checks?.length ? checks : ["availability", "ssl", "performance", "seo", "security", "accessibility"];
    const issues: string[] = [];

    try {
      const parsedUrl = new URL(url);
      const isHttps = parsedUrl.protocol === "https:";

      if (checksToRun.includes("availability")) {
        try {
          const fetchStart = Date.now();

          // Obtain the pre-validated IP so the TCP connection goes directly to
          // it, closing the DNS-rebinding window that would open if fetch()
          // resolved the hostname a second time after validateUrlForSSRF().
          const protocol = isHttps ? "https" : "http";
          const pinnedIp = ssrfCheck.resolvedIp;
          if (!pinnedIp) {
            // Should not happen: validateUrlForSSRF always sets resolvedIp on
            // success. Fail closed rather than falling back to an unpinned fetch.
            throw new Error("SSRF check did not return a resolved IP — request blocked");
          }

          // Build the path from the supplied URL so we probe the right endpoint,
          // not just the root.
          const urlPath =
            (parsedUrl.pathname || "/") +
            (parsedUrl.search || "");

          // pinnedFetch connects to pinnedIp at the TCP level (no DNS lookup)
          // while still using the real hostname for TLS SNI / Host header.
          const { status } = await pinnedFetch(
            parsedUrl.hostname,
            pinnedIp,
            protocol,
            15000,
            urlPath,
            "GET"
          );

          const responseTime = Date.now() - fetchStart;
          const isOk = status >= 200 && status < 400;

          result.checks.availability = {
            status: isOk ? "pass" : "warn",
            responseTime,
            statusCode: status,
          };

          if (!isOk) {
            issues.push(`HTTP ${status}`);
          }
          if (responseTime > 3000) {
            result.checks.availability.status = "warn";
            issues.push("Slow response time");
          }
        } catch (error: any) {
          result.checks.availability = {
            status: "fail",
            responseTime: Date.now() - startTime,
          };
          issues.push("Site unreachable");
        }
      }

      if (checksToRun.includes("ssl")) {
        if (!isHttps) {
          result.checks.ssl = {
            status: "fail",
          };
          issues.push("No HTTPS");
        } else {
          result.checks.ssl = {
            status: "pass",
          };
        }
      }

      if (checksToRun.includes("performance") || checksToRun.includes("seo") || 
          checksToRun.includes("security") || checksToRun.includes("accessibility")) {
        const cached = await storage.getRecentGradeForUrl(url);
        
        if (cached) {
          result.checks.performance = {
            status: cached.performanceScore >= 80 ? "pass" : cached.performanceScore >= 50 ? "warn" : "fail",
            loadTime: 0,
            performanceScore: cached.performanceScore,
          };

          if (checksToRun.includes("seo")) {
            result.checks.seo = {
              status: cached.seoScore >= 80 ? "pass" : cached.seoScore >= 50 ? "warn" : "fail",
              score: cached.seoScore,
            };
          }

          if (checksToRun.includes("security")) {
            result.checks.security = {
              status: cached.securityScore >= 80 ? "pass" : cached.securityScore >= 50 ? "warn" : "fail",
              score: cached.securityScore,
            };
          }

          if (checksToRun.includes("accessibility")) {
            result.checks.accessibility = {
              status: cached.accessibilityScore >= 80 ? "pass" : cached.accessibilityScore >= 50 ? "warn" : "fail",
              score: cached.accessibilityScore,
            };
          }

          result.overallScore = cached.overallScore;

          if (cached.performanceScore < 50) issues.push("Poor performance");
          if (cached.seoScore < 50) issues.push("SEO issues");
          if (cached.securityScore < 50) issues.push("Security concerns");
        }
      }

      const failCount = Object.values(result.checks).filter(c => c.status === "fail").length;
      const warnCount = Object.values(result.checks).filter(c => c.status === "warn").length;

      if (failCount > 0) {
        result.status = "unhealthy";
        result.message = `Critical issues: ${issues.join(", ")}`;
      } else if (warnCount > 0) {
        result.status = "degraded";
        result.message = `Warnings: ${issues.join(", ")}`;
      } else {
        result.status = "healthy";
        result.message = "All systems operational";
      }

    } catch (error: any) {
      result.status = "unhealthy";
      result.message = error.message || "Health check failed";
    }

    return result;
  }

  async getWebsiteGrade(url: string) {
    const grade = await storage.getRecentGradeForUrl(url);
    if (!grade) {
      return {
        error: "No grade found for this URL. Use check_website_health to generate a new grade.",
        url,
      };
    }

    return {
      url: grade.url,
      overallScore: grade.overallScore,
      scores: {
        seo: grade.seoScore,
        security: grade.securityScore,
        performance: grade.performanceScore,
        accessibility: grade.accessibilityScore,
        mobile: grade.mobileScore,
      },
      companyName: grade.companyName,
      domain: grade.domain,
      createdAt: grade.createdAt,
      findingsCount: Array.isArray(grade.findings) ? grade.findings.length : 0,
    };
  }

  async listGradedWebsites(limit: number = 10, context: MCPCallContext = {}) {
    // Scan history is per-user data: never return other callers' scans.
    if (!context.userId) {
      return {
        error: "list_graded_websites requires an API key. Send it as Authorization: Bearer <key> or x-api-key to list your own graded websites.",
        success: false,
      };
    }
    const safeLimit = Math.max(1, Math.min(Number.isFinite(limit) ? Math.floor(limit) : 10, 50));
    const listGrades = this.deps.listGradesForUser ?? ((userId: string, n: number) => storage.getRecentGradesForUser(userId, n));
    const grades = await listGrades(context.userId, safeLimit);
    return grades.map((g: any) => ({
      url: g.url,
      overallScore: g.overallScore,
      domain: g.domain,
      createdAt: g.createdAt,
    }));
  }

  async getBlogPosts(limit: number = 10) {
    const posts = await storage.getBlogPosts();
    return posts.slice(0, limit).map((p: any) => ({
      id: p.id,
      title: p.title,
      excerpt: p.content?.substring(0, 200) + "...",
      publishedAt: p.publishedAt,
      url: p.url,
      labels: p.labels,
    }));
  }

  getServices() {
    return {
      company: "TriFused",
      tagline: "AI-Native Technology Services",
      services: [
        {
          name: "Autonomous Infrastructure",
          description: "Self-healing systems that adapt and scale automatically using AI-driven orchestration",
          features: ["Auto-scaling", "Self-healing", "Predictive maintenance", "Cost optimization"],
        },
        {
          name: "Cybersecurity Solutions",
          description: "Advanced threat detection and response powered by machine learning",
          features: ["Threat detection", "Vulnerability scanning", "Compliance monitoring", "Incident response"],
        },
        {
          name: "Generative Growth Engine",
          description: "AI-powered marketing and content generation for business growth",
          features: ["Content generation", "SEO optimization", "Lead scoring", "Campaign automation"],
        },
        {
          name: "Website Health Check",
          description: "Comprehensive website analysis for performance, SEO, security, and accessibility",
          features: ["Performance scoring", "SEO analysis", "Security audit", "Accessibility check"],
        },
      ],
      contact: {
        website: "https://trifused.com",
        email: "hello@trifused.com",
      },
    };
  }

  getApiDocumentation(section?: string) {
    const docs = {
      overview: {
        name: "TriFused Website Health Check API",
        version: "1.0",
        baseUrl: this.baseUrl,
        description: "API for checking website health, performance, SEO, and security scores",
      },
      authentication: {
        type: "Bearer Token",
        description: "Include your API key in the Authorization header",
        example: "Authorization: Bearer your-api-key-here",
        obtainKey: "Get your API key from the TriFused portal at /portal/api-keys",
      },
      endpoints: [
        {
          method: "GET",
          path: "/.well-known/mcp",
          description: "MCP discovery endpoint - returns service capabilities",
          authentication: "None required",
        },
        {
          method: "POST",
          path: "/mcp/v1",
          description: "MCP JSON-RPC endpoint for tool calls",
          authentication: "Optional (rate limits apply)",
          contentType: "application/json",
        },
        {
          method: "GET",
          path: "/mcp/v1/tools",
          description: "List available MCP tools",
          authentication: "Optional",
        },
        {
          method: "GET",
          path: "/mcp/v1/health?url={url}",
          description: "Direct REST endpoint for health checks",
          authentication: "Optional (rate limits apply)",
        },
        {
          method: "GET",
          path: "/api/v1/score?url={url}",
          description: "Full website grade API",
          authentication: "Required for higher rate limits",
        },
      ],
      rateLimits: {
        free: { requests: 10, period: "hour", description: "Anonymous/unauthenticated requests" },
        starter: { requests: 100, period: "hour", description: "Basic API key tier" },
        pro: { requests: 500, period: "hour", description: "Professional tier" },
        enterprise: { requests: 2000, period: "hour", description: "Enterprise tier" },
      },
      examples: {
        mcpToolsCall: {
          description: "Call check_website_health tool via MCP",
          request: {
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: "check_website_health",
              arguments: { url: "https://example.com" },
            },
          },
        },
        restHealthCheck: {
          description: "Direct REST health check",
          curl: "curl -H 'Authorization: Bearer YOUR_KEY' 'https://api.trifused.com/mcp/v1/health?url=https://example.com'",
        },
      },
      changelog: [
        { version: "1.3.0", date: "2024-12-28", changes: ["Added MCP (Model Context Protocol) JSON-RPC endpoint", "New MCP discovery endpoint at /.well-known/mcp", "Added tools: check_website_health, get_website_grade, list_graded_websites, get_blog_posts, get_services, get_about, get_api_documentation"] },
        { version: "1.2.0", date: "2024-12-20", changes: ["Added tier-based rate limiting (free, starter, pro, enterprise)", "API key authentication support", "Rate limit headers in responses"] },
        { version: "1.1.0", date: "2024-12-15", changes: ["Added /api/v1/score endpoint for full website grades", "Lighthouse integration for performance metrics", "Security and accessibility scoring"] },
        { version: "1.0.0", date: "2024-12-01", changes: ["Initial API release", "Website health check endpoint", "SEO analysis capabilities"] },
      ],
    };

    if (section && docs[section as keyof typeof docs]) {
      return docs[section as keyof typeof docs];
    }
    return docs;
  }

  getAbout() {
    return {
      company: "TriFused",
      mission: "Empowering businesses with AI-native technology solutions that automate, protect, and grow",
      founded: "Technology services company focused on bringing enterprise-grade AI capabilities to businesses of all sizes",
      capabilities: [
        "AI Integration & Automation",
        "Cybersecurity & Compliance",
        "Infrastructure Management",
        "Website Performance Optimization",
        "Lead Generation & Analytics",
      ],
      values: [
        "Innovation - Continuously pushing the boundaries of what's possible with AI",
        "Security - Building trust through robust protection and compliance",
        "Simplicity - Making complex technology accessible and easy to use",
        "Results - Focusing on measurable outcomes that drive business growth",
      ],
      website: "https://trifused.com",
      tagline: "AI-Native Technology Services",
      changelog: [
        { version: "2.5.0", date: "2024-12-28", changes: ["Added MCP (Model Context Protocol) integration for AI agents", "MCP interaction logging for admin visibility", "New tools: get_services, get_blog_posts, get_about, get_api_documentation"] },
        { version: "2.4.0", date: "2024-12-27", changes: ["Automated website report card emails with scheduling", "Token-based payment system for premium features", "Self-service subscription cancellation"] },
        { version: "2.3.0", date: "2024-12-20", changes: ["Multi-language support (i18n)", "Resend receipt functionality", "Expandable transaction management"] },
        { version: "2.2.0", date: "2024-12-15", changes: ["API access with tier-based rate limiting", "Website grader with detailed scoring", "Admin management dashboard"] },
        { version: "2.1.0", date: "2024-12-10", changes: ["Stripe subscription integration", "Customer portal accounts", "Automated lead analytics reporting"] },
        { version: "2.0.0", date: "2024-12-01", changes: ["Complete platform redesign", "AI-native technology services launch", "Website health check API"] },
      ],
    };
  }

  getGradeLetter(score: number): string {
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
  }

  async getWebsiteScorecard(url: string) {
    const grade = await storage.getRecentGradeForUrl(url);
    if (!grade) {
      return {
        error: "No grade found for this URL. Run a scan first using check_website_health or visit https://trifused.com/grader",
        url,
      };
    }

    return {
      url: grade.url,
      scannedAt: grade.createdAt,
      overall: {
        score: grade.overallScore,
        grade: this.getGradeLetter(grade.overallScore),
      },
      categories: {
        seo: { score: grade.seoScore, grade: this.getGradeLetter(grade.seoScore) },
        security: { score: grade.securityScore, grade: this.getGradeLetter(grade.securityScore) },
        performance: { score: grade.performanceScore, grade: this.getGradeLetter(grade.performanceScore) },
        accessibility: { score: grade.accessibilityScore, grade: this.getGradeLetter(grade.accessibilityScore) },
        mobile: { score: grade.mobileScore || 0, grade: this.getGradeLetter(grade.mobileScore || 0) },
        email: { score: grade.emailSecurityScore || 0, grade: this.getGradeLetter(grade.emailSecurityScore || 0) },
        aiReadiness: { score: grade.aiReadinessScore || 0, grade: this.getGradeLetter(grade.aiReadinessScore || 0) },
      },
      summary: `${grade.companyName || grade.domain || 'Website'} scored ${grade.overallScore}/100 (${this.getGradeLetter(grade.overallScore)}) with strengths in ${grade.seoScore >= 80 ? 'SEO' : ''}${grade.securityScore >= 80 ? ', Security' : ''}${grade.accessibilityScore >= 80 ? ', Accessibility' : ''} and areas for improvement in ${grade.performanceScore < 80 ? 'Performance' : ''}${(grade.mobileScore || 0) < 80 ? ', Mobile' : ''}${(grade.aiReadinessScore || 0) < 80 ? ', AI Readiness' : ''}.`.replace(/ ,/g, ',').replace(/strengths in ,/g, 'strengths in ').replace(/improvement in ,/g, 'improvement in '),
      reportUrl: grade.shareToken ? `https://trifused.com/report/${grade.shareToken}` : null,
    };
  }

  async analyzeAiReadiness(url: string) {
    const grade = await storage.getRecentGradeForUrl(url);
    if (!grade) {
      return {
        error: "No grade found for this URL. Run a scan first using check_website_health or visit https://trifused.com/grader",
        url,
      };
    }

    const aiFindings = (grade.findings as any[])?.filter((f: any) => 
      ['content-accessibility', 'structured-data', 'mcp-compliance', 'webmcp', 'llms-txt', 'crawlability', 'agent-accessibility'].includes(f.category)
    ) || [];

    const breakdown = grade.aiReadinessBreakdown as any || {
      contentAccessibility: 0,
      structuredData: 0,
      mcpCompliance: 0,
      crawlability: 0,
    };

    return {
      url: grade.url,
      aiReadinessScore: grade.aiReadinessScore || 0,
      grade: this.getGradeLetter(grade.aiReadinessScore || 0),
      breakdown: {
        contentAccessibility: { score: breakdown.contentAccessibility, weight: "30%", description: "SSR detection, semantic HTML, noscript fallback" },
        structuredData: { score: breakdown.structuredData, weight: "25%", description: "JSON-LD, OpenGraph, Twitter Cards" },
        mcpCompliance: breakdown.mcpCompliance == null
          ? { score: null, weight: "not counted", description: "No MCP endpoint detected (optional; counted only when present)" }
          : { score: breakdown.mcpCompliance, weight: "20%", description: "MCP endpoint detection and validation" },
        crawlability: { score: breakdown.crawlability, weight: "25%", description: "robots.txt, llms.txt, AI bot permissions" },
      },
      issues: aiFindings.filter((f: any) => !f.passed).map((f: any) => ({
        category: f.category,
        issue: f.issue,
        priority: f.priority,
        howToFix: f.howToFix,
      })),
      passed: aiFindings.filter((f: any) => f.passed).map((f: any) => f.issue),
      recommendations: [
        breakdown.contentAccessibility < 80 ? "Implement server-side rendering (SSR) or add noscript fallback content" : null,
        breakdown.structuredData < 80 ? "Add JSON-LD structured data using schema.org vocabulary" : null,
        breakdown.mcpCompliance != null && breakdown.mcpCompliance < 80 ? "Fix your MCP discovery document at /.well-known/mcp (valid JSON with name and tools)" : null,
        breakdown.crawlability < 80 ? "Add llms.txt file and configure robots.txt for AI crawlers" : null,
      ].filter(Boolean),
    };
  }

  async getImprovementRecommendations(url: string, category?: string) {
    const grade = await storage.getRecentGradeForUrl(url);
    if (!grade) {
      return {
        error: "No grade found for this URL. Run a scan first using check_website_health or visit https://trifused.com/grader",
        url,
      };
    }

    let findings = grade.findings as any[] || [];
    
    if (category) {
      const categoryMap: Record<string, string[]> = {
        'seo': ['seo'],
        'security': ['security'],
        'performance': ['performance'],
        'accessibility': ['accessibility'],
        'mobile': ['mobile'],
        'email': ['email'],
        'ai-readiness': ['content-accessibility', 'structured-data', 'mcp-compliance', 'webmcp', 'llms-txt', 'crawlability', 'agent-accessibility'],
      };
      const cats = categoryMap[category.toLowerCase()] || [category];
      findings = findings.filter((f: any) => cats.includes(f.category));
    }

    const issues = findings.filter((f: any) => !f.passed);
    const critical = issues.filter((f: any) => f.priority === 'critical');
    const important = issues.filter((f: any) => f.priority === 'important');
    const optional = issues.filter((f: any) => f.priority === 'optional');

    return {
      url: grade.url,
      overallScore: grade.overallScore,
      totalIssues: issues.length,
      recommendations: {
        critical: critical.map((f: any) => ({
          category: f.category,
          issue: f.issue,
          impact: f.impact,
          howToFix: f.howToFix,
        })),
        important: important.map((f: any) => ({
          category: f.category,
          issue: f.issue,
          impact: f.impact,
          howToFix: f.howToFix,
        })),
        optional: optional.map((f: any) => ({
          category: f.category,
          issue: f.issue,
          impact: f.impact,
          howToFix: f.howToFix,
        })),
      },
      quickWins: issues.slice(0, 3).map((f: any) => f.howToFix),
      summary: `Found ${critical.length} critical, ${important.length} important, and ${optional.length} optional issues. Address critical issues first for the biggest score improvement.`,
    };
  }

  async compareWebsites(url1: string, url2: string) {
    const [grade1, grade2] = await Promise.all([
      storage.getRecentGradeForUrl(url1),
      storage.getRecentGradeForUrl(url2),
    ]);

    if (!grade1 && !grade2) {
      return { error: "No grades found for either URL. Run scans first." };
    }
    if (!grade1) {
      return { error: `No grade found for ${url1}. Run a scan first.` };
    }
    if (!grade2) {
      return { error: `No grade found for ${url2}. Run a scan first.` };
    }

    const compare = (a: number, b: number) => ({ 
      site1: a, 
      site2: b, 
      difference: a - b,
      winner: a > b ? 'site1' : a < b ? 'site2' : 'tie',
    });

    return {
      site1: { url: grade1.url, name: grade1.companyName || grade1.domain },
      site2: { url: grade2.url, name: grade2.companyName || grade2.domain },
      comparison: {
        overall: compare(grade1.overallScore, grade2.overallScore),
        seo: compare(grade1.seoScore, grade2.seoScore),
        security: compare(grade1.securityScore, grade2.securityScore),
        performance: compare(grade1.performanceScore, grade2.performanceScore),
        accessibility: compare(grade1.accessibilityScore, grade2.accessibilityScore),
        mobile: compare(grade1.mobileScore || 0, grade2.mobileScore || 0),
        email: compare(grade1.emailSecurityScore || 0, grade2.emailSecurityScore || 0),
        aiReadiness: compare(grade1.aiReadinessScore || 0, grade2.aiReadinessScore || 0),
      },
      summary: `${grade1.companyName || grade1.domain} (${grade1.overallScore}) vs ${grade2.companyName || grade2.domain} (${grade2.overallScore}): ${grade1.overallScore > grade2.overallScore ? 'Site 1 wins' : grade1.overallScore < grade2.overallScore ? 'Site 2 wins' : 'Tie'} overall.`,
    };
  }

  async scanDomain(domain: string) {
    if (!domain || typeof domain !== 'string') {
      return { error: "Missing required field: domain", success: false };
    }

    // Clean domain - remove protocol and path if provided
    const cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0].toLowerCase();

    const result: Record<string, any> = {
      domain: cleanDomain,
      timestamp: new Date().toISOString(),
      dns: {},
      hosting: {},
      blacklist: {},
    };

    // DNS Resolution - check IPv4 first, fail fast if domain doesn't exist
    let hasAnyDns = false;
    try {
      const addresses = await dns.resolve4(cleanDomain);
      result.dns.ipv4 = addresses;
      result.dns.hasIpv4 = true;
      hasAnyDns = true;
    } catch (err: any) {
      result.dns.ipv4 = [];
      result.dns.hasIpv4 = false;
      if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') {
        result.dns.error = `Domain '${cleanDomain}' does not exist or has no DNS records`;
      }
    }

    try {
      const addresses = await dns.resolve6(cleanDomain);
      result.dns.ipv6 = addresses;
      result.dns.hasIpv6 = true;
      hasAnyDns = true;
    } catch {
      result.dns.ipv6 = [];
      result.dns.hasIpv6 = false;
    }

    // If no DNS records at all, return early with error
    if (!hasAnyDns) {
      result.status = 'unresolvable';
      result.error = `Cannot resolve domain '${cleanDomain}'. The domain may not exist or has no DNS records.`;
      return result;
    }

    // SSRF protection: validate the domain does not resolve to a private/internal address.
    // validateUrlForSSRF resolves the hostname once via dns.lookup and returns the
    // validated IP as resolvedIp.  We pin all subsequent outbound connections to that
    // exact address so an attacker who controls the domain's DNS cannot rebind it to
    // an internal address between the validation lookup and the actual TCP connection
    // (DNS-rebinding attack).
    const ssrfCheck = await validateUrlForSSRF(`https://${cleanDomain}`);
    if (!ssrfCheck.valid) {
      return { error: "Domain resolves to a private or internal address and cannot be scanned", success: false };
    }

    // resolvedIp MUST be present for any valid SSRF check result; reject
    // immediately if it is absent so we never fall back to an unpinned fetch.
    if (!ssrfCheck.resolvedIp) {
      return { error: "SSRF validation did not return a resolved IP — scan blocked", success: false };
    }

    // Nameservers
    try {
      const ns = await dns.resolveNs(cleanDomain);
      result.dns.nameservers = ns;
    } catch {
      result.dns.nameservers = [];
    }

    // CNAME records
    try {
      const cname = await dns.resolveCname(cleanDomain);
      result.dns.cname = cname;
    } catch {
      result.dns.cname = [];
    }

    // TXT records
    try {
      const txt = await dns.resolveTxt(cleanDomain);
      result.dns.txtRecords = txt.flat();
    } catch {
      result.dns.txtRecords = [];
    }

    // Hosting geo-location using ip-api.com (http is required by free tier)
    if (result.dns.ipv4 && result.dns.ipv4.length > 0) {
      const ip = result.dns.ipv4[0];
      result.hosting.ip = ip;
      
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,isp,as,org`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);
        
        if (response.ok) {
          const data = await response.json() as any;
          if (data.status === 'success') {
            result.hosting = {
              ip,
              country: data.country,
              countryCode: data.countryCode,
              region: data.regionName,
              city: data.city,
              isp: data.isp,
              asn: data.as,
              organization: data.org,
            };
          }
        }
      } catch {
        // Geo lookup failed, keep IP only
      }

      // Blacklist check
      const reputation = await checkBlacklists(ip);
      result.blacklist = {
        status: reputation.blacklistStatus,
        checkedLists: reputation.blacklistDetails.map(d => d.blacklist),
        listedOn: reputation.blacklistDetails.filter(d => d.listed).map(d => d.blacklist),
        details: reputation.blacklistDetails,
      };
    }

    // The guard above guarantees ssrfCheck.resolvedIp is set.  Pin all
    // outbound TCP connections to that exact address so no second DNS lookup
    // occurs here — closing the DNS-rebinding window where an attacker who
    // controls the domain could swap its DNS record from a public IP (which
    // passes validation) to an internal address (127.0.0.1, 10.x.x.x,
    // 169.254.169.254, …) between the validateUrlForSSRF call and the
    // actual HTTP connection.
    const pinnedIp: string = ssrfCheck.resolvedIp;

    // Check for HTTP/HTTPS connectivity using the pinned IP — no fresh DNS
    // lookup occurs because pinnedFetch connects to pinnedIp at the TCP level.
    try {
      const { status, location } = await pinnedFetch(cleanDomain, pinnedIp, 'https');
      result.redirects = {
        hasHttps: true,
        statusCode: status,
        redirectsTo: location,
      };
    } catch {
      try {
        const { status, location } = await pinnedFetch(cleanDomain, pinnedIp, 'http');
        result.redirects = {
          hasHttps: false,
          statusCode: status,
          redirectsTo: location,
        };
      } catch {
        result.redirects = { error: 'Domain unreachable via HTTP/HTTPS' };
      }
    }

    result.status = 'success';
    return result;
  }

  async scanEmailSecurity(domain: string) {
    if (!domain || typeof domain !== 'string') {
      return { error: "Missing required field: domain", success: false };
    }

    // Clean domain
    const cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0].toLowerCase();

    const result: Record<string, any> = {
      domain: cleanDomain,
      timestamp: new Date().toISOString(),
      score: 100,
      findings: [],
    };

    // MX Records
    let hasMx = false;
    try {
      const mx = await dns.resolveMx(cleanDomain);
      result.mxRecords = mx.map(r => ({ exchange: r.exchange, priority: r.priority }));
      hasMx = mx.length > 0;
    } catch {
      result.mxRecords = [];
    }
    
    if (hasMx) {
      result.findings.push({ check: 'MX Records', status: 'pass', detail: `${result.mxRecords.length} MX record(s) configured` });
    } else {
      result.findings.push({ check: 'MX Records', status: 'fail', detail: 'No MX records found' });
      result.score -= 20;
    }

    // SPF Record
    let hasSpf = false;
    let spfRecord: string | null = null;
    try {
      const txtRecords = await dns.resolveTxt(cleanDomain);
      spfRecord = txtRecords.flat().find(r => r.startsWith('v=spf1')) || null;
      hasSpf = !!spfRecord;
    } catch {
      // No TXT records
    }
    
    if (hasSpf) {
      result.spf = { record: spfRecord, status: 'configured' };
      result.findings.push({ check: 'SPF', status: 'pass', detail: 'SPF record configured' });
    } else {
      result.spf = { record: null, status: 'missing' };
      result.findings.push({ check: 'SPF', status: 'fail', detail: 'Missing SPF record', recommendation: 'Add v=spf1 include:_spf.google.com ~all' });
      result.score -= 25;
    }

    // DMARC Record
    let hasDmarc = false;
    let dmarcRecord: string | null = null;
    try {
      const dmarcRecords = await dns.resolveTxt(`_dmarc.${cleanDomain}`);
      dmarcRecord = dmarcRecords.flat().find(r => r.startsWith('v=DMARC1')) || null;
      hasDmarc = !!dmarcRecord;
    } catch {
      // No DMARC records
    }
    
    if (hasDmarc) {
      result.dmarc = { record: dmarcRecord, status: 'configured' };
      result.findings.push({ check: 'DMARC', status: 'pass', detail: 'DMARC policy configured' });
    } else {
      result.dmarc = { record: null, status: 'missing' };
      result.findings.push({ check: 'DMARC', status: 'fail', detail: 'Missing DMARC policy', recommendation: 'Add v=DMARC1; p=quarantine; rua=mailto:dmarc@domain.com' });
      result.score -= 25;
    }

    // DKIM - check common selectors
    const dkimSelectors = ['default', 'google', 'selector1', 'selector2', 'k1', 's1'];
    let foundDkim = false;
    let dkimSelector = '';
    
    for (const selector of dkimSelectors) {
      try {
        const dkimRecords = await dns.resolveTxt(`${selector}._domainkey.${cleanDomain}`);
        if (dkimRecords.length > 0) {
          foundDkim = true;
          dkimSelector = selector;
          break;
        }
      } catch {
        // Continue checking
      }
    }

    if (foundDkim) {
      result.dkim = { selector: dkimSelector, status: 'configured' };
      result.findings.push({ check: 'DKIM', status: 'pass', detail: `DKIM signature found (selector: ${dkimSelector})` });
    } else {
      result.dkim = { selector: null, status: 'not_found' };
      result.findings.push({ check: 'DKIM', status: 'warn', detail: 'No DKIM signature detected (common selectors checked)', recommendation: 'Configure DKIM with your email provider' });
      result.score -= 20;
    }

    result.score = Math.max(0, result.score);
    result.grade = result.score >= 90 ? 'A' : result.score >= 80 ? 'B' : result.score >= 70 ? 'C' : result.score >= 60 ? 'D' : 'F';

    return result;
  }

  async scanCompliance(url: string) {
    if (!url || typeof url !== 'string') {
      return { error: "Missing required field: url", success: false };
    }

    // Get existing grade if available
    const grade = await storage.getRecentGradeForUrl(url);
    
    if (!grade) {
      return {
        error: `No grade found for ${url}. Run a website scan first using check_website_health or the Vibe2A grader.`,
        suggestion: "Use the Vibe2A website grader to scan this URL first, then run compliance checks.",
      };
    }

    const result: Record<string, any> = {
      url: grade.url,
      domain: grade.domain,
      timestamp: new Date().toISOString(),
      compliance: {},
    };

    // Extract compliance scores from grade (using type assertion for optional fields)
    const gradeAny = grade as any;
    
    if (gradeAny.fdicScore !== null && gradeAny.fdicScore !== undefined) {
      result.compliance.fdic = {
        score: gradeAny.fdicScore,
        status: gradeAny.fdicScore >= 80 ? 'compliant' : gradeAny.fdicScore >= 50 ? 'partial' : 'non-compliant',
        description: 'FDIC banking regulations compliance indicators',
      };
    }

    if (gradeAny.pciScore !== null && gradeAny.pciScore !== undefined) {
      result.compliance.pci = {
        score: gradeAny.pciScore,
        status: gradeAny.pciScore >= 80 ? 'compliant' : gradeAny.pciScore >= 50 ? 'partial' : 'non-compliant',
        description: 'PCI-DSS payment card industry data security standards',
      };
    }

    if (gradeAny.gdprScore !== null && gradeAny.gdprScore !== undefined) {
      result.compliance.gdpr = {
        score: gradeAny.gdprScore,
        status: gradeAny.gdprScore >= 80 ? 'compliant' : gradeAny.gdprScore >= 50 ? 'partial' : 'non-compliant',
        description: 'GDPR data protection and privacy requirements',
      };
    }

    if (gradeAny.secScore !== null && gradeAny.secScore !== undefined) {
      result.compliance.sec = {
        score: gradeAny.secScore,
        status: gradeAny.secScore >= 80 ? 'compliant' : gradeAny.secScore >= 50 ? 'partial' : 'non-compliant',
        description: 'SEC securities regulations compliance indicators',
      };
    }

    if (gradeAny.adaScore !== null && gradeAny.adaScore !== undefined) {
      result.compliance.ada = {
        score: gradeAny.adaScore,
        status: gradeAny.adaScore >= 80 ? 'compliant' : gradeAny.adaScore >= 50 ? 'partial' : 'non-compliant',
        description: 'ADA/WCAG accessibility requirements',
      };
    }

    if (gradeAny.fcaScore !== null && gradeAny.fcaScore !== undefined) {
      result.compliance.fca = {
        score: gradeAny.fcaScore,
        status: gradeAny.fcaScore >= 80 ? 'compliant' : gradeAny.fcaScore >= 50 ? 'partial' : 'non-compliant',
        description: 'FCA UK financial services regulations',
      };
    }

    // Include compliance flags if available
    if (gradeAny.complianceFlags) {
      result.detailedFlags = gradeAny.complianceFlags;
    }

    // Security-related compliance
    result.security = {
      overallScore: grade.securityScore,
    };

    // Check if any compliance data was found
    const scores = Object.values(result.compliance).filter((c: any) => c && typeof c.score === 'number').map((c: any) => c.score);
    
    if (scores.length === 0) {
      result.note = "No compliance scores available for this website. Compliance scoring requires a full scan with compliance checks enabled.";
    }
    
    result.summary = {
      checksRun: scores.length,
      averageScore: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      overallStatus: scores.length === 0 ? 'not_available' : scores.every((s: number) => s >= 80) ? 'compliant' : scores.some((s: number) => s < 50) ? 'non-compliant' : 'partial',
    };

    return result;
  }

  async bookConsultation(
    name: string,
    email: string,
    message: string,
    company?: string,
    website?: string,
    context: MCPCallContext = {},
  ) {
    const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    const fields = { name: str(name), email: str(email), message: str(message), company: str(company), website: str(website) };

    if (!fields.name) return { error: "Missing required field: name", success: false };
    if (!fields.email || !CONSULTATION_EMAIL_RE.test(fields.email)) {
      return { error: "Missing or invalid required field: email", success: false };
    }
    if (!fields.message) return { error: "Missing required field: message", success: false };
    for (const [field, max] of Object.entries(CONSULTATION_LIMITS)) {
      if (fields[field as keyof typeof fields].length > max) {
        return { error: `Field ${field} is too long (max ${max} characters)`, success: false };
      }
    }

    const limiter = this.deps.consultationLimiter ?? defaultConsultationLimiter;
    const limitKey = context.userId ? `user:${context.userId}` : `ip:${context.ipAddress || "unknown"}`;
    if (!limiter.tryConsume(limitKey)) {
      return {
        error: "Too many consultation requests. Please try again later or email hello@trifused.com.",
        success: false,
      };
    }

    try {
      const createSubmission = this.deps.createContactSubmission ?? storage.createContactSubmission.bind(storage);
      const submission = await createSubmission({
        name: fields.name,
        email: fields.email,
        company: fields.company || null,
        message: `[MCP Consultation Request]${fields.website ? ` Website: ${fields.website}` : ''}\n\n${fields.message}`,
      });

      return {
        success: true,
        message: "Consultation request submitted successfully. A TriFused team member will follow up by email.",
        referenceId: submission.id,
        details: {
          name: fields.name,
          email: fields.email,
          company: fields.company || 'Not provided',
          website: fields.website || 'Not provided',
        },
        nextSteps: [
          "A team member will review your request",
          "Expect a response within 24 business hours",
          "For urgent matters, email hello@trifused.com directly",
        ],
      };
    } catch (error: any) {
      console.error("[MCP] book_consultation failed:", error);
      return { error: "Failed to submit consultation request. Please email hello@trifused.com.", success: false };
    }
  }

  async handleToolCall(name: string, args: Record<string, unknown>, context: MCPCallContext = {}) {
    switch (name) {
      case "grade_site":
        return await this.gradeSite(
          args.url as string,
          Boolean(args.forceRefresh),
        );

      case "get_issue_fix":
        return this.getIssueFix({
          issueId: args.issueId as string | undefined,
          issue: args.issue as string | undefined,
          category: args.category as string | undefined,
          url: args.url as string | undefined,
        });

      case "check_website_health":
        return await this.checkWebsiteHealth(
          args.url as string,
          args.checks as string[] | undefined,
          args.useLighthouse as boolean | undefined
        );

      case "get_website_grade":
        return await this.getWebsiteGrade(args.url as string);

      case "get_website_scorecard":
        return await this.getWebsiteScorecard(args.url as string);

      case "analyze_ai_readiness":
        return await this.analyzeAiReadiness(args.url as string);

      case "get_improvement_recommendations":
        return await this.getImprovementRecommendations(args.url as string, args.category as string | undefined);

      case "compare_websites":
        return await this.compareWebsites(args.url1 as string, args.url2 as string);

      case "scan_domain":
        return await this.scanDomain(args.domain as string);

      case "scan_email_security":
        return await this.scanEmailSecurity(args.domain as string);

      case "scan_compliance":
        return await this.scanCompliance(args.url as string);

      case "list_graded_websites":
        return await this.listGradedWebsites(args.limit as number | undefined, context);

      case "get_blog_posts":
        return await this.getBlogPosts(args.limit as number | undefined);

      case "get_services":
        return this.getServices();

      case "get_api_documentation":
        return this.getApiDocumentation(args.section as string | undefined);

      case "get_about":
        return this.getAbout();

      case "book_consultation":
        return await this.bookConsultation(
          args.name as string,
          args.email as string,
          args.message as string,
          args.company as string | undefined,
          args.website as string | undefined,
          context,
        );

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }
}

export async function handleMCPRequest(
  request: {
    jsonrpc: string;
    id?: number | string;
    method: string;
    params?: Record<string, unknown>;
  },
  mcpService: MCPHealthCheckService,
  context: MCPCallContext = {},
): Promise<{
  jsonrpc: string;
  id?: number | string;
  result?: unknown;
  error?: { code: number; message: string };
}> {
  const { jsonrpc, id, method, params } = request;

  if (jsonrpc !== "2.0") {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid JSON-RPC version" },
    };
  }

  try {
    switch (method) {
      case "initialize":
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: negotiateProtocolVersion(params?.protocolVersion),
            capabilities: {
              tools: {},
            },
            serverInfo: {
              name: "vibe2a-mcp",
              version: "1.0.0",
            },
          },
        };

      case "tools/list":
        return {
          jsonrpc: "2.0",
          id,
          result: {
            tools: mcpService.getTools(),
          },
        };

      case "tools/call":
        const toolParams = params as { name: string; arguments: Record<string, unknown> };
        const toolResult = await mcpService.handleToolCall(
          toolParams.name,
          toolParams.arguments || {},
          context,
        );
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(toolResult, null, 2),
              },
            ],
          },
        };

      case "ping":
        return {
          jsonrpc: "2.0",
          id,
          result: {},
        };

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        };
    }
  } catch (error: any) {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32000, message: error.message || "Internal error" },
    };
  }
}

export const mcpService = new MCPHealthCheckService();
