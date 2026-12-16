import * as cheerio from 'cheerio';
import { validateUrlForSSRF, pinnedFetchFull } from './utils/ssrfProtection';
import {
  AI_CRAWLERS,
  collectJsonLdTypes,
  hasSpecificGroup,
  isPathAllowed,
  looksLikeHtmlPage,
  parseRobotsTxt,
} from './utils/aiReadinessHelpers';

export interface AIReadinessFinding {
  category: 'ai-readiness';
  subcategory: 'content-accessibility' | 'structured-data' | 'mcp-compliance' | 'webmcp' | 'llms-txt' | 'crawlability' | 'agent-accessibility';
  issue: string;
  impact: string;
  priority: 'critical' | 'important' | 'optional';
  howToFix: string;
  codeExample?: string;
  passed: boolean;
}

export interface AIReadinessResult {
  score: number;
  breakdown: {
    contentAccessibility: number;
    structuredData: number;
    /** null when the site has no MCP endpoint: not scored, not counted in `score`. */
    mcpCompliance: number | null;
    crawlability: number;
    /** null when the site registers no WebMCP tools: not scored, not counted. */
    webmcp?: number | null;
    agentAccessibility?: number;
  };
  findings: AIReadinessFinding[];
  metadata: {
    isSSR: boolean;
    hasLlmsTxt: boolean;
    hasMcpEndpoint: boolean;
    hasWebMcpEndpoint: boolean;
    jsonLdCount: number;
    contentExtractionRate: number;
  };
}

