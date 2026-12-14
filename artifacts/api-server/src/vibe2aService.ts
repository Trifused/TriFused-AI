import { validateAIReadiness, AIReadinessResult } from "./aiReadinessService";
import { analyzeCanonicalization, CanonicalCheckResult } from "./canonicalizationService";
import { analyzeAEOReadiness, AEOReadinessResult } from "./aeoReadinessService";
import { 
  Vibe2AResult, 
  Vibe2AFinding, 
  Vibe2AAnalyzeRequest,
  Vibe2AError,
  getGradeLetter,
  summarizeFindings,
  Vibe2ACategoryScores,
  Vibe2AAIReadinessBreakdown,
} from "./shared/vibe2a";
import * as cheerio from "cheerio";
import { validateUrlForSSRF, safeFetch } from "./utils/ssrfProtection";

export interface Vibe2AServiceOptions {
  includeAiReadiness?: boolean;
  includeLighthouse?: boolean;
  includeSecurityScan?: boolean;
  forceRefresh?: boolean;
  timeout?: number;
  includeCanonicalCheck?: boolean;
  includeAEOCheck?: boolean;
}

const DEFAULT_OPTIONS: Vibe2AServiceOptions = {
  includeAiReadiness: true,
  includeLighthouse: false,
  includeSecurityScan: false,
  forceRefresh: false,
  timeout: 30000,
};

export class Vibe2AService {
  private options: Vibe2AServiceOptions;

