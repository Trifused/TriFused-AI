const VIBE2A_HOSTS = new Set(["vibe2a.com", "www.vibe2a.com"]);

const VIBE2A_META = {
  title:
    "Vibe2A | Free Website Grader by TriFused — SEO & AI",
  description:
    "Vibe2A by TriFused is a free website grader for SEO, security, speed, accessibility, and AI readiness. Get a report card and actionable fixes in 30 seconds.",
  canonical: "https://vibe2a.com/",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_GRADER_META = {
  title:
    "Vibe2A Website Grader by TriFused | Free Site Audit",
  description:
    "Run a free Vibe2A website audit by TriFused. Check SEO, HTTPS security, Core Web Vitals, accessibility, email auth, mobile UX, and AI crawler readiness.",
  canonical: "https://vibe2a.com/grader",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_CAMPAIGN_META = {
  title:
    "Vibe2A 1-Year Site Scan & Scheduled Reporting Plan",
  description:
    "Vibe2A 1-Year Reporting is a 12-month website monitoring plan with scheduled monthly reports tracking SEO, security, performance, and AI readiness over time.",
  canonical: "https://vibe2a.com/1year",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_ABOUT_META = {
  title: "About Vibe2A & TriFused | Website Grader Team",
  description:
    "Vibe2A is built and operated by TriFused, an AI-native technology services company focused on cybersecurity, cloud infrastructure, SEO, and AI readiness.",
  canonical: "https://vibe2a.com/about",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_AUTHOR_META = {
  title: "Lawrence Billinghurst — Author | Vibe2A by TriFused",
  description:
    "Lawrence Billinghurst is the founder and principal engineer at TriFused and the author of the Vibe2A website grader, CLI, MCP server, and documentation.",
  canonical: "https://vibe2a.com/author/lawrence-billinghurst",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_CONTACT_META = {
  title: "Contact Vibe2A & TriFused Support | Vibe2A",
  description:
    "Contact the TriFused team behind Vibe2A for technical support, API keys, scheduled reporting, or security and SEO engineering inquiries by email.",
  canonical: "https://vibe2a.com/contact",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_PRIVACY_META = {
  title: "Privacy Policy | Vibe2A by TriFused",
  description:
    "Read the Vibe2A Privacy Policy explaining how TriFused handles scanned URLs, report links, API keys, and account data with minimal data retention.",
  canonical: "https://vibe2a.com/privacy",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_TERMS_META = {
  title: "Terms of Service | Vibe2A by TriFused",
  description:
    "Read the Vibe2A Terms of Service governing use of the free website grader, public HTTP API, CLI, MCP server, and scheduled reporting plans.",
  canonical: "https://vibe2a.com/terms",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

const VIBE2A_DIMENSIONS = [
  {
    title: "SEO Analysis",
    summary: "Meta tags, heading structure, canonical URLs, structured data, sitemap, and indexability.",
  },
  {
    title: "Security Check",
    summary: "HTTPS/TLS configuration, browser security headers (CSP, HSTS, X-Frame-Options), and exposure risks.",
  },
  {
    title: "Performance",
    summary: "Core Web Vitals, page load speed, Lighthouse metrics, and resource efficiency.",
  },
  {
    title: "Keywords",
    summary: "Content clarity, topic signals, semantic relevance, and on-page keyword coverage.",
  },
  {
    title: "Accessibility",
    summary: "WCAG compliance indicators, alt text, ARIA labels, contrast, and keyboard navigation.",
  },
  {
    title: "Email Security",
    summary: "Domain authentication checks for SPF, DKIM, and DMARC anti-spoofing records.",
  },
  {
    title: "Mobile Readiness",
    summary: "Responsive viewport configuration, readable typography, and mobile-first layout checks.",
  },
  {
    title: "AI Readiness",
    summary: "LLM and AI-crawler discoverability for ChatGPT, Claude, and Perplexity, including plain HTML, structured data, llms.txt, and MCP signals.",
  },
];

export const VIBE2A_LLMS_TXT = `# Vibe2A by TriFused

> Vibe2A is a free website grader and AI readiness report card built by TriFused (https://trifused.com). It analyzes any public website in about 30 seconds across 8 dimensions — SEO, Security, Performance, Keywords, Accessibility, Email Security, Mobile Readiness, and AI Readiness — and returns a letter grade with prioritized, step-by-step fixes.

## Core Pages

- [Vibe2A Home](https://vibe2a.com/): Overview of the Vibe2A website report card and instant scan entry point.
- [Free Website Grader](https://vibe2a.com/grader): Run a free website grade immediately with no signup required.
- [Direct Scan URL Pattern](https://vibe2a.com/grader?rescan=https://example.com): Pass any public HTTP/HTTPS URL in the \`rescan\` query parameter to launch a scan automatically.
- [1-Year Scheduled Reporting](https://vibe2a.com/1year): Ongoing site scans with scheduled monthly reports and score trend tracking.
- [Scoring Methodology](https://trifused.com/docs/scoring): Documentation of how Vibe2A and TriFused calculate website health and AI readiness scores.

## CLI & Claude Code MCP Setup

- **Grade from the terminal**: \`npx vibe2a grade example.com\` (supports \`--json\`, \`--fail-under <score>\`, \`--refresh\`, and \`--api-key\`)
- **One-line Claude Code MCP install**: \`claude mcp add vibe2a -- npx -y vibe2a mcp\`
- **Remote HTTP MCP Endpoint**: https://vibe2a.com/api/mcp (exposes \`grade_site\` and \`get_issue_fix\`)
- **Public Grading API**: \`GET\` or \`POST https://vibe2a.com/api/v1/grade\` (free anonymous tier: 5 scans / 10 min; free API key: 30 scans / 10 min)

## Documentation (Plain HTML & Markdown)

- [Quick Start](https://vibe2a.com/docs) ([Markdown](https://vibe2a.com/docs.md))
- [Claude Code & MCP Setup](https://vibe2a.com/docs/claude-code) ([Markdown](https://vibe2a.com/docs/claude-code.md))
- [CLI Command Reference](https://vibe2a.com/docs/cli) ([Markdown](https://vibe2a.com/docs/cli.md))
- [Public API Reference](https://vibe2a.com/docs/api) ([Markdown](https://vibe2a.com/docs/api.md))
- [Report Guide](https://vibe2a.com/docs/report-guide) ([Markdown](https://vibe2a.com/docs/report-guide.md))
- [GitHub Action Guide](https://vibe2a.com/docs/github-action) ([Markdown](https://vibe2a.com/docs/github-action.md))
- [Platform Guides (Replit, Vercel, Netlify, Cloudflare)](https://vibe2a.com/docs/platforms) ([Markdown](https://vibe2a.com/docs/platforms.md))
- [Troubleshooting](https://vibe2a.com/docs/troubleshooting) ([Markdown](https://vibe2a.com/docs/troubleshooting.md))

## What Vibe2A Checks

1. **SEO Analysis**: Titles, meta descriptions, headings, canonical links, Open Graph tags, sitemap.xml, and robots.txt.
2. **Security Check**: HTTPS/TLS, HSTS, Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, and /.well-known/security.txt.
3. **Performance**: Core Web Vitals, load times, and asset optimization.
4. **Keywords**: On-page content quality and semantic relevance signals.
5. **Accessibility**: WCAG basics, alt attributes, ARIA landmarks, and contrast.
6. **Email Security**: MX, SPF, DKIM, and DMARC domain records.
7. **Mobile Readiness**: Viewport configuration and responsive usability.
8. **AI Readiness**: Plain-HTML content availability without JavaScript, AI crawler access in robots.txt, structured JSON-LD data, llms.txt presence, and MCP compliance.

## Relationship to TriFused

Vibe2A is created and operated by **TriFused** (https://trifused.com), an AI-native technology services company specializing in cybersecurity, autonomous cloud infrastructure, technical SEO, and AI growth engineering.

- **TriFused Website**: https://trifused.com
- **TriFused llms.txt**: https://trifused.com/llms.txt
- **MCP Server for AI Agents**: https://trifused.com/api/mcp (documentation at https://trifused.com/mcp)
- **Contact & Services**: https://trifused.com/#contact
`;

export const VIBE2A_ROBOTS_TXT = `# robots.txt for Vibe2A (https://vibe2a.com)
# Free Website Grader & AI Readiness Report Card by TriFused (https://trifused.com)

User-agent: *
Allow: /
Disallow: /portal/
Allow: /api/mcp
Disallow: /api/

# AI crawlers explicitly welcome. A crawler named in its own group ignores the
# "*" group, so the private-path rules are repeated here.
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
Allow: /
Disallow: /portal/
Allow: /api/mcp
Disallow: /api/

# Sitemap and AI discovery
Sitemap: https://vibe2a.com/sitemap.xml
# llms.txt: https://vibe2a.com/llms.txt
`;

export const VIBE2A_SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://vibe2a.com/</loc>
    <lastmod>2026-12-13</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/grader</loc>
    <lastmod>2026-12-13</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/1year</loc>
    <lastmod>2026-12-13</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/claude-code</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/cli</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/api</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/report-guide</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/github-action</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/platforms</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/docs/troubleshooting</loc>
    <lastmod>2026-12-14</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/about</loc>
    <lastmod>2026-12-16</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/author/lawrence-billinghurst</loc>
    <lastmod>2026-12-16</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/contact</loc>
    <lastmod>2026-12-16</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/privacy</loc>
    <lastmod>2026-12-13</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>https://vibe2a.com/terms</loc>
    <lastmod>2026-12-13</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.4</priority>
  </url>
</urlset>
`;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function setMeta(html, attribute, name, content) {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(
    `<meta\\s+${attribute}=["']${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i",
  );
  const tag = `<meta ${attribute}="${name}" content="${escaped}" />`;
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

function setLink(html, rel, href, type) {
  const pattern = new RegExp(`<link\\s+rel=["']${rel}["'][^>]*>`, "i");
  const typeAttribute = type ? ` type="${type}"` : "";
  const tag = `<link rel="${rel}"${typeAttribute} href="${escapeHtml(href)}" />`;
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace("</head>", `  ${tag}\n  </head>`);
}

function buildVibe2AStaticPageHtml({ headline, lead, bodyHtml }) {
  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:880px;margin:0 auto;padding:32px 20px;line-height:1.6;color:#e2e8f0;background:#020617;">
      <header style="display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.1);">
        <div>
          <a href="/" style="color:#ffffff;font-weight:700;text-decoration:none;">Vibe2A</a> <span style="color:#94a3b8;">by <a href="https://trifused.com" style="color:#22d3ee;">TriFused</a></span>
        </div>
        <nav aria-label="Primary">
          <a href="/grader" style="color:#4ade80;margin-right:16px;">Website Grader</a>
          <a href="/docs" style="color:#cbd5e1;margin-right:16px;">CLI &amp; MCP Docs</a>
          <a href="/1year" style="color:#cbd5e1;margin-right:16px;">1-Year Reporting</a>
          <a href="/about" style="color:#cbd5e1;margin-right:16px;">About</a>
          <a href="/contact" style="color:#cbd5e1;">Contact</a>
        </nav>
      </header>
      <main id="main-content" style="padding:32px 0;">
        <h1>${escapeHtml(headline)}</h1>
        <p>${escapeHtml(lead)}</p>
        ${bodyHtml}
      </main>
      <footer style="padding-top:20px;border-top:1px solid rgba(255,255,255,0.1);font-size:0.875rem;color:#94a3b8;">
        <p>Built by <a href="https://trifused.com" style="color:#22d3ee;">TriFused</a> · <a href="/grader" style="color:#cbd5e1;">Free Grader</a> · <a href="/docs" style="color:#cbd5e1;">Docs</a> · <a href="/about" style="color:#cbd5e1;">About</a> · <a href="/contact" style="color:#cbd5e1;">Contact</a> · <a href="/llms.txt" style="color:#cbd5e1;">llms.txt</a> · <a href="/privacy" style="color:#cbd5e1;">Privacy</a> · <a href="/terms" style="color:#cbd5e1;">Terms</a></p>
      </footer>
    </div>`;
}

function buildVibe2APlainHtml({ isGrader, isCampaign = false, pathname = "/" }) {
  if (pathname === "/author/lawrence-billinghurst") {
    return buildVibe2AStaticPageHtml({
      headline: "Lawrence Billinghurst",
      lead: "Lawrence Billinghurst is the founder and principal engineer at TriFused, where he designs and maintains Vibe2A, the TriFused MCP server, and AI-native web security and SEO tooling.",
      bodyHtml: `<section><h2>Experience &amp; Engineering Focus</h2><p>Lawrence leads engineering and research at <a href="https://trifused.com" style="color:#22d3ee;">TriFused</a> across cybersecurity hardening, autonomous cloud infrastructure, technical SEO, and AI crawler discoverability. He created the Vibe2A scoring engine, the zero-dependency npm CLI, the Claude Code MCP tools, and the technical documentation on vibe2a.com.</p><p>Profiles: <a href="https://github.com/Trifused" style="color:#22d3ee;">GitHub</a> · <a href="https://www.linkedin.com/company/trifused" style="color:#22d3ee;">LinkedIn</a> · <a href="https://www.youtube.com/@TriFused" style="color:#22d3ee;">YouTube</a> · <a href="https://www.npmjs.com/package/vibe2a" style="color:#22d3ee;">npm</a></p></section>
        <section><h2>Guides Written by Lawrence Billinghurst</h2><ul><li><a href="/docs" style="color:#22d3ee;">Vibe2A Quick Start</a></li><li><a href="/docs/claude-code" style="color:#22d3ee;">Claude Code &amp; MCP Setup</a></li><li><a href="/docs/cli" style="color:#22d3ee;">CLI Command Reference</a></li><li><a href="/docs/api" style="color:#22d3ee;">Public Grading API Reference</a></li><li><a href="/docs/report-guide" style="color:#22d3ee;">Report &amp; Category Guide</a></li><li><a href="/docs/github-action" style="color:#22d3ee;">GitHub Action Guide</a></li><li><a href="/docs/platforms" style="color:#22d3ee;">Replit, Vercel &amp; Netlify Guides</a></li><li><a href="/docs/troubleshooting" style="color:#22d3ee;">Troubleshooting Vibe2A</a></li></ul></section>`,
    });
  }
  if (pathname === "/about") {
    return buildVibe2AStaticPageHtml({
      headline: "About Vibe2A & TriFused",
      lead: "Vibe2A is a free website grader and AI readiness platform built and operated by TriFused, an AI-native technology services company founded to help teams automate, protect, and grow their web presence.",
      bodyHtml: `<section><h2>Who builds Vibe2A?</h2><p>TriFused engineers build and maintain Vibe2A alongside cybersecurity, autonomous cloud infrastructure, and technical SEO services at <a href="https://trifused.com" style="color:#22d3ee;">trifused.com</a>. We launched the platform in 2025 so developers, founders, and AI coding agents can audit live websites in seconds.</p></section>
        <section><h2>How can you reach the team?</h2><p>Email <a href="mailto:hello@trifused.com" style="color:#22d3ee;">hello@trifused.com</a> for general questions or <a href="mailto:support@trifused.com" style="color:#22d3ee;">support@trifused.com</a> for technical support, or visit our <a href="/contact" style="color:#22d3ee;">Contact page</a>.</p></section>
        <section><h2>Where can you verify our profiles?</h2><p>Follow TriFused on <a href="https://github.com/Trifused" style="color:#22d3ee;">GitHub</a>, <a href="https://www.linkedin.com/company/trifused" style="color:#22d3ee;">LinkedIn</a>, <a href="https://www.youtube.com/@TriFused" style="color:#22d3ee;">YouTube</a>, and <a href="https://www.npmjs.com/package/vibe2a" style="color:#22d3ee;">npm</a>.</p></section>`,
    });
  }
  if (pathname === "/contact") {
    return buildVibe2AStaticPageHtml({
      headline: "Contact Vibe2A by TriFused",
      lead: "Vibe2A Support is the direct contact channel for TriFused, the engineering team behind the Vibe2A website grader, public API, CLI, and MCP server.",
      bodyHtml: `<section><h2>How do you contact support or sales?</h2><ul><li><strong>General inquiries:</strong> <a href="mailto:hello@trifused.com" style="color:#22d3ee;">hello@trifused.com</a></li><li><strong>Technical support &amp; API keys:</strong> <a href="mailto:support@trifused.com" style="color:#22d3ee;">support@trifused.com</a></li><li><strong>Project contact form:</strong> <a href="https://trifused.com/#contact" style="color:#22d3ee;">https://trifused.com/#contact</a></li></ul></section>
        <section><h2>Need documentation first?</h2><p>Read the <a href="/docs" style="color:#22d3ee;">Vibe2A Quick Start</a>, check <a href="/docs/troubleshooting" style="color:#22d3ee;">Troubleshooting</a>, or run a scan on the <a href="/grader" style="color:#22d3ee;">Free Website Grader</a>.</p></section>`,
    });
  }
  if (pathname === "/privacy") {
    return buildVibe2AStaticPageHtml({
      headline: "Vibe2A Privacy Policy",
      lead: "The Vibe2A Privacy Policy is the TriFused statement explaining how public scan requests, report links, API keys, and optional account details are collected and protected.",
      bodyHtml: `<section><h2>What data does Vibe2A collect?</h2><p>Anonymous scans only process the public URL you submit and cache the resulting scorecard for up to 10 minutes. Optional portal accounts store your email address and saved scan history.</p></section>
        <section><h2>How do you request data deletion?</h2><p>Email <a href="mailto:support@trifused.com" style="color:#22d3ee;">support@trifused.com</a> or visit our <a href="/contact" style="color:#22d3ee;">Contact page</a> to request account or report removal.</p></section>`,
    });
  }
  if (pathname === "/terms") {
    return buildVibe2AStaticPageHtml({
      headline: "Vibe2A Terms of Service",
      lead: "The Vibe2A Terms of Service are the usage rules governing the Vibe2A website grader, public HTTP API, CLI, MCP server, and scheduled reporting plans operated by TriFused.",
      bodyHtml: `<section><h2>What is permitted use?</h2><p>You may scan public HTTP and HTTPS websites you own or are authorized to evaluate. Private network addresses, automated abuse, and rate-limit evasion are prohibited.</p></section>
        <section><h2>Who operates Vibe2A?</h2><p>Vibe2A is operated by TriFused. Review our <a href="/privacy" style="color:#22d3ee;">Privacy Policy</a>, learn more on our <a href="/about" style="color:#22d3ee;">About page</a>, or contact <a href="mailto:support@trifused.com" style="color:#22d3ee;">support@trifused.com</a>.</p></section>`,
    });
  }

  const dimensionsMarkup = VIBE2A_DIMENSIONS.map(
    (dimension) =>
      `<li><strong>${escapeHtml(dimension.title)}</strong>: ${escapeHtml(dimension.summary)}</li>`,
  ).join("\n          ");

  const headline = isCampaign
    ? "Vibe2A 1-Year Site Scan & Scheduled Reporting"
    : isGrader
      ? "Vibe2A Website Grader by TriFused"
      : "Vibe2A by TriFused — Free Website Grader for SEO, Security & AI Readiness";

  const lead = isCampaign
    ? "Vibe2A 1-Year Reporting is a 12-month website monitoring plan that runs full 8-dimension site scans and delivers scheduled monthly reports tracking SEO, security, performance, and AI readiness over time."
    : isGrader
      ? "The Vibe2A Website Grader is a free online audit tool that checks any public URL across eight dimensions: SEO, security, performance, keywords, accessibility, email authentication, mobile usability, and AI crawler readiness."
      : "Vibe2A is a free website grader that scans any public URL in about 30 seconds — no signup required — and returns a clear letter grade with prioritized fixes for SEO, security, performance, accessibility, and AI discoverability.";

  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:880px;margin:0 auto;padding:32px 20px;line-height:1.6;color:#e2e8f0;background:#020617;">
      <header style="display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.1);">
        <div>
          <strong>Vibe2A</strong> <span style="color:#94a3b8;">by <a href="https://trifused.com" style="color:#22d3ee;">TriFused</a></span>
        </div>
        <nav aria-label="Primary">
          <a href="/grader" style="color:#4ade80;margin-right:16px;">Website Grader</a>
          <a href="/docs" style="color:#cbd5e1;margin-right:16px;">CLI &amp; MCP Docs</a>
          <a href="/1year" style="color:#cbd5e1;margin-right:16px;">1-Year Reporting</a>
          <a href="/about" style="color:#cbd5e1;margin-right:16px;">About</a>
          <a href="/contact" style="color:#cbd5e1;margin-right:16px;">Contact</a>
          <a href="/llms.txt" style="color:#cbd5e1;">llms.txt</a>
        </nav>
      </header>
      <main id="main-content" style="padding:32px 0;">
        <h1>${escapeHtml(headline)}</h1>
        <p>${escapeHtml(lead)}</p>
        <form action="/grader" method="GET" style="margin:24px 0;">
          <label for="vibe2a-url" style="display:block;margin-bottom:8px;">Website URL to grade</label>
          <input id="vibe2a-url" type="url" name="rescan" placeholder="https://yourdomain.com" style="padding:10px 12px;width:300px;max-width:100%;" />
          <button type="submit" style="padding:10px 18px;margin-left:8px;">Grade My Site Free</button>
        </form>
        <section aria-label="8 dimensions of website health">
          <h2>8 Dimensions Vibe2A Analyzes</h2>
          <ul>
          ${dimensionsMarkup}
          </ul>
        </section>
        <section aria-label="Example website report">
          <h2>Example Website Report</h2>
          <pre style="background:#0f172a;padding:14px;border-radius:8px;overflow-x:auto;">Website Report Card — https://example.com
Overall: B (84/100)
Scores:  SEO 90 | Security 75 | Performance 88 | AI Readiness 82 | Structure 85
Top Issues:
  [IMPORTANT] Missing Content-Security-Policy header
  [IMPORTANT] No llms.txt file found</pre>
          <p>Run from your terminal with <code>npx vibe2a grade yourdomain.com</code> or connect Claude Code via <code>claude mcp add vibe2a -- npx -y vibe2a mcp</code>. Read the <a href="/docs" style="color:#22d3ee;">plain-HTML &amp; Markdown docs</a>.</p>
        </section>
        <section aria-label="Built by TriFused">
          <h2>Built by TriFused</h2>
          <p>Created and operated by <a href="https://trifused.com" style="color:#22d3ee;">TriFused</a>, an AI-native technology services firm specializing in cybersecurity, cloud infrastructure, technical SEO, and AI discoverability. Run a free audit to diagnose your site, or work with our engineering team to implement fixes.</p>
          <p>AI agents and developers can also query website grades via the <a href="https://trifused.com/mcp" style="color:#22d3ee;">TriFused MCP Server</a> or read <a href="/llms.txt" style="color:#22d3ee;">/llms.txt</a>.</p>
        </section>
      </main>
      <footer style="padding-top:20px;border-top:1px solid rgba(255,255,255,0.1);font-size:0.875rem;color:#94a3b8;">
        <p>Built by <a href="https://trifused.com" style="color:#22d3ee;">TriFused</a> · <a href="/grader" style="color:#cbd5e1;">Free Grader</a> · <a href="/docs" style="color:#cbd5e1;">Docs</a> · <a href="/1year" style="color:#cbd5e1;">1-Year Plan</a> · <a href="/about" style="color:#cbd5e1;">About</a> · <a href="/contact" style="color:#cbd5e1;">Contact</a> · <a href="/llms.txt" style="color:#cbd5e1;">llms.txt</a> · <a href="/sitemap.xml" style="color:#cbd5e1;">Sitemap</a> · <a href="/privacy" style="color:#cbd5e1;">Privacy</a> · <a href="/terms" style="color:#cbd5e1;">Terms</a></p>
      </footer>
    </div>`;
}

function buildVibe2ANoscriptHtml() {
  return `<noscript>
      <div style="font-family:system-ui,sans-serif;max-width:800px;margin:24px auto;padding:16px;">
        <p>Interactive scoring controls run in JavaScript. You can still submit a site at <a href="/grader">/grader</a>, review <a href="/llms.txt">/llms.txt</a>, or visit <a href="https://trifused.com">TriFused</a>.</p>
      </div>
    </noscript>`;
}

export function normalizeHostname(hostHeader = "") {
  return hostHeader.split(",")[0].trim().toLowerCase().split(":")[0];
}

export function isVibe2AHost(hostHeader = "") {
  return VIBE2A_HOSTS.has(normalizeHostname(hostHeader));
}

const VIBE2A_PLAIN_HTML_ROUTES = new Set([
  "/",
  "/vibe2a",
  "/grader",
  "/1year",
  "/about",
  "/author/lawrence-billinghurst",
  "/contact",
  "/privacy",
  "/terms",
]);

const VIBE2A_PORTAL_META = {
  title: "Vibe2A Dashboard | Vibe2A by TriFused",
  description:
    "Manage your saved websites, scheduled scan reports, API keys, and website health history in the Vibe2A portal by TriFused.",
  canonical: "https://vibe2a.com/portal/dashboard",
  image: "https://vibe2a.com/vibe2a-og-image.jpg",
  icon: "/vibe2a-icon.png",
};

export function isVibe2ARequest(hostHeader, pathname) {
  const isVibeHost = isVibe2AHost(hostHeader);
  if (isVibeHost) {
    return true;
  }
  return pathname === "/vibe2a" || pathname === "/1year" || pathname === "/author/lawrence-billinghurst";
}

export function applyVibe2AMetadata(html, { pathname = "/", host = "vibe2a.com" } = {}) {
  const isGrader = pathname === "/grader";
  const isCampaign = pathname === "/1year";
  const isAuthor = pathname === "/author/lawrence-billinghurst";
  const isPortal = pathname === "/portal" || pathname.startsWith("/portal/");
  const isVibeHost = isVibe2AHost(host);
  const routeMetaMap = {
    "/grader": VIBE2A_GRADER_META,
    "/1year": VIBE2A_CAMPAIGN_META,
    "/about": VIBE2A_ABOUT_META,
    "/author/lawrence-billinghurst": VIBE2A_AUTHOR_META,
    "/contact": VIBE2A_CONTACT_META,
    "/privacy": VIBE2A_PRIVACY_META,
    "/terms": VIBE2A_TERMS_META,
  };
  const baseMeta = isPortal ? VIBE2A_PORTAL_META : routeMetaMap[pathname] || VIBE2A_META;
  const canonical = isVibeHost
    ? baseMeta.canonical
    : isCampaign
      ? "https://vibe2a.com/1year"
      : isGrader
        ? "https://trifused.com/grader"
        : "https://vibe2a.com/";

  let output = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(baseMeta.title)}</title>`,
  );

  output = setMeta(output, "name", "description", baseMeta.description);
  output = setMeta(output, "property", "og:title", baseMeta.title);
  output = setMeta(output, "property", "og:description", baseMeta.description);
  output = setMeta(output, "property", "og:type", "website");
  output = setMeta(output, "property", "og:site_name", "Vibe2A by TriFused");
  output = setMeta(output, "property", "og:url", canonical);
  output = setMeta(output, "property", "og:image", baseMeta.image);
  output = setMeta(output, "property", "og:image:secure_url", baseMeta.image);
  output = setMeta(output, "property", "og:image:type", "image/jpeg");
  output = setMeta(output, "property", "og:image:width", "1536");
  output = setMeta(output, "property", "og:image:height", "1024");
  output = setMeta(output, "property", "og:image:alt", "Vibe2A by TriFused free website grader");
  output = setMeta(output, "name", "twitter:card", "summary_large_image");
  output = setMeta(output, "name", "twitter:title", baseMeta.title);
  output = setMeta(output, "name", "twitter:description", baseMeta.description);
  output = setMeta(output, "name", "twitter:image", baseMeta.image);
  output = setMeta(output, "name", "twitter:image:alt", "Vibe2A by TriFused free website grader");
  output = setLink(output, "canonical", canonical);
  output = setLink(output, "icon", baseMeta.icon, "image/png");
  output = setLink(output, "apple-touch-icon", baseMeta.icon);

  const webPageJsonLd = JSON.stringify(
    isAuthor
      ? {
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          headline: baseMeta.title,
          description: baseMeta.description,
          url: canonical,
          mainEntity: {
            "@type": "Person",
            name: "Lawrence Billinghurst",
            url: canonical,
            jobTitle: "Founder & Principal Engineer, TriFused",
            worksFor: {
              "@type": "Organization",
              name: "TriFused",
              url: "https://trifused.com",
            },
            sameAs: [
              "https://github.com/Trifused",
              "https://www.linkedin.com/company/trifused",
              "https://www.youtube.com/@TriFused",
            ],
          },
        }
      : {
          "@context": "https://schema.org",
          "@type": "WebPage",
          headline: baseMeta.title,
          description: baseMeta.description,
          url: canonical,
          mainEntityOfPage: canonical,
        },
  );

  const organizationJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "TriFused",
    alternateName: "Vibe2A by TriFused",
    url: "https://trifused.com",
    logo: "https://vibe2a.com/vibe2a-icon.png",
    sameAs: [
      "https://www.linkedin.com/company/trifused",
      "https://github.com/Trifused",
      "https://www.youtube.com/@TriFused",
      "https://www.npmjs.com/package/vibe2a",
    ],
  });

  const webAppJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: isCampaign ? "Vibe2A 1-Year Reporting" : "Vibe2A",
    alternateName: "Vibe2A by TriFused",
    url: canonical,
    image: baseMeta.image,
    description: baseMeta.description,
    applicationCategory: "SEO Tool",
    operatingSystem: "Any",
    featureList: VIBE2A_DIMENSIONS.map((d) => d.title),
    ...(isCampaign
      ? {}
      : {
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
        }),
    brand: {
      "@type": "Brand",
      name: "Vibe2A",
    },
    creator: {
      "@type": "Organization",
      name: "TriFused",
      url: "https://trifused.com",
    },
    provider: {
      "@type": "Organization",
      name: "TriFused",
      url: "https://trifused.com",
    },
  });

  output = output.replace(
    /<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
    "",
  );
  const jsonLdScripts = [
    `  <script type="application/ld+json">${webPageJsonLd}</script>`,
    `  <script type="application/ld+json">${organizationJsonLd}</script>`,
    `  <script type="application/ld+json">${webAppJsonLd}</script>`,
  ].join("\n");
  output = output.replace("</head>", `${jsonLdScripts}\n  </head>`);

  // Remove the hidden duplicate H1 since the semantic plain-HTML root includes the real H1.
  output = output.replace(/<h1\s+id=["']seo-h1["'][^>]*>[\s\S]*?<\/h1>\s*/i, "");

  // Populate #root with meaningful plain HTML on public marketing/content routes; React replaces it on mount.
  if (VIBE2A_PLAIN_HTML_ROUTES.has(pathname)) {
    const plainHtml = buildVibe2APlainHtml({ isGrader, isCampaign, pathname });
    output = output.replace(
      /<div\s+id=["']root["'][^>]*><\/div>/i,
      `<div id="root">${plainHtml}</div>`,
    );
  }

  // Replace the TriFused-only noscript block with a concise Vibe2A notice.
  if (/<noscript>[\s\S]*?<\/noscript>/i.test(output)) {
    output = output.replace(/<noscript>[\s\S]*?<\/noscript>/i, buildVibe2ANoscriptHtml());
  }

  return output;
}