export async function validateAIReadiness(
  url: string,
  rawHtml: string,
  renderedHtml: string | null,
  responseHeaders: Record<string, string>
): Promise<AIReadinessResult> {
  const findings: AIReadinessFinding[] = [];
  const $ = cheerio.load(rawHtml);
  const $rendered = renderedHtml ? cheerio.load(renderedHtml) : null;
  
  let contentAccessibilityScore = 100;
  let structuredDataScore = 100;
  let mcpComplianceScore = 100;
  let crawlabilityScore = 100;
  let agentAccessibilityScore = 100;
  let webmcpScore = 100;

  const parsedUrl = new URL(url);
  const baseUrl = `${parsedUrl.protocol}//${parsedUrl.host}`;

  // ========================================
  // 1. CONTENT ACCESSIBILITY (SSR vs CSR)
  // ========================================
  
  const rawBodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const rawBodyLength = rawBodyText.length;
  
  let renderedBodyLength = rawBodyLength;
  let isSSR = true;
  let contentExtractionRate = 100;
  
  if ($rendered) {
    const renderedBodyText = $rendered('body').text().replace(/\s+/g, ' ').trim();
    renderedBodyLength = renderedBodyText.length;
    
    if (renderedBodyLength > 0) {
      contentExtractionRate = Math.round((rawBodyLength / renderedBodyLength) * 100);
    }
    
    if (contentExtractionRate < 50) {
      isSSR = false;
      findings.push({
        category: 'ai-readiness',
        subcategory: 'content-accessibility',
        issue: `Only ${contentExtractionRate}% of content visible without JavaScript`,
        impact: 'AI crawlers and LLMs cannot access JavaScript-rendered content, limiting discoverability',
        priority: 'critical',
        howToFix: 'Implement Server-Side Rendering (SSR) or Static Site Generation (SSG) for critical content',
        codeExample: `// Next.js example with SSR
export async function getServerSideProps() {
  const data = await fetchData();
  return { props: { data } };
}`,
        passed: false,
      });
      contentAccessibilityScore -= 40;
    } else if (contentExtractionRate < 80) {
      isSSR = false;
      findings.push({
        category: 'ai-readiness',
        subcategory: 'content-accessibility',
        issue: `${contentExtractionRate}% of content accessible without JavaScript (needs improvement)`,
        impact: 'Some content may not be indexed by AI crawlers',
        priority: 'important',
        howToFix: 'Move critical content to server-rendered HTML or use progressive enhancement',
        passed: false,
      });
      contentAccessibilityScore -= 20;
    } else {
      isSSR = true;
      findings.push({
        category: 'ai-readiness',
        subcategory: 'content-accessibility',
        issue: 'Content is accessible without JavaScript (SSR/SSG detected)',
        impact: 'AI crawlers can fully access your content',
        priority: 'optional',
        howToFix: '',
        passed: true,
      });
    }
  } else {
    if (rawBodyLength < 500) {
      findings.push({
        category: 'ai-readiness',
        subcategory: 'content-accessibility',
        issue: 'Very little content in initial HTML (likely client-side rendered)',
        impact: 'AI crawlers may not be able to extract meaningful content',
        priority: 'critical',
        howToFix: 'Implement SSR or include critical content in initial HTML response',
        passed: false,
      });
      contentAccessibilityScore -= 35;
      isSSR = false;
    }
  }

  const noscriptContent = $('noscript').text().trim();
  if (!noscriptContent && rawBodyLength < 1000) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'content-accessibility',
      issue: 'No <noscript> fallback content',
      impact: 'Users and crawlers without JavaScript see nothing useful',
      priority: 'important',
      howToFix: 'Add <noscript> tag with meaningful fallback content',
      codeExample: `<noscript>
  <p>This site requires JavaScript. Please enable JavaScript or visit our sitemap.</p>
  <a href="/sitemap">View Sitemap</a>
</noscript>`,
      passed: false,
    });
    contentAccessibilityScore -= 10;
  }

  // ========================================
  // 1b. AGENT ACCESSIBILITY (Lighthouse Agentic Browsing)
  // ========================================

  const hasMainLandmark = $('main').length > 0 || $('[role="main"]').length > 0;
  const hasNavLandmark = $('nav').length > 0 || $('[role="navigation"]').length > 0;
  const hasHeaderLandmark = $('header').length > 0 || $('[role="banner"]').length > 0;
  const hasFooterLandmark = $('footer').length > 0 || $('[role="contentinfo"]').length > 0;
  const landmarkCount = [hasMainLandmark, hasNavLandmark, hasHeaderLandmark, hasFooterLandmark].filter(Boolean).length;

  const hasSkipNav = $('a[href="#main"], a[href="#content"], a[href="#skip"], a[href="#maincontent"], a[href="#main-content"]').length > 0;

  const allImages = $('img');
  let imagesWithoutAlt = 0;
  allImages.slice(0, 10).each((_, img) => {
    const alt = $(img).attr('alt');
    if (alt === undefined || alt === null) imagesWithoutAlt++;
  });
  const sampledImages = Math.min(allImages.length, 10);

  if (landmarkCount >= 3) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: 'ARIA landmark regions present (main, nav, header, footer)',
      impact: 'AI agents can navigate page structure semantically',
      priority: 'optional',
      howToFix: '',
      passed: true,
    });
  } else {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: `Only ${landmarkCount}/4 ARIA landmark regions detected`,
      impact: 'AI agents and screen readers cannot reliably navigate page sections',
      priority: 'important',
      howToFix: 'Add semantic HTML5 elements: <main>, <nav>, <header>, <footer> or equivalent role="..." attributes',
      codeExample: `<header role="banner">...</header>
<nav role="navigation">...</nav>
<main role="main">...</main>
<footer role="contentinfo">...</footer>`,
      passed: false,
    });
    agentAccessibilityScore -= 15;
  }

  if (hasSkipNav) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: 'Skip navigation link present',
      impact: 'Agents and assistive technologies can jump directly to main content',
      priority: 'optional',
      howToFix: '',
      passed: true,
    });
  } else {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: 'No skip navigation link found',
      impact: 'Agents must traverse all navigation links before reaching main content',
      priority: 'optional',
      howToFix: 'Add a skip link as the first focusable element: <a href="#main" class="sr-only focus:not-sr-only">Skip to main content</a>',
      passed: false,
    });
    agentAccessibilityScore -= 5;
  }

  if (sampledImages === 0) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: 'No images found on page',
      impact: 'No image accessibility issues to report',
      priority: 'optional',
      howToFix: '',
      passed: true,
    });
  } else if (imagesWithoutAlt === 0) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: 'All sampled images have alt attributes',
      impact: 'AI agents can understand image content via text descriptions',
      priority: 'optional',
      howToFix: '',
      passed: true,
    });
  } else {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'agent-accessibility',
      issue: `${imagesWithoutAlt} of ${sampledImages} sampled images missing alt attributes`,
      impact: 'AI agents and crawlers cannot interpret image content',
      priority: 'important',
      howToFix: 'Add descriptive alt attributes to all meaningful images: <img src="..." alt="Description of image">',
      passed: false,
    });
    agentAccessibilityScore -= Math.min(20, imagesWithoutAlt * 5);
  }

  // ========================================
  // 2. STRUCTURED DATA (JSON-LD, OpenGraph)
  // ========================================
  
  const jsonLdScripts = $('script[type="application/ld+json"]');
  const jsonLdCount = jsonLdScripts.length;
  
  if (jsonLdCount === 0) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'structured-data',
      issue: 'No JSON-LD structured data found',
      impact: 'AI systems cannot understand your content structure, reducing discoverability',
      priority: 'critical',
      howToFix: 'Add JSON-LD structured data using schema.org vocabulary',
      codeExample: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Your Company",
  "url": "${url}",
  "description": "Your company description"
}
</script>`,
      passed: false,
    });
    structuredDataScore -= 30;
  } else {
    let validJsonLd = 0;
    let hasOrganization = false;
    let hasWebsite = false;
    let hasWebPage = false;
    
    jsonLdScripts.each((_, el) => {
      try {
        const content = $(el).html() || '';
        const parsed = JSON.parse(content);
        validJsonLd++;
        
        const types = collectJsonLdTypes(parsed);
        if (['Organization', 'LocalBusiness', 'Corporation', 'NGO', 'EducationalOrganization', 'GovernmentOrganization'].some((t) => types.has(t))) hasOrganization = true;
        if (types.has('WebSite')) hasWebsite = true;
        if (['WebPage', 'Article', 'BlogPosting', 'NewsArticle'].some((t) => types.has(t))) hasWebPage = true;
      } catch {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'structured-data',
          issue: 'Invalid JSON-LD syntax detected',
          impact: 'Malformed structured data is ignored by AI systems',
          priority: 'critical',
          howToFix: 'Validate your JSON-LD at https://validator.schema.org/',
          passed: false,
        });
        structuredDataScore -= 15;
      }
    });
    
    if (validJsonLd > 0) {
      findings.push({
        category: 'ai-readiness',
        subcategory: 'structured-data',
        issue: `${validJsonLd} valid JSON-LD schema(s) found`,
        impact: 'Structured data helps AI understand your content',
        priority: 'optional',
        howToFix: '',
        passed: true,
      });
      
      if (!hasOrganization && !hasWebsite) {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'structured-data',
          issue: 'Missing Organization or WebSite schema',
          impact: 'AI systems may not properly identify your brand/organization',
          priority: 'important',
          howToFix: 'Add Organization schema with name, logo, and contact info',
          passed: false,
        });
        structuredDataScore -= 10;
      }
    }
  }

  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDescription = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');
  const ogType = $('meta[property="og:type"]').attr('content');
  
  const ogTagsPresent = [ogTitle, ogDescription, ogImage, ogType].filter(Boolean).length;
  
  if (ogTagsPresent === 0) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'structured-data',
      issue: 'No Open Graph meta tags found',
      impact: 'Content previews in AI chat interfaces and social media will be poor',
      priority: 'important',
      howToFix: 'Add Open Graph meta tags for title, description, image, and type',
      codeExample: `<meta property="og:title" content="Your Page Title">
