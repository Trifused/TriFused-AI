import { isVibe2AHost } from "./server-meta.mjs";

export const VIBE2A_DOCS_PAGES = [
  {
    slug: "",
    title: "Quick Start — Vibe2A CLI & MCP Docs",
    navTitle: "Quick Start",
    description:
      "Grade any live website in under two minutes from the terminal, Claude Code, or the public HTTP API with Vibe2A by TriFused.",
    markdown: `# Vibe2A Quick Start

Vibe2A is a free website grader by TriFused (https://trifused.com) that audits any public website for SEO, security headers, performance, structure, and AI crawler readiness in about 30 seconds — with no account required for basic use.

## Grade a site in one command

\`\`\`bash
npx vibe2a grade example.com
\`\`\`

## Sample report

\`\`\`text
Vibe2A by TriFused — https://example.com
Overall: B (84/100)
Scores:  SEO 90 | Security 75 | Performance 88 | AI Readiness 82 | Structure 85
Checks:  16 passed, 2 issues (0 critical, 2 important, 0 optional)

Top Issues:
  [IMPORTANT] (security) Missing Content-Security-Policy header
    Fix: Add a Content-Security-Policy response header restricting script, style, and frame sources.
    ID:  security-missing-content-security-policy-header
  [IMPORTANT] (ai-readiness) No llms.txt file found
    Fix: Publish /llms.txt at the site root explaining what your product does and linking key pages.
    ID:  ai-readiness-no-llms-txt-file-found

Report: https://vibe2a.com/report/abc123
\`\`\`

## How to read the grade

- **A (90–100):** Strong fundamentals across search, security, speed, and AI discoverability.
- **B (80–89):** Healthy site with a few high-leverage fixes remaining.
- **C (70–79):** Noticeable gaps in headers, metadata, or AI crawlability.
- **D / F (<70):** Major blockers preventing crawlers, users, or AI agents from trusting or reading your site.

## Next steps

- [Claude Code & MCP Setup](/docs/claude-code) — Add Vibe2A to Claude Code in one command.
- [CLI Command Reference](/docs/cli) — All flags, JSON output, and exit codes.
- [Public API Reference](/docs/api) — Call \`GET\` or \`POST /api/v1/grade\` directly.
- [Report Guide](/docs/report-guide) — What each category checks and how to fix common issues.
- [GitHub Action Guide](/docs/github-action) — Grade every PR and gate merges with a pass threshold.
- [Platform Guides](/docs/platforms) — Grade, fix, and redeploy on Replit, Vercel, Netlify, and Cloudflare Pages.
- [Troubleshooting](/docs/troubleshooting) — Unreachable sites, JS-only pages, and rate limits.
`,
  },
  {
    slug: "claude-code",
    title: "Claude Code & MCP Setup — Vibe2A Docs",
    navTitle: "Claude Code & MCP",
    description:
      "Connect Vibe2A by TriFused to Claude Code in one line so your coding agent can grade live deploys and fix issues automatically.",
    markdown: `# Add Vibe2A to Your Claude Code Workflow

Vibe2A MCP is a Model Context Protocol server for Claude Code and AI coding agents that grades deployed websites, returns prioritized fixes, and regrades after changes.

## One-line install (local stdio MCP)

\`\`\`bash
claude mcp add vibe2a -- npx -y vibe2a mcp
\`\`\`

## Remote HTTP MCP endpoint

If your MCP client connects over HTTP, point it to:

\`\`\`text
https://vibe2a.com/api/mcp
\`\`\`

Discovery metadata is available at \`GET https://vibe2a.com/api/mcp\` and \`GET https://vibe2a.com/.well-known/mcp\`.

## Sample prompt for Claude Code

\`\`\`text
Grade my live site https://yourdomain.com with Vibe2A and fix all critical and important issues, then redeploy and regrade until we hit at least 90.
\`\`\`

## What the agent sees back

Vibe2A exposes two focused MCP tools with clear descriptions:

- **\`grade_site\`**: Grades a live URL and returns overall grade, category scores (\`seo\`, \`security\`, \`performance\`, \`aiReadiness\`, \`structure\`), a shareable \`reportUrl\`, and structured \`issues\` with \`id\`, \`severity\`, \`affectedPage\`, and \`suggestedFix\`.
- **\`get_issue_fix\`**: Returns step-by-step fix instructions, copy-paste code snippets, and verification commands for any \`issueId\` or topic (such as \`Content-Security-Policy\`, \`HSTS\`, \`llms.txt\`, or \`JSON-LD\`).

## Optional API key for higher limits

Pass \`VIBE2A_API_KEY\` in your environment when running \`vibe2a mcp\` or send \`Authorization: Bearer <key>\` to \`https://vibe2a.com/api/mcp\`.
`,
  },
  {
    slug: "cli",
    title: "CLI Command Reference — Vibe2A Docs",
    navTitle: "CLI Reference",
    description:
      "Complete command, flag, JSON output, and exit code reference for the vibe2a npm CLI package.",
    markdown: `# Vibe2A CLI Command Reference

The Vibe2A CLI is a zero-dependency npm command-line tool (\`npx vibe2a\`) that grades live websites from any terminal or CI pipeline and runs a local stdio MCP server.

## Commands

- \`npx vibe2a grade <url> [options]\` — Grade a live HTTP or HTTPS website URL.
- \`npx vibe2a mcp [options]\` — Start the local stdio MCP server exposing \`grade_site\` and \`get_issue_fix\`.

## Options

- \`--json\` — Output machine-readable JSON instead of the human summary.
- \`--fail-under <0-100>\` — Return exit code \`1\` if \`overallScore\` is below the threshold.
- \`--refresh\` — Bypass the 10-minute result cache and run a fresh scan.
- \`--api-key <key>\` — Pass a Vibe2A/TriFused API key (or set \`VIBE2A_API_KEY\`).
- \`--api-url <url>\` — Override the API base URL (defaults to \`https://vibe2a.com\`).
- \`-h, --help\` — Show usage help.
- \`-v, --version\` — Show CLI version.

## Exit codes

- **\`0\`** — Scan succeeded (and met \`--fail-under\` if specified).
- **\`1\`** — Scan succeeded, but \`overallScore\` was below \`--fail-under\`.
- **\`2\`** — Invalid arguments, unreachable target URL, rate limit, or API error.

## Examples

\`\`\`bash
# Human-readable summary
npx vibe2a grade example.com

# Gate a deploy on score >= 80 with JSON output
npx vibe2a grade https://example.com --fail-under 80 --json

# Force a fresh scan after deploying fixes
npx vibe2a grade https://example.com --refresh --fail-under 85
\`\`\`
`,
  },
  {
    slug: "api",
    title: "Public Grading API Reference — Vibe2A Docs",
    navTitle: "API Reference",
    description:
      "Endpoint, request parameters, JSON response fields, error codes, and rate limits for the public Vibe2A grading API.",
    markdown: `# Vibe2A Public Grading API Reference

The Vibe2A Public Grading API is an HTTP endpoint (\`GET\` and \`POST https://vibe2a.com/api/v1/grade\`) that scans any public URL and returns category scores, a shareable report URL, and prioritized fixes in JSON.

## Endpoints

\`\`\`bash
# GET
curl "https://vibe2a.com/api/v1/grade?url=https://example.com"

# POST
curl -X POST https://vibe2a.com/api/v1/grade \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com","forceRefresh":false}'
\`\`\`

## Request fields

- \`url\` (required): Public HTTP or HTTPS URL or bare domain (e.g. \`example.com\`).
- \`forceRefresh\` / \`refresh\` (optional, default \`false\`): Bypass the 10-minute cache.

## Response fields

\`\`\`json
{
  "success": true,
  "url": "https://example.com",
  "grade": "B",
  "overallScore": 84,
  "cached": false,
  "scannedAt": "2026-12-14T00:00:00.000Z",
  "scanDurationMs": 510,
  "reportUrl": "https://vibe2a.com/report/abc123",
  "categoryScores": {
    "seo": 90,
    "security": 75,
    "performance": 88,
    "aiReadiness": 82,
    "structure": 85
  },
  "summary": {
    "passed": 16,
    "totalIssues": 2,
    "critical": 0,
    "important": 2,
    "optional": 0
  },
  "issues": [
    {
      "id": "security-missing-content-security-policy-header",
      "category": "security",
      "severity": "important",
      "description": "Missing Content-Security-Policy header",
      "impact": "Leaves pages more vulnerable to cross-site scripting (XSS)",
      "affectedPage": "https://example.com",
      "suggestedFix": "Add a Content-Security-Policy response header restricting script, style, and frame sources."
    }
  ]
}
\`\`\`

## Rate limits & free API key

- **Anonymous (no key):** 5 scans per 10 minutes per IP.
- **Free API key:** 30 scans per 10 minutes (higher limits on paid tiers).
- Pass your key via \`Authorization: Bearer <key>\` or \`x-api-key: <key>\`.
- Get a free API key at https://trifused.com/signup (managed by TriFused).

## Error codes

- \`400 INVALID_URL\` / \`BLOCKED_URL\` — Missing, malformed, or private/internal URL.
- \`429 RATE_LIMITED\` — Window limit reached; check \`retryAfter\` seconds or pass an API key.
- \`502 URL_UNREACHABLE\` — Target host refused connection or returned non-HTML / HTTP error.
- \`504 TIMEOUT\` — Target site did not respond within the scan timeout.
`,
  },
  {
    slug: "report-guide",
    title: "Report & Category Guide — Vibe2A Docs",
    navTitle: "Report Guide",
    description:
      "What SEO, Security, Performance, Structure, and AI Readiness measure in a Vibe2A report and how to fix common issues.",
    markdown: `# Vibe2A Report Guide

A Vibe2A report is an automated website scorecard that evaluates five core categories — SEO, Security, Performance, Structure, and AI Readiness — and lists concrete fixes for each failed check.

## SEO

- **Checks:** \`<title>\` (50–60 chars), \`<meta name="description">\` (150–160 chars), single \`<h1>\`, canonical link, and Open Graph tags.
- **Fast win:** Add a unique title, meta description, and self-referencing canonical link inside \`<head>\`.

## Security

- **Checks:** HTTPS transport, \`Strict-Transport-Security\` (HSTS), \`Content-Security-Policy\` (CSP), clickjacking protection (\`X-Frame-Options\` or CSP \`frame-ancestors\`), and \`X-Content-Type-Options: nosniff\`.
- **Fast win:** Configure CSP, HSTS, \`X-Frame-Options: DENY\`, and \`X-Content-Type-Options: nosniff\` in your server or CDN response headers.

## Performance

- **Checks:** HTML payload size, inline script/style bloat, render-blocking resources, and asset efficiency.
- **Fast win:** Minify bundles, compress responses, and defer non-critical scripts.

## AI Readiness

- **Checks:** Meaningful plain HTML without requiring JavaScript (SSR/prerender), Schema.org JSON-LD structured data, \`/llms.txt\`, \`/robots.txt\` crawler access (including \`ClaudeBot\`, \`GPTBot\`, \`PerplexityBot\`), and MCP signals.
- **Fast win:** Serve real semantic text in the initial HTML response, publish \`/llms.txt\`, and add a JSON-LD \`Organization\` or \`WebApplication\` block.

## Structure & Accessibility

- **Checks:** Heading hierarchy (\`h1\`–\`h6\`), semantic landmarks (\`header\`, \`main\`, \`nav\`, \`footer\`), and image \`alt\` attributes.
- **Fast win:** Use one \`<h1>\`, wrap primary content in \`<main>\`, and add descriptive \`alt\` text to every content image.
`,
  },
  {
    slug: "github-action",
    title: "GitHub Action Guide — Vibe2A Docs",
    navTitle: "GitHub Action",
    description:
      "Run Vibe2A automatically on every pull request or deployment, comment the scorecard on PRs, and gate merges with fail-under.",
    markdown: `# Vibe2A GitHub Action Guide

The Vibe2A GitHub Action is a CI workflow step that grades preview or production URLs on pull requests, posts an updating scorecard comment, and optionally fails checks below a target score.

## Copy-paste workflow (\`.github/workflows/vibe2a.yml\`)

\`\`\`yaml
name: Vibe2A Website Grade

on:
  pull_request:
  workflow_dispatch:

permissions:
  contents: read
  pull-requests: write

jobs:
  vibe2a-grade:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Grade live URL with Vibe2A
        uses: ./.github/actions/vibe2a
        with:
          url: "https://yourdomain.com"
          fail-under: "80"
          api-key: \${{ secrets.VIBE2A_API_KEY }}
\`\`\`

## Setting a pass threshold

- Set \`fail-under\` to any number between \`0\` and \`100\` (for example \`80\` or \`85\`).
- When the site scores below \`fail-under\`, the workflow step fails with a clear message and still posts the PR scorecard showing which issues to fix.
- Re-running the workflow updates the existing Vibe2A PR comment instead of creating duplicate comments.
`,
  },
  {
    slug: "platforms",
    title: "Platform Guides (Replit, Vercel, Netlify, Cloudflare) — Vibe2A Docs",
    navTitle: "Platform Guides",
    description:
      "Short grade, fix, and redeploy guides for checking your live site on Replit, Vercel, Netlify, and Cloudflare Pages.",
    markdown: `# Platform How-To Guides

Vibe2A platform guides are step-by-step deploy, grade, fix, and redeploy checklists for hosting providers including Replit, Vercel, Netlify, and Cloudflare Pages.

## Check your Replit site before launch

1. Publish your Replit app so it has a live public URL.
2. Run \`npx vibe2a grade https://your-app.replit.app --fail-under 80\`.
3. Add security headers in your Express/Node server, publish \`public/llms.txt\`, and ensure plain HTML renders without JavaScript.
4. Republish and re-run with \`--refresh\`.

## Vercel

1. Deploy a preview or production URL on Vercel.
2. Run \`npx vibe2a grade https://your-project.vercel.app\`.
3. Add security headers in \`vercel.json\` under \`headers\`, and place \`llms.txt\`, \`robots.txt\`, and \`sitemap.xml\` in \`public/\`.
4. Push to redeploy and verify with \`npx vibe2a grade https://your-project.vercel.app --refresh\`.

## Netlify

1. Publish your site on Netlify.
2. Run \`npx vibe2a grade https://your-site.netlify.app\`.
3. Add security headers in \`public/_headers\` (CSP, HSTS, \`X-Frame-Options: DENY\`, \`X-Content-Type-Options: nosniff\`) and include \`public/llms.txt\`.
4. Redeploy and regrade with \`--refresh\`.

## Cloudflare Pages

1. Deploy your site to \`*.pages.dev\` or your custom domain.
2. Run \`npx vibe2a grade https://your-site.pages.dev\`.
3. Configure security headers in \`_headers\` and ensure Cloudflare bot rules do not block AI crawlers you want to allow.
4. Redeploy and confirm the score passes with \`--fail-under 85 --refresh\`.
`,
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting — Vibe2A Docs",
    navTitle: "Troubleshooting",
    description:
      "How to resolve unreachable sites, JavaScript-only pages, blocked crawlers, and rate limit errors in Vibe2A.",
    markdown: `# Troubleshooting Vibe2A

Vibe2A troubleshooting is a diagnostic reference for resolving unreachable URLs, JavaScript-only pages, blocked crawlers, and rate limit errors across the CLI, API, and MCP server.

## Unreachable site (\`URL_UNREACHABLE\` or \`TIMEOUT\`)

- Confirm the URL is publicly accessible (localhost, private IPs, and password-gated preview URLs are blocked for safety).
- Verify your site returns HTTP 200 with \`Content-Type: text/html\`.
- Test from your terminal with \`curl -I https://yourdomain.com\`.

## JavaScript-only pages (low AI Readiness score)

- If your initial HTML only has \`<div id="root"></div>\` and a \`<noscript>\` notice, AI crawlers cannot read your page.
- Server-render or inject semantic plain HTML into \`#root\` (React replaces it on mount) and publish \`/llms.txt\`.

## Blocked crawlers

- Check \`/robots.txt\` to make sure \`User-agent: *\`, \`ClaudeBot\`, \`GPTBot\`, and \`PerplexityBot\` are allowed on public pages.
- Check WAF/CDN rules so \`Vibe2A/1.0\` is not challenged by a CAPTCHA wall.

## Rate limit errors (\`429 RATE_LIMITED\`)

- Anonymous scans are capped at 5 per 10 minutes per IP.
- Omit \`--refresh\` when re-checking the same URL within 10 minutes to use the cached report.
- Set \`VIBE2A_API_KEY\` (or pass \`--api-key\`) with a free API key from https://trifused.com/signup for 30 scans per 10 minutes.
`,
  },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  // Inline code
  out = out.replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.9em;">$1</code>');
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // Links [label](href)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const safeHref = /^(https?:\/\/|\/)/i.test(href) ? href : "#";
    return `<a href="${safeHref}" style="color:#22d3ee;text-decoration:underline;">${label}</a>`;
  });
  return out;
}

