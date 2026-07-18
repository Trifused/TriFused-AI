import * as cheerio from 'cheerio';
import { validateUrlForSSRF, pinnedFetchFull } from './utils/ssrfProtection';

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
    mcpCompliance: number;
    crawlability: number;
    webmcp?: number;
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
        
        const type = parsed['@type'] || (Array.isArray(parsed) ? parsed[0]?.['@type'] : null);
        if (type === 'Organization' || type === 'LocalBusiness') hasOrganization = true;
        if (type === 'WebSite') hasWebsite = true;
        if (type === 'WebPage' || type === 'Article') hasWebPage = true;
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
    
    if (mcpResponse.ok) {
      hasMcpEndpoint = true;
      try {
        const mcpData = await mcpResponse.json();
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
          mcpComplianceScore += 10;
        } else {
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
        mcpComplianceScore -= 10;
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

  let hasWebMcpEndpoint = false;
  try {
    if (!baseResolvedIp) throw new Error('baseUrl SSRF validation failed');
    const webMcpResponse = await pinnedFetchFull(`${baseUrl}/.well-known/webmcp`, baseResolvedIp, {
      method: 'GET',
      timeoutMs: 5000,
    });

    if (webMcpResponse.ok) {
      const webMcpText = await webMcpResponse.text();
      try {
        const webMcpData = JSON.parse(webMcpText);
        const hasTools = Array.isArray(webMcpData?.tools) && webMcpData.tools.length > 0;
        const hasName = typeof webMcpData?.name === 'string' && webMcpData.name.trim().length > 0;
        const hasDescription = typeof webMcpData?.description === 'string' && webMcpData.description.trim().length > 0;
        const isSchemaValid = hasTools && hasName && hasDescription;
        hasWebMcpEndpoint = true;
        if (isSchemaValid) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'webmcp',
            issue: `WebMCP endpoint registered with ${webMcpData.tools.length} tool(s)`,
            impact: 'Passes Lighthouse agentic-browsing webmcp-registered-tools audit — AI agents can discover your actions',
            priority: 'optional',
            howToFix: '',
            passed: true,
          });
          webmcpScore += 10;
          crawlabilityScore += 5;
        } else {
          const missingFields: string[] = [];
          if (!hasName) missingFields.push('"name"');
          if (!hasDescription) missingFields.push('"description"');
          if (!hasTools) missingFields.push('"tools" array with at least one entry');
          findings.push({
            category: 'ai-readiness',
            subcategory: 'webmcp',
            issue: `/.well-known/webmcp found but schema is incomplete (missing: ${missingFields.join(', ')})`,
            impact: 'Lighthouse webmcp-registered-tools audit may fail — the tools array, name, and description are required',
            priority: 'important',
            howToFix: 'Ensure your /.well-known/webmcp response includes name, description, and a tools array',
            codeExample: `// /.well-known/webmcp
{
  "name": "your-site",
  "description": "Your site description",
  "tools": [
    { "name": "search", "description": "Search your site content" }
  ]
}`,
            passed: false,
          });
          webmcpScore -= 20;
        }
      } catch {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'webmcp',
          issue: '/.well-known/webmcp endpoint returns invalid JSON',
          impact: 'AI agents cannot parse your WebMCP configuration',
          priority: 'important',
          howToFix: 'Return valid JSON from /.well-known/webmcp',
          passed: false,
        });
        webmcpScore -= 15;
      }
    } else {
      findings.push({
        category: 'ai-readiness',
        subcategory: 'webmcp',
        issue: 'No WebMCP endpoint found (/.well-known/webmcp)',
        impact: 'Lighthouse agentic-browsing webmcp-registered-tools audit will fail — WebMCP is distinct from /.well-known/mcp',
        priority: 'important',
        howToFix: 'Implement a /.well-known/webmcp endpoint exposing a "tools" array for browser-native AI agent discovery',
        codeExample: `// /.well-known/webmcp
{
  "tools": [
    { "name": "search", "description": "Search site content" },
    { "name": "contact", "description": "Submit a contact enquiry" }
  ]
}`,
        passed: false,
      });
      webmcpScore -= 30;
    }
  } catch {
    findings.push({
      category: 'ai-readiness',
      subcategory: 'webmcp',
      issue: 'No WebMCP endpoint found (/.well-known/webmcp)',
      impact: 'Lighthouse agentic-browsing webmcp-registered-tools audit will fail — WebMCP is distinct from /.well-known/mcp',
      priority: 'important',
      howToFix: 'Implement a /.well-known/webmcp endpoint exposing a "tools" array for browser-native AI agent discovery',
      codeExample: `// /.well-known/webmcp
{
  "tools": [
    { "name": "search", "description": "Search site content" },
    { "name": "contact", "description": "Submit a contact enquiry" }
  ]
}`,
      passed: false,
    });
    webmcpScore -= 30;
  }

  try {
    if (!baseResolvedIp) throw new Error('baseUrl SSRF validation failed');
    const llmsResponse = await pinnedFetchFull(`${baseUrl}/llms.txt`, baseResolvedIp, {
      method: 'GET',
      timeoutMs: 5000,
    });
    
    if (llmsResponse.ok) {
      hasLlmsTxt = true;
      const llmsContent = await llmsResponse.text();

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
    
    if (robotsResponse.ok) {
      const robotsContent = await robotsResponse.text();
      
      const aiCrawlers = ['GPTBot', 'ChatGPT-User', 'Claude-Web', 'Anthropic', 'PerplexityBot', 'Google-Extended'];
      const blockedCrawlers = aiCrawlers.filter(crawler => 
        robotsContent.toLowerCase().includes(`user-agent: ${crawler.toLowerCase()}`) &&
        robotsContent.toLowerCase().includes('disallow: /')
      );
      
      if (blockedCrawlers.length > 0) {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'crawlability',
          issue: `AI crawlers blocked in robots.txt: ${blockedCrawlers.join(', ')}`,
          impact: 'These AI systems cannot index your content',
          priority: 'important',
          howToFix: 'Review robots.txt and consider allowing AI crawlers if desired',
          passed: false,
        });
        crawlabilityScore -= 20;
      } else if (robotsContent.includes('Disallow: /') && !robotsContent.includes('Allow:')) {
        findings.push({
          category: 'ai-readiness',
          subcategory: 'crawlability',
          issue: 'robots.txt may be blocking all crawlers',
          impact: 'AI systems may not be able to access your content',
          priority: 'important',
          howToFix: 'Review your robots.txt rules to ensure desired pages are accessible',
          passed: false,
        });
        crawlabilityScore -= 15;
      } else {
        const explicitlyAllowed = aiCrawlers.filter(crawler =>
          robotsContent.toLowerCase().includes(`user-agent: ${crawler.toLowerCase()}`) &&
          robotsContent.toLowerCase().includes('allow: /')
        );
        
        if (explicitlyAllowed.length > 0) {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'crawlability',
            issue: `AI crawlers explicitly allowed: ${explicitlyAllowed.join(', ')}`,
            impact: 'Good! These AI systems can freely index your content',
            priority: 'optional',
            howToFix: '',
            passed: true,
          });
        } else {
          findings.push({
            category: 'ai-readiness',
            subcategory: 'crawlability',
            issue: 'robots.txt allows general crawling',
            impact: 'AI crawlers can access your content',
            priority: 'optional',
            howToFix: '',
            passed: true,
          });
        }
      }
      
      if (robotsContent.toLowerCase().includes('sitemap:')) {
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
  mcpComplianceScore = Math.max(0, Math.min(100, mcpComplianceScore));
  crawlabilityScore = Math.max(0, Math.min(100, crawlabilityScore));
  agentAccessibilityScore = Math.max(0, Math.min(100, agentAccessibilityScore));
  webmcpScore = Math.max(0, Math.min(110, webmcpScore));

  // Blend agent-accessibility (10%) into contentAccessibility; WebMCP (10%) into crawlability (dominant category)
  const blendedContentAccessibility = Math.round((contentAccessibilityScore * 0.90) + (agentAccessibilityScore * 0.10));
  const blendedCrawlability = Math.round((crawlabilityScore * 0.90) + (Math.min(100, webmcpScore) * 0.10));

  const overallScore = Math.round(
    (blendedContentAccessibility * 0.30) +
    (structuredDataScore * 0.25) +
    (mcpComplianceScore * 0.20) +
    (blendedCrawlability * 0.25)
  );

  return {
    score: Math.max(0, Math.min(100, overallScore)),
    breakdown: {
      contentAccessibility: blendedContentAccessibility,
      structuredData: structuredDataScore,
      mcpCompliance: mcpComplianceScore,
      crawlability: blendedCrawlability,
      webmcp: Math.min(100, webmcpScore),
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