<meta property="og:description" content="Your page description">
<meta property="og:image" content="https://example.com/image.jpg">
<meta property="og:type" content="website">`,
      passed: false,
    });
    structuredDataScore -= 20;
  } else if (ogTagsPresent < 4) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'structured-data',
      issue: `Only ${ogTagsPresent}/4 required Open Graph tags present`,
      impact: 'Incomplete metadata may result in poor content previews',
      priority: 'important',
      howToFix: `Add missing OG tags: ${!ogTitle ? 'og:title, ' : ''}${!ogDescription ? 'og:description, ' : ''}${!ogImage ? 'og:image, ' : ''}${!ogType ? 'og:type' : ''}`,
      passed: false,
    });
    structuredDataScore -= 10;
  } else {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'structured-data',
      issue: 'Complete Open Graph metadata present',
      impact: 'Content will display well in AI interfaces and social shares',
      priority: 'optional',
      howToFix: '',
      passed: true,
    });
  }

  const twitterCard = $('meta[name="twitter:card"]').attr('content');
  if (!twitterCard) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'structured-data',
      issue: 'Missing Twitter Card meta tags',
      impact: 'Content previews on Twitter/X will be limited',
      priority: 'optional',
      howToFix: 'Add twitter:card meta tag (summary_large_image recommended)',
      passed: false,
    });
    structuredDataScore -= 5;
  }

  // ========================================
  // 3. MCP COMPLIANCE & CRAWLABILITY
  // ========================================
  
  let hasMcpEndpoint = false;
  let hasLlmsTxt = false;

  // Validate the base URL for SSRF and pin the TCP connection to the
  // pre-resolved IP for all secondary fetches. This eliminates the DNS-rebinding
  // window that exists when validation and fetch use independent DNS lookups.
  const baseValidation = await validateUrlForSSRF(baseUrl);
  const baseResolvedIp = baseValidation.valid ? baseValidation.resolvedIp : undefined;

  try {
    if (!baseResolvedIp) throw new Error('baseUrl SSRF validation failed');
    const mcpResponse = await pinnedFetchFull(`${baseUrl}/.well-known/mcp`, baseResolvedIp, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      timeoutMs: 5000,
    });
    
    const mcpBody = mcpResponse.ok ? await mcpResponse.text() : '';
    // An HTML page here is the site's catch-all fallback, not an MCP endpoint.
    if (mcpResponse.ok && !looksLikeHtmlPage(mcpResponse.headers['content-type'], mcpBody)) {
      hasMcpEndpoint = true;
      try {
        const mcpData = JSON.parse(mcpBody);
        if (mcpData.name && mcpData.tools) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'mcp-compliance',
            issue: 'MCP server endpoint detected and valid',
            impact: 'AI agents can discover and use your MCP tools',
            priority: 'optional',
            howToFix: '',
            passed: true,
          });
          mcpComplianceScore = 100;
        } else {
          mcpComplianceScore = 60;
          findings.push({
            category: 'ai-readiness',
            subcategory: 'mcp-compliance',
            issue: 'MCP endpoint found but response is incomplete',
            impact: 'AI agents may not properly discover your tools',
            priority: 'important',
            howToFix: 'Ensure MCP endpoint returns name, version, and tools array',
            passed: false,
          });
        }
      } catch {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'mcp-compliance',
          issue: 'MCP endpoint returns invalid JSON',
          impact: 'AI agents cannot parse your MCP configuration',
          priority: 'important',
          howToFix: 'Return valid JSON from /.well-known/mcp endpoint',
          passed: false,
        });
        mcpComplianceScore = 40;
      }
    }
  } catch {
    // No MCP endpoint - not an error, just not implemented
  }
  
  if (!hasMcpEndpoint) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'mcp-compliance',
      issue: 'No MCP server endpoint detected',
      impact: 'AI agents cannot interact with your site via Model Context Protocol',
      priority: 'optional',
      howToFix: 'Consider implementing an MCP server for AI agent integration',
      codeExample: `// MCP discovery endpoint at /.well-known/mcp
{
  "name": "your-service",
  "version": "1.0.0",
  "tools": [{ "name": "your_tool", "description": "..." }]
}`,
      passed: false,
    });
  }

  // ========================================
  // 3b. WEBMCP ENDPOINT (Lighthouse Agentic Browsing)
  // ========================================

  // WebMCP is a proposed browser JavaScript API (document/navigator.modelContext
  // .registerTool), not a file at a fixed URL, and Lighthouse reports it as
  // informational / not applicable when absent. So it is a bonus, never a penalty.
  let hasWebMcpEndpoint = false;
  const pageScripts = [rawHtml, renderedHtml || ''].join('\n');
  const registersWebMcpTools = /\bmodelContext\b[\s\S]{0,300}?\bregisterTool\s*\(/.test(pageScripts);
  let webMcpManifestTools = 0;
  if (!registersWebMcpTools) {
    try {
      if (!baseResolvedIp) throw new Error('baseUrl SSRF validation failed');
      const webMcpResponse = await pinnedFetchFull(`${baseUrl}/.well-known/webmcp`, baseResolvedIp, {
        method: 'GET',
        timeoutMs: 5000,
      });
      const body = webMcpResponse.ok ? await webMcpResponse.text() : '';
      if (webMcpResponse.ok && !looksLikeHtmlPage(webMcpResponse.headers['content-type'], body)) {
        const data = JSON.parse(body);
        if (Array.isArray(data?.tools)) webMcpManifestTools = data.tools.length;
      }
    } catch {
      // No manifest, or not JSON: treated as "no WebMCP", which is not penalised.
    }
  }

  if (registersWebMcpTools || webMcpManifestTools > 0) {
    hasWebMcpEndpoint = true;
    findings.push({
      category: 'ai-readiness',
      subcategory: 'webmcp',
      issue: registersWebMcpTools
        ? 'WebMCP tools registered in page script (modelContext.registerTool)'
        : `WebMCP tool manifest found with ${webMcpManifestTools} tool(s)`,
      impact: 'Browser-based AI agents can discover and call your site actions directly',
      priority: 'optional',
      howToFix: '',
      passed: true,
    });
    webmcpScore += 10;
    crawlabilityScore += 5;
  } else {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'webmcp',
      issue: 'No WebMCP tools registered (optional, emerging standard)',
      impact: 'Browser-based AI agents cannot call your site actions directly. WebMCP is still a draft, so this does not lower your score.',
      priority: 'optional',
      howToFix: 'If your site has actions agents should perform (search, booking, checkout), register them with the WebMCP API in page script',
      codeExample: `<script>
  const mc = document.modelContext ?? navigator.modelContext;
  mc?.registerTool({
    name: "search",
    description: "Search site content",
    inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
    async execute({ query }) {
      const res = await fetch("/api/search?q=" + encodeURIComponent(query));
      return { content: [{ type: "text", text: await res.text() }] };
    },
  });