export function markdownToPlainHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let inCode = false;
  let codeLines = [];
  let listItems = [];
  let listType = null;

  const flushList = () => {
    if (listItems.length > 0 && listType) {
      blocks.push(`<${listType} style="margin:12px 0 18px;padding-left:22px;">${listItems.join("")}</${listType}>`);
      listItems = [];
      listType = null;
    }
  };

  for (const rawLine of lines) {
    if (rawLine.startsWith("```")) {
      flushList();
      if (inCode) {
        blocks.push(
          `<pre style="background:#0f172a;border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:14px 16px;overflow-x:auto;margin:14px 0 20px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.875rem;line-height:1.55;color:#e2e8f0;"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
        );
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }

    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith("# ")) {
      flushList();
      blocks.push(`<h1 style="font-size:2rem;line-height:1.2;margin:0 0 16px;color:#ffffff;">${renderInlineMarkdown(line.slice(2))}</h1>`);
    } else if (line.startsWith("## ")) {
      flushList();
      blocks.push(`<h2 style="font-size:1.35rem;line-height:1.3;margin:28px 0 10px;color:#ffffff;">${renderInlineMarkdown(line.slice(3))}</h2>`);
    } else if (line.startsWith("### ")) {
      flushList();
      blocks.push(`<h3 style="font-size:1.1rem;line-height:1.35;margin:22px 0 8px;color:#f8fafc;">${renderInlineMarkdown(line.slice(4))}</h3>`);
    } else if (line.startsWith("> ")) {
      flushList();
      blocks.push(`<blockquote style="margin:0 0 20px;padding:12px 16px;border-left:3px solid #22d3ee;background:rgba(34,211,238,0.08);color:#cbd5e1;border-radius:0 8px 8px 0;">${renderInlineMarkdown(line.slice(2))}</blockquote>`);
    } else if (line.startsWith("- ")) {
      if (listType && listType !== "ul") flushList();
      listType = "ul";
      listItems.push(`<li style="margin:6px 0;">${renderInlineMarkdown(line.slice(2))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (listType && listType !== "ol") flushList();
      listType = "ol";
      listItems.push(`<li style="margin:6px 0;">${renderInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}</li>`);
    } else {
      flushList();
      blocks.push(`<p style="margin:10px 0 14px;color:#cbd5e1;">${renderInlineMarkdown(line)}</p>`);
    }
  }
  flushList();

  return blocks.join("\n");
}

function renderDocHtmlPage(page, { docsBasePath, canonicalBase }) {
  const pathSuffix = page.slug ? `/${page.slug}` : "";
  const canonicalUrl = `${canonicalBase}${docsBasePath}${pathSuffix}`;
  const mdUrl = `${docsBasePath}${pathSuffix}.md`;
  const fullTitle = `${page.title} | Vibe2A by TriFused`;
  const articleJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: fullTitle,
    description: page.description,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    author: {
      "@type": "Organization",
      name: "TriFused",
      url: "https://trifused.com",
    },
    publisher: {
      "@type": "Organization",
      name: "TriFused",
      url: "https://trifused.com",
      logo: {
        "@type": "ImageObject",
        url: "https://vibe2a.com/vibe2a-icon.png",
      },
    },
    datePublished: "2026-12-14",
    dateModified: "2026-12-16",
  });

  const navLinks = VIBE2A_DOCS_PAGES.map((item) => {
    const href = item.slug ? `${docsBasePath}/${item.slug}` : docsBasePath;
    const isCurrent = item.slug === page.slug;
    const style = isCurrent
      ? "display:block;padding:8px 12px;border-radius:8px;background:rgba(34,211,238,0.14);color:#67e8f9;font-weight:600;text-decoration:none;margin-bottom:4px;"
      : "display:block;padding:8px 12px;border-radius:8px;color:#cbd5e1;text-decoration:none;margin-bottom:4px;";
    return `<a href="${href}" style="${style}">${escapeHtml(item.navTitle)}</a>`;
  }).join("\n");

  const bodyHtml = markdownToPlainHtml(page.markdown).replaceAll('href="/docs/', `href="${docsBasePath}/`);

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <link rel="alternate" type="text/markdown" href="${escapeHtml(mdUrl)}" />
    <link rel="icon" type="image/png" href="/vibe2a-icon.png" />
    <script type="application/ld+json">${articleJsonLd}</script>
  </head>
  <body style="margin:0;background:#020617;color:#e2e8f0;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;line-height:1.65;">
    <header style="border-bottom:1px solid rgba(255,255,255,0.08);background:rgba(2,6,23,0.95);padding:16px 24px;">
      <div style="max-width:1080px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <a href="/" style="color:#ffffff;font-weight:700;font-size:1.1rem;text-decoration:none;">Vibe2A</a>
          <span style="color:#94a3b8;font-size:0.875rem;margin-left:6px;">by <a href="https://trifused.com" style="color:#22d3ee;text-decoration:none;">TriFused</a></span>
        </div>
        <nav aria-label="Top navigation" style="display:flex;flex-wrap:wrap;gap:16px;font-size:0.9rem;">
          <a href="/grader" style="color:#4ade80;text-decoration:none;font-weight:600;">Free Grader</a>
          <a href="${docsBasePath}" style="color:#ffffff;text-decoration:none;">Docs</a>
          <a href="${escapeHtml(mdUrl)}" style="color:#94a3b8;text-decoration:none;">View Markdown (.md)</a>
          <a href="/llms.txt" style="color:#94a3b8;text-decoration:none;">llms.txt</a>
        </nav>
      </div>
    </header>
    <div style="max-width:1080px;margin:0 auto;padding:32px 24px;display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start;">
      <aside aria-label="Documentation navigation" style="flex:0 0 220px;min-width:200px;">
        <p style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;margin:0 0 10px 12px;">Vibe2A Docs</p>
        ${navLinks}
      </aside>
      <main id="main-content" style="flex:1 1 560px;min-width:0;">
        ${bodyHtml}
      </main>
    </div>
    <footer style="border-top:1px solid rgba(255,255,255,0.08);padding:24px;text-align:center;font-size:0.875rem;color:#94a3b8;">
      Vibe2A by <a href="https://trifused.com" style="color:#22d3ee;text-decoration:none;">TriFused</a> · Plain server-rendered HTML (no JavaScript required) · <a href="${escapeHtml(mdUrl)}" style="color:#cbd5e1;text-decoration:none;">Markdown version</a> · <a href="/llms.txt" style="color:#cbd5e1;text-decoration:none;">llms.txt</a>
    </footer>
  </body>
</html>`;
}

export function resolveVibe2ADocRoute(hostHeader, pathname) {
  const isVibeHost = isVibe2AHost(hostHeader);
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  let docsBasePath = null;
  let remainder = null;

  if (cleanPath === "/vibe2a/docs" || cleanPath === "/vibe2a/docs.md" || cleanPath.startsWith("/vibe2a/docs/")) {
    docsBasePath = "/vibe2a/docs";
    remainder = cleanPath.slice("/vibe2a/docs".length);
  } else if (isVibeHost && (cleanPath === "/docs" || cleanPath === "/docs.md" || cleanPath.startsWith("/docs/"))) {
    docsBasePath = "/docs";
    remainder = cleanPath.slice("/docs".length);
  }

  if (docsBasePath === null || remainder === null) return null;

  const isMarkdown = remainder.endsWith(".md");
  const normalizedRemainder = isMarkdown ? remainder.slice(0, -3) : remainder;
  const slug = normalizedRemainder.replace(/^\/+/, "");

  const page = VIBE2A_DOCS_PAGES.find((p) => p.slug === slug);
  if (!page) return null;

  if (isMarkdown) {
    return {
      contentType: "text/markdown; charset=utf-8",
      body: page.markdown,
    };
  }

  const canonicalBase = isVibeHost ? "https://vibe2a.com" : "https://trifused.com";
  return {
    contentType: "text/html; charset=utf-8",
    body: renderDocHtmlPage(page, { docsBasePath, canonicalBase }),
  };
}