  constructor(options: Vibe2AServiceOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  async analyzeUrl(url: string, options?: Vibe2AServiceOptions): Promise<Vibe2AResult | Vibe2AError> {
    const mergedOptions = { ...this.options, ...options };
    const startTime = Date.now();

    try {
      const validationResult = await this.validateUrl(url);
      if (!validationResult.valid) {
        return {
          success: false,
          error: validationResult.error || "Invalid URL",
          code: "INVALID_URL",
          message: validationResult.error || "The provided URL is not valid or cannot be analyzed",
        };
      }

      const fetchResult = await this.fetchWebsite(url, mergedOptions.timeout || 30000);
      if (!fetchResult.success) {
        return {
          success: false,
          error: fetchResult.error || "Failed to fetch website",
          code: fetchResult.code || "URL_UNREACHABLE",
          message: fetchResult.error || "Could not reach the website",
        };
      }

      const html = fetchResult.html!;
      const headers = fetchResult.headers || {};
      const renderedHtml = fetchResult.renderedHtml || null;
      const $ = cheerio.load(html);

      const seoAnalysis = this.analyzeSEO($, url);
      const securityAnalysis = this.analyzeSecurity(url, headers);
      const structureAnalysis = this.analyzeStructure($, url);
      const performanceAnalysis = this.analyzePerformance($, html);
      
      let aiReadinessResult: AIReadinessResult | null = null;
      if (mergedOptions.includeAiReadiness) {
        aiReadinessResult = await validateAIReadiness(url, html, renderedHtml, headers);
      }

      let canonicalResult: CanonicalCheckResult | null = null;
      if (mergedOptions.includeCanonicalCheck) {
        const canonicalTagHref = $('link[rel="canonical"]').attr('href') || null;
        try {
          canonicalResult = await analyzeCanonicalization(url, canonicalTagHref);
        } catch {
          // Non-fatal; treat as unavailable
        }
      }

      let aeoResult: AEOReadinessResult | null = null;
      if (mergedOptions.includeAEOCheck) {
        try {
          aeoResult = analyzeAEOReadiness(html);
        } catch {
          // Non-fatal; treat as unavailable
        }
      }

      const allFindings: Vibe2AFinding[] = [
        ...seoAnalysis.findings,
        ...securityAnalysis.findings,
        ...structureAnalysis.findings,
        ...performanceAnalysis.findings,
      ];

      if (aiReadinessResult) {
        allFindings.push(...aiReadinessResult.findings.map(f => ({
          category: f.category,
          subcategory: f.subcategory,
          issue: f.issue,
          impact: f.impact,
          priority: f.priority,
          howToFix: f.howToFix,
          codeExample: f.codeExample,
          passed: f.passed,
        })));
      }

      if (canonicalResult) {
        const c = canonicalResult.checks;
        const hops = canonicalResult.details.redirectHops;

        // Always emit all 8 pass/fail findings
        // Check 1: canonical tag exists
        allFindings.push(c.canonicalTagExists
          ? { category: "canonicalization", issue: "Canonical tag present", impact: "Canonical tag helps prevent duplicate content indexing", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "No canonical tag found", impact: "Search engines may index duplicate versions of your page", priority: "important", howToFix: 'Add <link rel="canonical" href="your-url"> to your HTML head', passed: false });
        // Check 2: canonical tag is a valid URL
        allFindings.push(c.canonicalTagValid
          ? { category: "canonicalization", issue: "Canonical tag href is a valid URL", impact: "Well-formed canonical tag", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "Canonical tag href is missing or not a valid URL", impact: "Invalid canonical tags are ignored by search engines", priority: "important", howToFix: "Ensure the canonical href is a fully-qualified absolute URL", passed: false });
        // Check 3: canonical is self-referencing (against final URL)
        allFindings.push(c.canonicalIsSelfReferencing
          ? { category: "canonicalization", issue: "Canonical tag is self-referencing", impact: "Correct self-referencing canonical confirms this is the preferred URL", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "Canonical tag does not self-reference the final URL", impact: "Cross-page or missing canonicals can signal to search engines that another page is preferred", priority: "important", howToFix: "Verify the canonical href points to this page's final URL", passed: false });
        // Check 4: HTTP → HTTPS (actual redirect probe)
        allFindings.push(c.httpToHttpsRedirect
          ? { category: "canonicalization", issue: "HTTP redirects to HTTPS (301/302 confirmed)", impact: "Secure redirect is in place", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "HTTP version does not redirect to HTTPS", impact: "Unsecured HTTP traffic is a security risk and negative SEO signal", priority: "critical", howToFix: "Configure your server to issue a 301 redirect from http:// to https://", passed: false });
        // Check 5: WWW consolidation (actual redirect probe)
        allFindings.push(c.wwwConsolidated
          ? { category: "canonicalization", issue: "WWW and non-WWW versions consolidated via redirect", impact: "Single canonical version concentrates ranking signals", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "WWW and non-WWW versions not consolidated", impact: "Duplicate content signals reduce ranking strength", priority: "important", howToFix: "Pick one canonical version (www or non-www) and redirect the other with a 301", passed: false });
        // Check 6: redirect hops ≤ 2
        allFindings.push(c.redirectHopsAcceptable
          ? { category: "canonicalization", issue: `Redirect chain is ${hops} hop${hops === 1 ? '' : 's'} (acceptable)`, impact: "Short redirect chain minimises latency", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: `Redirect chain has ${hops} hops (recommended: ≤2)`, impact: "Long redirect chains slow page load and dilute link equity", priority: "important", howToFix: "Consolidate redirects to a single hop where possible", passed: false });
        // Check 7: no redirect loop
        allFindings.push(c.noRedirectLoop
          ? { category: "canonicalization", issue: "No redirect loop detected", impact: "Redirect chain terminates correctly", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "Redirect loop detected", impact: "Browsers and crawlers cannot reach your page", priority: "critical", howToFix: "Audit your server redirect rules and remove circular references", passed: false });
        // Check 8: canonical matches final URL
        allFindings.push(c.canonicalMatchesFinalUrl
          ? { category: "canonicalization", issue: "Canonical URL matches final redirect destination", impact: "Consistent canonical and redirect signals", priority: "optional", howToFix: "", passed: true }
          : { category: "canonicalization", issue: "Canonical URL does not match final redirect destination", impact: "Conflicting signals between canonical and redirect destination confuse crawlers", priority: "important", howToFix: "Align the canonical href with the final landing URL after all redirects", passed: false });
      }

      if (aeoResult) {
        const a = aeoResult.checks;
        allFindings.push(a.hasFAQPageSchema
          ? { category: "aeo", issue: "FAQPage schema detected", impact: "FAQ structured data signals Q&A content to AI answer engines", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "No FAQPage schema found", impact: "FAQ schema is one of the most cited schema types in AI-generated answers", priority: "important", howToFix: 'Add <script type="application/ld+json"> with @type: FAQPage and a mainEntity array of Q&A pairs', passed: false });
        allFindings.push(a.hasHowToSchema
          ? { category: "aeo", issue: "HowTo schema detected", impact: "Step-by-step HowTo schema helps AI engines cite instructional content", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "No HowTo schema found", impact: "HowTo schema increases citation likelihood for instructional pages", priority: "important", howToFix: 'Add <script type="application/ld+json"> with @type: HowTo and a step array', passed: false });
        allFindings.push(a.hasArticleSchema
          ? { category: "aeo", issue: "Article schema has headline and description", impact: "Complete Article schema helps AI engines accurately attribute and cite content", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "Article schema missing or incomplete (needs headline + description)", impact: "Incomplete Article schema reduces AI citation accuracy", priority: "important", howToFix: "Add or complete Article/BlogPosting JSON-LD with both headline and description fields", passed: false });
        allFindings.push(a.hasRecentDateModified
          ? { category: "aeo", issue: "Content updated within the last 12 months (dateModified)", impact: "Freshness is a strong signal for AI answer engine citation", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "No recent dateModified in structured data (or older than 12 months)", impact: "AI engines strongly prefer recently updated content — most citations come from pages updated within 6–12 months", priority: "important", howToFix: "Add or update the dateModified field in your Article/WebPage JSON-LD to reflect the last meaningful content update", passed: false });
        allFindings.push(a.hasDatePublished
          ? { category: "aeo", issue: "datePublished present in structured data", impact: "Publication date helps AI engines assess content credibility and recency", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "No datePublished in structured data", impact: "Missing publication date weakens content authority signals", priority: "important", howToFix: "Add a datePublished field to your Article or WebPage JSON-LD block", passed: false });
        allFindings.push(a.directAnswerNearTop
          ? { category: "aeo", issue: "Direct answer appears near the top of the page", impact: "Leading with the answer matches the extract pattern used by AI answer engines", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "No concise direct answer found near the top of the page", impact: "AI engines extract answers from the first substantive paragraph — burying the answer reduces citation likelihood", priority: "important", howToFix: "Open the main content with a short, declarative paragraph (≤120 words) that directly answers the page's core question", passed: false });
        allFindings.push(a.questionFormHeadings
          ? { category: "aeo", issue: "Question-form headings detected (H2/H3)", impact: "Question headings match natural language queries used by AI answer engines", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "No question-form headings found (H2/H3)", impact: "Headings phrased as questions align page structure with how AI engines retrieve answers", priority: "important", howToFix: "Rephrase at least one H2 or H3 heading as a question (e.g. 'How does X work?' or 'What is Y?')", passed: false });
        allFindings.push(a.independentlyCitableSections
          ? { category: "aeo", issue: "Each H2 section has sufficient independent content (≥40 words)", impact: "Self-contained sections are easier for AI engines to extract and cite individually", priority: "optional", howToFix: "", passed: true }
          : { category: "aeo", issue: "Some H2 sections have too little standalone content (<40 words)", impact: "Thin sections cannot be cited independently — AI engines skip them", priority: "important", howToFix: "Ensure each H2 section contains at least 40 words of body text before the next heading", passed: false });
      }

      const priorityOrder = { critical: 0, important: 1, optional: 2 };
      allFindings.sort((a, b) => {
        if (a.passed !== b.passed) return a.passed ? 1 : -1;
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

      const categoryScores: Vibe2ACategoryScores = {
        seo: seoAnalysis.score,
        security: securityAnalysis.score,
        aiReadiness: aiReadinessResult?.score ?? 70,
        structure: structureAnalysis.score,
        performance: performanceAnalysis.score,
        ...(canonicalResult !== null ? { canonicalization: canonicalResult.score } : {}),
        ...(aeoResult !== null ? { aeo: aeoResult.score } : {}),
      };

      const overallScore = Math.round(
        (categoryScores.seo * 0.20) +
        (securityAnalysis.score * 0.20) +
        (categoryScores.aiReadiness * 0.25) +
        (categoryScores.structure * 0.20) +
        (categoryScores.performance * 0.15)
      );

      const aiReadinessBreakdown: Vibe2AAIReadinessBreakdown | undefined = aiReadinessResult ? {
        contentAccessibility: aiReadinessResult.breakdown.contentAccessibility,
        structuredData: aiReadinessResult.breakdown.structuredData,
        mcpCompliance: aiReadinessResult.breakdown.mcpCompliance,
        crawlability: aiReadinessResult.breakdown.crawlability,
      } : undefined;

      const ogTitle = $('meta[property="og:title"]').attr('content') || null;
      const ogDescription = $('meta[property="og:description"]').attr('content') || null;
      const ogImage = $('meta[property="og:image"]').attr('content') || null;
      let favicon = $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href') || null;
      if (favicon && !favicon.startsWith('http')) {
        const parsedUrl = new URL(url);
        favicon = `${parsedUrl.protocol}//${parsedUrl.host}${favicon.startsWith('/') ? '' : '/'}${favicon}`;
      }

      return {
        success: true,
        overallScore: Math.max(0, Math.min(100, overallScore)),
        grade: getGradeLetter(overallScore),
        categoryScores,
        aiReadinessBreakdown,
        findings: allFindings,
        summary: summarizeFindings(allFindings),
        metadata: {
          url,
          scannedAt: new Date().toISOString(),
          scanDuration: Date.now() - startTime,
          isSSR: aiReadinessResult?.metadata.isSSR,
          hasLlmsTxt: aiReadinessResult?.metadata.hasLlmsTxt,
          hasMcpEndpoint: aiReadinessResult?.metadata.hasMcpEndpoint,
          jsonLdCount: aiReadinessResult?.metadata.jsonLdCount,
          ogTitle,
          ogDescription,
          ogImage,
          favicon,
        },
      };

    } catch (error: any) {
      console.error("[Vibe2A] Analysis error:", error);
      return {
        success: false,
        error: error.message || "Internal error",
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred during analysis",
      };
    }
  }

  private async validateUrl(url: string): Promise<{ valid: boolean; error?: string }> {
    return validateUrlForSSRF(url);
  }

  private async fetchWebsite(url: string, timeout: number): Promise<{
    success: boolean;
    html?: string;
    headers?: Record<string, string>;
    renderedHtml?: string | null;
    error?: string;
    code?: "URL_UNREACHABLE" | "TIMEOUT" | "RESPONSE_TOO_LARGE";
  }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await safeFetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Vibe2A/1.0 (https://vibe2a.com; AI Readiness Scanner)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      }, controller.signal);

      clearTimeout(timeoutId);

      if (!response.ok) {
        return {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
          code: "URL_UNREACHABLE",
        };
      }

      // Reject non-HTML content types early to avoid reading binary blobs or
      // large non-text assets into memory.
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        return {
          success: false,
          error: "Response is not HTML",
          code: "URL_UNREACHABLE",
        };
      }

      // Enforce a 10 MB cap — checked via Content-Length first, then streamed
      // with a running byte counter to avoid buffering oversized bodies.
      const HTML_MAX_BYTES = 10 * 1024 * 1024;
      const contentLengthRaw = response.headers.get('content-length');
      if (contentLengthRaw) {
        const cl = parseInt(contentLengthRaw, 10);
        if (!isNaN(cl) && cl > HTML_MAX_BYTES) {
          return {
            success: false,
            error: "Response too large (> 10 MB)",
            code: "RESPONSE_TOO_LARGE",
          };
        }
      }

      if (!response.body) {
        return {
          success: false,
          error: "No response body",
          code: "URL_UNREACHABLE",
        };
      }

      const reader = response.body.getReader();
      const htmlChunks: Uint8Array[] = [];
      let htmlTotalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        htmlTotalBytes += value.length;
        if (htmlTotalBytes > HTML_MAX_BYTES) {
          reader.cancel();
          return {
            success: false,
            error: "Response too large (> 10 MB)",
            code: "RESPONSE_TOO_LARGE",
          };
        }
        htmlChunks.push(value);
      }
      const html = Buffer.concat(htmlChunks.map(c => Buffer.from(c))).toString('utf-8');

      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key.toLowerCase()] = value;
      });

      return {
        success: true,
        html,
        headers,
        renderedHtml: null,
      };

    } catch (error: any) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: "Request timed out",
          code: "TIMEOUT",
        };
      }
      return {
        success: false,
        error: error.message || "Failed to fetch website",
        code: "URL_UNREACHABLE",
      };
    }
  }

  private analyzeSEO($: cheerio.CheerioAPI, url: string): { score: number; findings: Vibe2AFinding[] } {
    const findings: Vibe2AFinding[] = [];
    let score = 100;

    const title = $('title').text().trim();
    if (!title) {
      findings.push({
        category: "seo",
        issue: "Missing page title",
        impact: "Page titles are crucial for SEO and user experience",
        priority: "critical",
        howToFix: "Add a <title> tag inside your <head> section with a descriptive title (50-60 characters recommended)",
        passed: false,
      });
      score -= 15;
    } else if (title.length < 30 || title.length > 70) {
      findings.push({
        category: "seo",
        issue: `Title length is ${title.length} characters (recommended: 50-60)`,
        impact: "Titles that are too short or too long may be truncated in search results",
        priority: "important",
        howToFix: "Adjust your title to be between 50-60 characters for optimal display",
        passed: false,
      });
      score -= 5;
    } else {
      findings.push({
        category: "seo",
        issue: "Page title is well-optimized",
        impact: "Good title helps with search rankings",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const metaDescription = $('meta[name="description"]').attr('content');
    if (!metaDescription) {
      findings.push({
        category: "seo",
        issue: "Missing meta description",
        impact: "Meta descriptions help search engines understand your content and improve click-through rates",
        priority: "critical",
        howToFix: "Add a <meta name=\"description\" content=\"Your description here\"> tag (150-160 characters)",
        passed: false,
      });
      score -= 15;
    } else if (metaDescription.length < 120 || metaDescription.length > 160) {
      findings.push({
        category: "seo",
        issue: `Meta description is ${metaDescription.length} characters (recommended: 150-160)`,
        impact: "Descriptions outside the optimal range may be truncated",
        priority: "important",
        howToFix: "Adjust your meta description to 150-160 characters",
        passed: false,
      });
      score -= 5;
    } else {
      findings.push({
        category: "seo",
        issue: "Meta description is well-optimized",
        impact: "Good descriptions improve click-through rates",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const h1Tags = $('h1');
    if (h1Tags.length === 0) {
      findings.push({
        category: "seo",
        issue: "Missing H1 heading",
        impact: "H1 headings help search engines understand page hierarchy",
        priority: "critical",
        howToFix: "Add a single <h1> tag with your main page heading",
        passed: false,
      });
      score -= 10;
    } else if (h1Tags.length > 1) {
      findings.push({
        category: "seo",
        issue: `Multiple H1 headings found (${h1Tags.length})`,
        impact: "Multiple H1s can confuse search engines about page hierarchy",
        priority: "important",
        howToFix: "Use only one H1 per page for the main heading",
        passed: false,
      });
      score -= 5;
    } else {
      findings.push({
        category: "seo",
        issue: "Single H1 heading present",
        impact: "Good heading structure for SEO",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const canonical = $('link[rel="canonical"]').attr('href');
    if (!canonical) {
      findings.push({
        category: "seo",
        issue: "Missing canonical URL",
        impact: "Canonical tags help prevent duplicate content issues",
        priority: "important",
        howToFix: "Add a <link rel=\"canonical\" href=\"your-url\"> tag",
        passed: false,
      });
      score -= 5;
    } else {
      findings.push({
        category: "seo",
        issue: "Canonical URL present",
        impact: "Helps prevent duplicate content issues",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    return { score: Math.max(0, Math.min(100, score)), findings };
  }

  private analyzeSecurity(url: string, headers: Record<string, string>): { score: number; findings: Vibe2AFinding[] } {
    const findings: Vibe2AFinding[] = [];
    let score = 100;
    const isHttps = url.startsWith("https://");

    if (!isHttps) {
      findings.push({
        category: "security",
        issue: "Site is not served over HTTPS",
        impact: "Unencrypted HTTP traffic exposes visitors to interception and harms search rankings",
        priority: "critical",
        howToFix: "Enable TLS/HTTPS on your host and issue a 301 redirect from http:// to https://",
        passed: false,
      });
      score -= 35;
    } else {
      findings.push({
        category: "security",
        issue: "Site is served over HTTPS",
        impact: "Encrypted transport protects visitors and satisfies browser security baselines",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    if (isHttps && !headers["strict-transport-security"]) {
      findings.push({
        category: "security",
        issue: "Missing Strict-Transport-Security (HSTS) header",
        impact: "Browsers may allow downgrade attacks to plain HTTP on first visit",
        priority: "important",
        howToFix: "Add a Strict-Transport-Security response header with a long max-age",
        codeExample: "Strict-Transport-Security: max-age=63072000; includeSubDomains",
        passed: false,
      });
      score -= 15;
    } else if (isHttps) {
      findings.push({
        category: "security",
        issue: "Strict-Transport-Security (HSTS) header present",
        impact: "Browsers enforce HTTPS automatically",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    if (!headers["content-security-policy"]) {
      findings.push({
        category: "security",
        issue: "Missing Content-Security-Policy header",
        impact: "Leaves pages more vulnerable to cross-site scripting (XSS) and unauthorized script injection",
        priority: "important",
        howToFix: "Add a Content-Security-Policy response header restricting script, style, and frame sources",
        codeExample: "Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'",
        passed: false,
      });
      score -= 20;
    } else {
      findings.push({
        category: "security",
        issue: "Content-Security-Policy header present",
        impact: "Restricts untrusted script execution and framing",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const csp = headers["content-security-policy"] || "";
    const hasFrameProtection = Boolean(headers["x-frame-options"]) || /frame-ancestors/i.test(csp);
    if (!hasFrameProtection) {
      findings.push({
        category: "security",
        issue: "Missing clickjacking protection (X-Frame-Options or CSP frame-ancestors)",
        impact: "Other sites could embed your pages in hidden iframes for clickjacking attacks",
        priority: "important",
        howToFix: "Set X-Frame-Options: DENY (or SAMEORIGIN) and CSP frame-ancestors 'none'",
        codeExample: "X-Frame-Options: DENY",
        passed: false,
      });
      score -= 15;
    } else {
      findings.push({
        category: "security",
        issue: "Clickjacking protection configured",
        impact: "Prevents unauthorized iframe embedding",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const xcto = (headers["x-content-type-options"] || "").toLowerCase();
    if (xcto !== "nosniff") {
      findings.push({
        category: "security",
        issue: "Missing X-Content-Type-Options: nosniff header",
        impact: "Browsers may MIME-sniff responses into executable scripts",
        priority: "important",
        howToFix: "Set the X-Content-Type-Options response header to nosniff",
        codeExample: "X-Content-Type-Options: nosniff",
        passed: false,
      });
      score -= 15;
    } else {
      findings.push({
        category: "security",
        issue: "X-Content-Type-Options: nosniff header present",
        impact: "Prevents browser MIME-type sniffing",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    return { score: Math.max(0, Math.min(100, score)), findings };
  }

  private analyzeStructure($: cheerio.CheerioAPI, url: string): { score: number; findings: Vibe2AFinding[] } {
    const findings: Vibe2AFinding[] = [];
    let score = 100;

    const headings = {
      h1: $('h1').length,
      h2: $('h2').length,
      h3: $('h3').length,
      h4: $('h4').length,
      h5: $('h5').length,
      h6: $('h6').length,
    };

    const totalHeadings = Object.values(headings).reduce((a, b) => a + b, 0);
    if (totalHeadings === 0) {
      findings.push({
        category: "structure",
        issue: "No heading hierarchy found",
        impact: "Proper heading structure helps both users and AI understand content organization",
        priority: "critical",
        howToFix: "Add semantic headings (H1-H6) to structure your content logically",
        passed: false,
      });
      score -= 20;
    } else if (headings.h1 > 0 && headings.h2 === 0 && headings.h3 > 0) {
      findings.push({
        category: "structure",
        issue: "Heading hierarchy skips levels (H1 → H3)",
        impact: "Skipping heading levels can confuse screen readers and AI crawlers",
        priority: "important",
        howToFix: "Ensure headings follow a logical order without skipping levels",
        passed: false,
      });
      score -= 10;
    } else {
      findings.push({
        category: "structure",
        issue: `Good heading hierarchy (${totalHeadings} headings)`,
        impact: "Well-structured content is easier to parse",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const semanticElements = {
      nav: $('nav').length,
      main: $('main').length,
      article: $('article').length,
      section: $('section').length,
      aside: $('aside').length,
      header: $('header').length,
      footer: $('footer').length,
    };

    const totalSemantic = Object.values(semanticElements).reduce((a, b) => a + b, 0);
    if (totalSemantic === 0) {
      findings.push({
        category: "structure",
        issue: "No semantic HTML elements found",
        impact: "Semantic HTML helps AI understand page structure and content relationships",
        priority: "important",
        howToFix: "Use semantic elements like <nav>, <main>, <article>, <section>, <header>, <footer>",
        passed: false,
      });
      score -= 15;
    } else if (!semanticElements.main) {
      findings.push({
        category: "structure",
        issue: "Missing <main> element",
        impact: "The main element identifies primary content for AI crawlers",
        priority: "important",
        howToFix: "Wrap your main content in a <main> element",
        passed: false,
      });
      score -= 10;
    } else {
      findings.push({
        category: "structure",
        issue: "Good semantic HTML structure",
        impact: "Clear structure helps AI understand your content",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const images = $('img');
    let imagesWithoutAlt = 0;
    images.each((_, img) => {
      if (!$(img).attr('alt')) imagesWithoutAlt++;
    });

    if (images.length > 0 && imagesWithoutAlt > 0) {
      findings.push({
        category: "structure",
        issue: `${imagesWithoutAlt} of ${images.length} images missing alt text`,
        impact: "Alt text helps AI understand image content",
        priority: imagesWithoutAlt > images.length / 2 ? "critical" : "important",
        howToFix: "Add descriptive alt attributes to all images",
        passed: false,
      });
      score -= Math.min(15, imagesWithoutAlt * 3);
    } else if (images.length > 0) {
      findings.push({
        category: "structure",
        issue: "All images have alt text",
        impact: "Good accessibility and AI comprehension",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    return { score: Math.max(0, Math.min(100, score)), findings };
  }

  private analyzePerformance($: cheerio.CheerioAPI, html: string): { score: number; findings: Vibe2AFinding[] } {
    const findings: Vibe2AFinding[] = [];
    let score = 100;

    const htmlSize = Buffer.byteLength(html, 'utf8');
    const htmlSizeKB = Math.round(htmlSize / 1024);

    if (htmlSizeKB > 500) {
      findings.push({
        category: "performance",
        issue: `Large HTML size (${htmlSizeKB}KB)`,
        impact: "Large HTML documents slow down parsing and AI crawling",
        priority: "critical",
        howToFix: "Reduce HTML size by removing unused code, minifying, and lazy-loading content",
        passed: false,
      });
      score -= 20;
    } else if (htmlSizeKB > 200) {
      findings.push({
        category: "performance",
        issue: `Moderate HTML size (${htmlSizeKB}KB)`,
        impact: "Could slow down initial rendering",
        priority: "important",
        howToFix: "Consider optimizing HTML structure and removing inline scripts/styles",
        passed: false,
      });
      score -= 10;
    } else {
      findings.push({
        category: "performance",
        issue: `Good HTML size (${htmlSizeKB}KB)`,
        impact: "Fast parsing for AI crawlers",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const inlineScripts = $('script:not([src])').length;
    const inlineStyles = $('style').length;
    const totalInline = inlineScripts + inlineStyles;

    if (totalInline > 10) {
      findings.push({
        category: "performance",
        issue: `Many inline scripts/styles (${totalInline})`,
        impact: "Inline code increases HTML size and reduces cacheability",
        priority: "important",
        howToFix: "Move inline scripts and styles to external files",
        passed: false,
      });
      score -= 10;
    } else {
      findings.push({
        category: "performance",
        issue: "Reasonable use of inline code",
        impact: "Good for performance",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    const renderBlockingScripts = $('head script[src]:not([async]):not([defer])').length;
    if (renderBlockingScripts > 0) {
      findings.push({
        category: "performance",
        issue: `${renderBlockingScripts} render-blocking scripts in <head>`,
        impact: "Blocks page rendering until scripts load",
        priority: "important",
        howToFix: "Add async or defer attributes to non-critical scripts",
        passed: false,
      });
      score -= 10;
    } else {
      findings.push({
        category: "performance",
        issue: "No render-blocking scripts detected",
        impact: "Good for initial page load",
        priority: "optional",
        howToFix: "",
        passed: true,
      });
    }

    return { score: Math.max(0, Math.min(100, score)), findings };
  }
}

export const vibe2aService = new Vibe2AService();