</script>`,
      passed: false,
    });
  }

  try {
    if (!baseResolvedIp) throw new Error('baseUrl SSRF validation failed');
    const llmsResponse = await pinnedFetchFull(`${baseUrl}/llms.txt`, baseResolvedIp, {
      method: 'GET',
      timeoutMs: 5000,
    });
    
    const llmsContent = llmsResponse.ok ? await llmsResponse.text() : '';
    // An HTML page here is the site's catch-all fallback, not an llms.txt file.
    if (llmsResponse.ok && llmsContent.trim() && !looksLikeHtmlPage(llmsResponse.headers['content-type'], llmsContent)) {
      hasLlmsTxt = true;

      // Lighthouse agentic-browsing llms-txt checks: H1 header AND links required
      const hasH1 = /^# /m.test(llmsContent);
      const hasLinks = /https?:\/\//.test(llmsContent) || /\[.+?\]\(https?:\/\/.+?\)/.test(llmsContent);
      const hasMinLength = llmsContent.trim().length >= 100;

      if (hasH1 && hasLinks) {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'llms-txt',
          issue: 'llms.txt file present with H1 heading and links',
          impact: 'LLMs can understand your site structure and services (passes Lighthouse agentic-browsing check)',
          priority: 'optional',
          howToFix: '',
          passed: true,
        });
        crawlabilityScore += 10;
        // Soft/optional: length is a nice-to-have, not a Lighthouse blocker
        if (!hasMinLength) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'llms-txt',
            issue: 'llms.txt is quite short (< 100 characters) — consider expanding it',
            impact: 'More content helps LLMs understand your site comprehensively',
            priority: 'optional',
            howToFix: 'Add more detail about your services, team, and key pages',
            passed: false,
          });
        }
      } else {
        if (!hasH1) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'llms-txt',
            issue: 'llms.txt exists but is missing an H1 heading (# Title)',
            impact: 'Lighthouse agentic-browsing audit will flag this as failing — LLMs expect a top-level heading identifying the site',
            priority: 'important',
            howToFix: 'Add a top-level heading as the first line: # Your Site Name',
            codeExample: `# Your Company Name\n\n> Brief description\n\nhttps://yoursite.com/services\nhttps://yoursite.com/about`,
            passed: false,
          });
          crawlabilityScore -= 5;
        }
        if (!hasLinks) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'llms-txt',
            issue: 'llms.txt exists but contains no links',
            impact: 'Lighthouse agentic-browsing audit will flag this — llms.txt should list relevant page URLs',
            priority: 'important',
            howToFix: 'Add plain URLs or Markdown links to key pages in your llms.txt',
            codeExample: `# Your Company Name\n\nhttps://yoursite.com/services\nhttps://yoursite.com/about\nhttps://yoursite.com/contact`,
            passed: false,
          });
          crawlabilityScore -= 5;
        }
        if (!hasMinLength) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'llms-txt',
            issue: 'llms.txt file is too short (< 100 characters)',
            impact: 'Limited information for AI crawlers',
            priority: 'optional',
            howToFix: 'Add comprehensive content to llms.txt describing your services and linking to key pages',
            passed: false,
          });
        }
      }
    }
  } catch {
    // No llms.txt - check below
  }
  
  if (!hasLlmsTxt) {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'llms-txt',
      issue: 'No llms.txt file found',
      impact: 'LLMs have no dedicated documentation about your site',
      priority: 'important',
      howToFix: 'Create /llms.txt with a summary of your site for AI crawlers',
      codeExample: `# Your Company Name

> Brief description of your company

## Services
- Service 1: Description
- Service 2: Description

https://yoursite.com/services
https://yoursite.com/about
https://yoursite.com/contact`,
      passed: false,
    });
    crawlabilityScore -= 15;
  }

  try {
    if (!baseResolvedIp) throw new Error('baseUrl SSRF validation failed');
    const robotsResponse = await pinnedFetchFull(`${baseUrl}/robots.txt`, baseResolvedIp, {
      method: 'GET',
      timeoutMs: 5000,
    });
    
    const robotsContent = robotsResponse.ok ? await robotsResponse.text() : '';
    if (robotsResponse.ok && !looksLikeHtmlPage(robotsResponse.headers['content-type'], robotsContent)) {
      const robots = parseRobotsTxt(robotsContent);
      const blocked = AI_CRAWLERS.filter((c) => !isPathAllowed(robots, c.token, '/'));

      if (blocked.length > 0) {
        const everyoneBlocked = !isPathAllowed(robots, '*', '/') && blocked.length === AI_CRAWLERS.length;
        findings.push({
          category: 'ai-readiness',
          subcategory: 'crawlability',
          issue: everyoneBlocked
            ? 'robots.txt blocks all crawlers from the whole site, including AI crawlers'
            : `AI crawlers blocked in robots.txt: ${blocked.map((c) => c.token).join(', ')}`,
          impact: `Blocked from your homepage: ${blocked.map((c) => `${c.token} (${c.operator} ${c.purpose === 'training' ? 'model training' : c.purpose === 'search' ? 'AI search' : 'user-requested browsing'})`).join(', ')}`,
          priority: 'important',
          howToFix: 'If you want to appear in AI answers, allow the search and user crawlers (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot). Blocking only training crawlers (GPTBot, ClaudeBot, Google-Extended) keeps you out of model training while staying citable.',
          codeExample: `User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
Allow: /`,
          passed: false,
        });
        crawlabilityScore -= 20;
      } else {
        const explicitlyAllowed = AI_CRAWLERS.filter((c) => hasSpecificGroup(robots, c.token));
        findings.push({
          category: 'ai-readiness',
          subcategory: 'crawlability',
          issue: explicitlyAllowed.length > 0
            ? `AI crawlers explicitly allowed: ${explicitlyAllowed.map((c) => c.token).join(', ')}`
            : 'robots.txt allows AI crawlers',
          impact: 'AI crawlers can access your content',
          priority: 'optional',
          howToFix: '',
          passed: true,
        });
      }

      if (robots.sitemaps.length > 0) {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'crawlability',
          issue: 'Sitemap reference in robots.txt',
          impact: 'Crawlers can discover all your pages efficiently',
          priority: 'optional',
          howToFix: '',
          passed: true,
        });
      } else {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'crawlability',
          issue: 'No sitemap reference in robots.txt',
          impact: 'Crawlers may not discover all pages',
          priority: 'optional',
          howToFix: 'Add Sitemap: https://yoursite.com/sitemap.xml to robots.txt',
          passed: false,
        });
        crawlabilityScore -= 5;
      }
    } else {
      findings.push({
        category: 'ai-readiness',
        subcategory: 'crawlability',
        issue: 'No robots.txt file found',
        impact: 'Crawlers have no guidance on how to access your site',
        priority: 'important',
        howToFix: 'Create a robots.txt file in your site root',
        passed: false,
      });
      crawlabilityScore -= 10;
    }
  } catch {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'crawlability',
      issue: 'Could not fetch robots.txt',
      impact: 'Unable to verify crawler accessibility',
      priority: 'optional',
      howToFix: 'Ensure robots.txt is accessible',
      passed: false,
    });
  }

  contentAccessibilityScore = Math.max(0, Math.min(100, contentAccessibilityScore));
  structuredDataScore = Math.max(0, Math.min(100, structuredDataScore));
  crawlabilityScore = Math.max(0, Math.min(100, crawlabilityScore));
  agentAccessibilityScore = Math.max(0, Math.min(100, agentAccessibilityScore));

  // MCP and WebMCP are optional. A site without them is "not detected" (null)
  // and those parts are left out of the score instead of counting as 100.
  // When present they are scored and can lift the result.
  const mcpScore: number | null = hasMcpEndpoint ? Math.max(0, Math.min(100, mcpComplianceScore)) : null;
  const webmcpFinal: number | null = hasWebMcpEndpoint ? Math.max(0, Math.min(100, webmcpScore)) : null;

  // Blend agent-accessibility (10%) into contentAccessibility; WebMCP (10%), when present, into crawlability.
  const blendedContentAccessibility = Math.round((contentAccessibilityScore * 0.90) + (agentAccessibilityScore * 0.10));
  const blendedCrawlability = webmcpFinal === null
    ? crawlabilityScore
    : Math.round((crawlabilityScore * 0.90) + (webmcpFinal * 0.10));

  const parts: Array<[number | null, number]> = [
    [blendedContentAccessibility, 0.30],
    [structuredDataScore, 0.25],
    [mcpScore, 0.20],
    [blendedCrawlability, 0.25],
  ];
  const scored = parts.filter((p): p is [number, number] => p[0] !== null);
  const totalWeight = scored.reduce((sum, [, w]) => sum + w, 0);
  const overallScore = Math.round(scored.reduce((sum, [v, w]) => sum + v * w, 0) / totalWeight);

  return {
    score: Math.max(0, Math.min(100, overallScore)),
    breakdown: {
      contentAccessibility: blendedContentAccessibility,
      structuredData: structuredDataScore,
      mcpCompliance: mcpScore,
      crawlability: blendedCrawlability,
      webmcp: webmcpFinal,
      agentAccessibility: agentAccessibilityScore,
    },
    findings,
    metadata: {
      isSSR,
      hasLlmsTxt,
      hasMcpEndpoint,
      hasWebMcpEndpoint,
      jsonLdCount,
      contentExtractionRate,
    },
  };
}
