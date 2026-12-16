import { isVibe2AHost } from "./server-meta.mjs";

const VIBE2A_OG_IMAGE = "https://vibe2a.com/vibe2a-og-image.jpg";

export const VIBE2A_DOCS_PAGES = [
  {
    slug: "",
    title: "Quick Start — Vibe2A CLI & MCP Docs",
    navTitle: "Quick Start",
    description:
      "Grade any live website in under two minutes from the terminal, Claude Code, or the public HTTP API with Vibe2A by TriFused.",
    markdown: `# Vibe2A Quick Start

Vibe2A is a free website grader by TriFused (https://trifused.com) that audits any public website for SEO, security headers, performance, structure, and AI crawler readiness in about 30 seconds. Basic scans need no account or API key.

## How do you grade a site in one command?

Run \`npx vibe2a grade\` followed by any public domain or URL. Node 18 or newer downloads and runs the zero-dependency CLI automatically.

\`\`\`bash
npx vibe2a grade example.com
\`\`\`

The CLI sends the URL to the Vibe2A grading API and waits for the live scan to complete. Within seconds, it prints a letter grade, five category scores, and the highest-priority fixes.

You can also run a browser-based scan without installing anything on the [Vibe2A Free Website Grader](/grader). Every CLI scan generates a matching shareable web report URL.

## What does a sample Vibe2A report look like?

A standard terminal report lists your overall grade, category breakdown, check counts, top issues, and a permanent report link.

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

Each issue includes a stable \`ID\` string. You can pass that ID to the MCP \`get_issue_fix\` tool or review the [Vibe2A Report Guide](/docs/report-guide) for copy-paste remediation code.

## How do you read a Vibe2A letter grade?

Vibe2A maps your weighted 0–100 score onto standard letter grades so teams can set clear release bars.

- **A (90–100):** Strong fundamentals across search metadata, security headers, speed, structure, and AI discoverability.
- **B (80–89):** Healthy site with a few high-leverage fixes remaining before launch.
- **C (70–79):** Noticeable gaps in response headers, canonical tags, or plain-HTML crawlability.
- **D (60–69):** Multiple important checks failed. Crawlers or browsers may distrust or skip key pages.
- **F (<60):** Critical blockers prevent search engines, users, or AI agents from reading the site safely.

Scores are weighted across five categories: SEO (20%), Security (20%), Performance (15%), AI Readiness (25%), and Structure (20%). See the [Vibe2A Report Guide](/docs/report-guide) for the full checklist inside each bucket.

## How do you use Vibe2A with AI coding agents or CI?

Vibe2A runs in three automation modes beyond interactive terminal checks: Claude Code MCP, direct HTTP API calls, and GitHub Actions.

1. **Claude Code & MCP:** Run \`claude mcp add vibe2a -- npx -y vibe2a mcp\` so your coding agent can grade live deploys, inspect issues, patch code, and regrade automatically. Read the [Claude Code & MCP Setup guide](/docs/claude-code).
2. **CI deploy gates:** Add \`--fail-under 85\` to any terminal or build step. The CLI exits with status \`1\` when the score drops below your threshold. See all flags in the [CLI Command Reference](/docs/cli).
3. **Pull request comments:** Add our reusable workflow so every pull request posts an updating scorecard comment. Follow the [GitHub Action Guide](/docs/github-action).
4. **Custom scripts & dashboards:** Call \`GET\` or \`POST https://vibe2a.com/api/v1/grade\` directly from curl, Python, or Node. Check schemas and limits in the [Public API Reference](/docs/api).

## What limits and caching rules apply to free scans?

Anonymous scans allow 5 requests per 10 minutes per IP address, and identical URLs share a 10-minute cache.

- Repeat scans of the same URL within 10 minutes return the cached report immediately without consuming extra work.
- Pass \`--refresh\` in the CLI or \`"forceRefresh": true\` in the API after deploying a fix to bypass the cache.
- Private IP addresses, \`localhost\`, and password-protected preview links are blocked for safety. Your target URL must be reachable over public HTTP or HTTPS.
- Need higher volume? Get a free API key at https://trifused.com/signup for 30 scans per 10 minutes.

## What should you fix first after your first scan?

Start with critical and important issues in Security and AI Readiness because they usually require small configuration edits with large score gains.

1. Add \`Strict-Transport-Security\`, \`Content-Security-Policy\`, \`X-Frame-Options\`, and \`X-Content-Type-Options: nosniff\` response headers in your server or CDN config.
2. Publish \`/llms.txt\`, \`/robots.txt\`, and \`/sitemap.xml\` at the site root so search and AI crawlers can map your pages.
3. Ensure your initial HTML response contains real headings and text instead of an empty \`<div id="root"></div>\` shell.
4. Redeploy and run \`npx vibe2a grade yourdomain.com --refresh\` to verify the new score.

For host-specific configuration files, open our [Platform Guides for Replit, Vercel, Netlify, and Cloudflare](/docs/platforms). If a scan fails or times out, check the [Troubleshooting reference](/docs/troubleshooting).

## How do you track score improvements over time?

Save each report URL or pipe \`--json\` output into your repository logs after major releases. Comparing \`categoryScores\` across deploys makes regressions obvious immediately.

- Check **SEO** after changing page titles, canonical tags, or routing rules.
- Check **Security** whenever you modify proxy, CDN, or middleware response headers.
- Check **Performance** after adding third-party scripts, fonts, or large media assets.
- Check **AI Readiness** after refactors that change server-side rendering, \`/robots.txt\`, or \`/llms.txt\`.
- Check **Structure** after redesigning templates, navigation landmarks, or heading levels.

Teams that want automated monthly trend reports without running manual scans can also review the [Vibe2A 1-Year Scheduled Reporting plan](/1year).

## Related Vibe2A guides

- [Claude Code & MCP Setup](/docs/claude-code) — Connect Vibe2A to Claude Code in one line.
- [CLI Command Reference](/docs/cli) — Full list of commands, flags, JSON output, and exit codes.
- [Public API Reference](/docs/api) — HTTP endpoints, JSON schema, authentication, and rate limits.
- [Report Guide](/docs/report-guide) — Detailed checks and fixes for all five scoring categories.
- [GitHub Action Guide](/docs/github-action) — Automated pull request scorecards and merge gates.
- [Platform Guides](/docs/platforms) — Host-specific checklists for Replit, Vercel, Netlify, and Cloudflare Pages.
- [Troubleshooting](/docs/troubleshooting) — Fixes for unreachable URLs, JS-only pages, and rate limits.

## Primary references

- [Google Search Central SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) — Official search indexing, metadata, and crawlability standards.
- [MDN Web Docs: HTTP Headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers) — Reference documentation for HSTS, CSP, and browser security headers.
- [RFC 9309: Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309) — IETF standard governing how crawlers parse \`/robots.txt\`.
`,
  },
  {
    slug: "claude-code",
    title: "Claude Code & MCP Setup — Vibe2A Docs",
    navTitle: "Claude Code & MCP",
    description:
      "Connect Vibe2A by TriFused to Claude Code in one line so your coding agent can grade live deploys and fix issues automatically.",
    markdown: `# Add Vibe2A to Your Claude Code Workflow

Vibe2A MCP is a Model Context Protocol server for Claude Code and AI coding agents. It grades deployed websites, returns structured fixes, and regrades after your code changes ship.

## How do you install Vibe2A in Claude Code?

Run one command in your terminal to register the local stdio MCP server with Claude Code. No global install or manual config editing is required.

\`\`\`bash
claude mcp add vibe2a -- npx -y vibe2a mcp
\`\`\`

Verify the connection inside Claude Code by running \`/mcp\`. You should see \`vibe2a\` listed as connected with two available tools: \`grade_site\` and \`get_issue_fix\`.

If you prefer manual configuration, add this block to your project \`.mcp.json\` or user MCP settings file:

\`\`\`json
{
  "mcpServers": {
    "vibe2a": {
      "command": "npx",
      "args": ["-y", "vibe2a", "mcp"]
    }
  }
}
\`\`\`

To remove or update the server later, run \`claude mcp remove vibe2a\` and re-run the install command. Because \`npx -y\` fetches the latest \`vibe2a\` package, updates stay effortless.

## Can MCP clients connect over remote HTTP instead of stdio?

Yes. Any MCP client that supports Streamable HTTP transport can connect directly to our hosted endpoint without installing Node locally.

\`\`\`text
https://vibe2a.com/api/mcp
\`\`\`

Discovery metadata is published at \`GET https://vibe2a.com/api/mcp\` and \`GET https://vibe2a.com/.well-known/mcp\`. Send standard JSON-RPC 2.0 requests (\`initialize\`, \`tools/list\`, and \`tools/call\`) using \`POST\` with \`Content-Type: application/json\`.

## What tools does the Vibe2A MCP server expose?

Vibe2A exposes two focused tools designed to keep agent context small and actionable.

- **\`grade_site\`:** Scans any public HTTP or HTTPS URL. It accepts \`url\` (required) and \`forceRefresh\` (optional boolean). It returns \`overallScore\`, \`grade\`, five \`categoryScores\` (\`seo\`, \`security\`, \`performance\`, \`aiReadiness\`, \`structure\`), a shareable \`reportUrl\`, and a prioritized \`issues\` array.
- **\`get_issue_fix\`:** Looks up step-by-step remediation instructions for any \`issueId\` or topic keyword such as \`Content-Security-Policy\`, \`HSTS\`, \`llms.txt\`, \`robots.txt\`, or \`JSON-LD\`. It returns concrete code snippets and verification commands.

Keeping the tool surface to two methods prevents tool-selection confusion. The agent grades once, fetches exact playbooks for the top failures, edits your repo, and calls \`grade_site\` again with \`forceRefresh: true\`.

## What prompt works best in Claude Code?

Give Claude Code your live URL, a target score, and permission to iterate after each deploy. Short, concrete prompts produce the cleanest patches.

\`\`\`text
Grade my live site https://yourdomain.com with Vibe2A.
Fix all critical and important issues in this repo.
After I redeploy, regrade with forceRefresh true until the score reaches at least 90.
\`\`\`

You can also target a single category when triaging a specific audit finding:

\`\`\`text
Run Vibe2A grade_site on https://yourdomain.com and use get_issue_fix to resolve every Security and AI Readiness issue.
\`\`\`

## What does the agent see in a tool response?

Each issue returned by \`grade_site\` contains five predictable fields so the agent can locate and patch the right file quickly.

- **\`id\`:** Stable machine identifier such as \`security-missing-hsts-header\`.
- **\`category\`:** One of \`seo\`, \`security\`, \`performance\`, \`aiReadiness\`, or \`structure\`.
- **\`severity\`:** Ranked as \`critical\`, \`important\`, or \`optional\`.
- **\`affectedPage\`:** Exact URL where the check failed.
- **\`suggestedFix\`:** Plain-English description of the required code or header change.

When the agent needs framework-specific code, it passes \`id\` to \`get_issue_fix\`. That response includes exact Express, Next.js, Vercel, or Netlify configuration examples plus a \`curl\` check command.

## How do you configure an API key for higher limits?

Anonymous MCP calls share the public limit of 5 scans per 10 minutes per IP. Adding a free API key raises that limit to 30 scans per 10 minutes.

For local stdio MCP, pass \`VIBE2A_API_KEY\` in your environment:

\`\`\`bash
claude mcp add vibe2a -e VIBE2A_API_KEY=your_key_here -- npx -y vibe2a mcp
\`\`\`

For the remote HTTP endpoint, send \`Authorization: Bearer <key>\` or \`x-api-key: <key>\` on every POST request. You can create a free API key at https://trifused.com/signup.

## What edge cases should agent workflows handle?

Keep three practical rules in mind when running automated grade-and-fix loops.

1. **Always deploy before regrading:** Vibe2A scans your live public URL, not local uncommitted files. Ask the agent to wait until your deploy completes before calling \`grade_site\` again.
2. **Use \`forceRefresh: true\` after edits:** Without \`forceRefresh\`, a second scan within 10 minutes returns the cached pre-fix report.
3. **Never scan \`localhost\`:** Local URLs and private network IPs are rejected with \`BLOCKED_URL\`. Push to a public preview URL on Replit, Vercel, Netlify, or Cloudflare Pages first.

## How do you verify MCP connectivity from the terminal?

Before debugging an agent prompt, test the underlying server directly from your shell. Both local stdio and remote HTTP transports respond to standard JSON-RPC calls.

1. Run \`npx -y vibe2a --version\` to confirm Node 18+ can resolve and execute the package cleanly.
2. Run \`curl -s https://vibe2a.com/api/mcp\` to inspect the remote HTTP discovery metadata and confirm your network allows outbound HTTPS requests.
3. Run \`npx -y vibe2a grade https://yourdomain.com\` once to verify your target domain is publicly reachable and returns HTML.
4. Inside Claude Code, run \`/mcp\` to confirm the \`vibe2a\` server shows a green connected status and lists \`grade_site\` and \`get_issue_fix\`.

If you run inside a corporate proxy or strict firewall, set \`HTTPS_PROXY\` in your shell environment before launching Claude Code. Both \`vibe2a mcp\` and the CLI inherit standard Node network settings automatically.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Grade any site in 30 seconds and learn the scoring scale.
- [CLI Command Reference](/docs/cli) — Run \`npx vibe2a\` manually in terminals or scripts.
- [Public API Reference](/docs/api) — Inspect the exact JSON schema returned by \`/api/v1/grade\`.
- [Platform Guides](/docs/platforms) — Deploy and regrade workflows for Replit, Vercel, Netlify, and Cloudflare.
- [Troubleshooting](/docs/troubleshooting) — Fix unreachable URLs, JS-only pages, and rate limits.

## Primary references

- [Model Context Protocol Specification](https://modelcontextprotocol.io/specification) — Official protocol standard for MCP tools, stdio, and Streamable HTTP transports.
- [Anthropic Claude Code MCP Documentation](https://docs.anthropic.com/en/docs/claude-code/mcp) — Official guide for registering and managing MCP servers in Claude Code.
- [JSON-RPC 2.0 Specification](https://www.jsonrpc.org/specification) — Wire format used by \`initialize\`, \`tools/list\`, and \`tools/call\` requests.
`,
  },
  {
    slug: "cli",
    title: "CLI Command Reference — Vibe2A Docs",
    navTitle: "CLI Reference",
    description:
      "Complete command, flag, JSON output, environment variable, and exit code reference for the vibe2a npm CLI package.",
    markdown: `# Vibe2A CLI Command Reference

The Vibe2A CLI is a zero-dependency npm command-line tool (\`npx vibe2a\`). It grades live websites from any terminal or CI pipeline and runs a local stdio MCP server.

## What commands does the Vibe2A CLI support?

The CLI exposes two subcommands: \`grade\` for website audits and \`mcp\` for AI coding agent integration.

- **\`npx vibe2a grade <url> [options]\`** — Scans a live public HTTP or HTTPS website URL and prints a scorecard or JSON payload.
- **\`npx vibe2a mcp [options]\`** — Starts the local stdio Model Context Protocol server exposing \`grade_site\` and \`get_issue_fix\`.

You can pass a bare domain such as \`example.com\` or a full URL such as \`https://example.com/pricing\`. When you omit the scheme, the CLI prefixes \`https://\` automatically.

Requires Node.js 18 or newer because it uses native \`fetch\` with zero third-party runtime dependencies.

## What CLI flags and options are available?

Every option works with \`vibe2a grade\`, and authentication or endpoint flags also apply to \`vibe2a mcp\`.

### Core scan flags

- **\`--json\`** — Prints the raw machine-readable JSON response to \`stdout\` instead of the formatted summary.
- **\`--fail-under <0-100>\`** — Exits with status code \`1\` when \`overallScore\` is strictly below your integer threshold.
- **\`--refresh\`** — Bypasses the 10-minute server cache and runs a fresh live crawl of the target URL.

### Authentication and help flags

- **\`--api-key <key>\`** — Authenticates with a Vibe2A or TriFused API key (overrides \`VIBE2A_API_KEY\`).
- **\`--api-url <url>\`** — Overrides the grading API base URL (defaults to \`https://vibe2a.com\`).
- **\`-h, --help\`** — Prints command usage, flags, and exit codes.
- **\`-v, --version\`** — Prints the installed \`vibe2a\` package version.

## What exit codes does Vibe2A return in scripts and CI?

The CLI uses three deterministic exit codes so shell scripts and CI runners can distinguish score failures from network errors.

- **\`0\` (Success):** The scan completed cleanly and met \`--fail-under\` when specified.
- **\`1\` (Threshold missed):** The scan completed cleanly, but \`overallScore\` fell below your \`--fail-under\` target.
- **\`2\` (Execution error):** Invalid arguments, blocked URL, rate limit (\`429\`), unreachable host (\`502\`), or timeout (\`504\`).

Checking \`$?\` in bash lets you fail builds on real regressions (exit code \`1\`) while alerting separately on transient network errors (exit code \`2\`).

## How do you use Vibe2A CLI in common terminal workflows?

Combine \`--json\`, \`--fail-under\`, and \`--refresh\` to fit local checks, pre-launch reviews, and automated pipelines.

\`\`\`bash
# Human-readable report in your terminal
npx vibe2a grade example.com

# Gate a production deploy on a minimum score of 85
npx vibe2a grade https://example.com --fail-under 85

# Force a fresh scan right after pushing header fixes
npx vibe2a grade https://example.com --refresh --fail-under 85

# Parse category scores in bash with jq
npx vibe2a grade https://example.com --json | jq '.categoryScores'

# Extract only critical and important issue IDs
npx vibe2a grade https://example.com --json | jq '.issues[] | select(.severity != "optional") | .id'
\`\`\`

When \`--json\` is enabled, diagnostic error messages still print to \`stderr\`. That keeps \`stdout\` clean for pipes into \`jq\` or log files.

## What environment variables does the CLI read?

Use environment variables in CI or local shells so you never hardcode keys inside scripts or commits.

- **\`VIBE2A_API_KEY\`:** Default API key sent via \`Authorization: Bearer <key>\`. Overridden by \`--api-key\`.
- **\`VIBE2A_API_URL\`:** Custom API host override. Overridden by \`--api-url\`.

Anonymous scans support 5 requests per 10 minutes per IP. Setting \`VIBE2A_API_KEY\` with a free key from https://trifused.com/signup increases the quota to 30 scans per 10 minutes.

## Should you install vibe2a globally or run it with npx?

Use \`npx vibe2a\` for occasional checks and CI pipelines so you always run the current release without managing global state.

If you run scans many times per day, install it globally to skip the npm registry check:

\`\`\`bash
npm install -g vibe2a
vibe2a grade example.com
\`\`\`

The CLI entrypoint resolves symlinks safely, so global npm binaries, pnpm global installs, and local \`node_modules/.bin/vibe2a\` links all work identically.

## How do you troubleshoot CLI failures?

Most exit code \`2\` errors trace back to private URLs, slow origin servers, or rate limits.

- Confirm your URL returns HTTP 200 publicly with \`curl -I https://yourdomain.com\`.
- Drop \`--refresh\` when re-testing the same URL within 10 minutes if you hit \`429 RATE_LIMITED\`.
- Check our [Troubleshooting guide](/docs/troubleshooting) for detailed steps on \`URL_UNREACHABLE\`, \`TIMEOUT\`, and \`BLOCKED_URL\`.

## How do you audit multiple URLs in a single shell script?

Loop over a list of key landing pages or documentation URLs and track failures with a non-zero exit status. Keep a short pause between uncached URLs if you run without an API key.

\`\`\`bash
for url in "https://yourdomain.com" "https://yourdomain.com/pricing" "https://yourdomain.com/docs"; do
  npx -y vibe2a grade "$url" --fail-under 80 || exit 1
done
\`\`\`

For larger site inventories, pass \`--api-key\` (or export \`VIBE2A_API_KEY\`) so your script uses the 30-scans-per-10-minutes tier. Pair \`--json\` with \`jq\` to write a timestamped CSV or JSON artifact for release sign-off.

Each scan returns a permanent \`reportUrl\` field. Logging that link alongside the Git commit SHA lets engineers open the exact visual report card weeks later without re-running the audit.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Run your first scan and understand letter grades.
- [Claude Code & MCP Setup](/docs/claude-code) — Use \`vibe2a mcp\` inside Claude Code.
- [Public API Reference](/docs/api) — Inspect the full JSON output schema produced by \`--json\`.
- [GitHub Action Guide](/docs/github-action) — Automate CLI grading on every pull request.
- [Free Website Grader](/grader) — Run an interactive scan directly in your browser.

## Primary references

- [Node.js Global Fetch Documentation](https://nodejs.org/api/globals.html#fetch) — Native HTTP client used by the zero-dependency \`vibe2a\` CLI.
- [npm CLI Documentation: npx](https://docs.npmjs.com/cli/v10/commands/npx) — Official specification for executing npm package binaries on demand.
`,
  },
  {
    slug: "api",
    title: "Public Grading API Reference",
    navTitle: "API Reference",
    description:
      "Endpoint, request parameters, JSON response schema, error codes, and rate limits for the public Vibe2A grading API.",
    markdown: `# Vibe2A Public Grading API Reference

The Vibe2A Public Grading API is an HTTP endpoint (\`GET\` and \`POST https://vibe2a.com/api/v1/grade\`). It scans any public URL and returns category scores, a shareable report URL, and prioritized fixes in JSON.

## How do you call the Vibe2A grading endpoint?

Send either a \`GET\` request with a \`url\` query parameter or a \`POST\` request with a JSON body. Both methods return the exact same JSON structure.

\`\`\`bash
# GET request
curl "https://vibe2a.com/api/v1/grade?url=https://example.com"

# POST request
curl -X POST https://vibe2a.com/api/v1/grade \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com","forceRefresh":false}'

# Authenticated POST with API key
curl -X POST https://vibe2a.com/api/v1/grade \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -d '{"url":"https://example.com","forceRefresh":true}'
\`\`\`

You can also pass \`x-api-key: YOUR_API_KEY\` instead of the \`Authorization\` header.

## What request parameters does /api/v1/grade accept?

The endpoint accepts two parameters so integrations stay simple and predictable.

- **\`url\` (string, required):** Public HTTP or HTTPS URL or bare domain such as \`example.com\`. Private IPs, loopback hosts, and non-HTTP schemes are rejected.
- **\`forceRefresh\` or \`refresh\` (boolean, optional, default \`false\`):** When \`true\`, bypasses the 10-minute result cache and runs a fresh live scan. On \`GET\`, pass \`&refresh=true\` or \`&forceRefresh=true\`.

## What does the JSON response schema look like?

Every successful scan returns HTTP \`200\` with \`Content-Type: application/json\` and the fields shown below.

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

### Key response fields explained

- **\`grade\` and \`overallScore\`:** Letter grade (\`A\` through \`F\`) and integer score from \`0\` to \`100\`.
- **\`cached\`:** \`true\` when served from the 10-minute cache, \`false\` when freshly crawled.
- **\`reportUrl\`:** Public permalink to the full visual report card on \`vibe2a.com\`.
- **\`categoryScores\`:** Individual 0–100 scores for \`seo\`, \`security\`, \`performance\`, \`aiReadiness\`, and \`structure\`.
- **\`issues\`:** Ordered list of failed checks sorted by severity (\`critical\`, \`important\`, \`optional\`).

## What are the API rate limits and authentication tiers?

Rate limits use a sliding 10-minute window and scale up automatically when you pass an API key.

- **Anonymous (no key):** 5 scans per 10 minutes per IP address.
- **Free API key:** 30 scans per 10 minutes per key. Create one free at https://trifused.com/signup.
- **Paid TriFused tiers:** Higher burst and monthly quotas for agencies and continuous monitoring.

When a limit is exceeded, the API responds with HTTP \`429\` and a JSON body containing \`retryAfter\` (seconds until the next slot opens). Cached hits still respect the endpoint guard, so avoid tight polling loops.

## What error codes should API clients handle?

All error responses return \`"success": false\`, a machine-readable \`code\`, and a plain-English \`error\` message.

- **\`400 INVALID_URL\`:** Missing or malformed \`url\` parameter.
- **\`400 BLOCKED_URL\`:** Target resolves to \`localhost\`, a private RFC 1918 IP, or a blocked metadata endpoint.
- **\`429 RATE_LIMITED\`:** Window quota exceeded — wait \`retryAfter\` seconds or pass an API key.
- **\`502 URL_UNREACHABLE\`:** Target server refused connection, failed TLS handshake, or returned an error status.
- **\`504 TIMEOUT\`:** Target page did not respond within the scan budget.

## How do you integrate the API in Node.js or Python?

Use standard \`fetch\` in Node 18+ without installing an SDK:

\`\`\`javascript
const response = await fetch("https://vibe2a.com/api/v1/grade", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: \`Bearer \${process.env.VIBE2A_API_KEY}\`,
  },
  body: JSON.stringify({ url: "https://example.com", forceRefresh: false }),
});
const report = await response.json();
if (!response.ok) throw new Error(\`\${report.code}: \${report.error}\`);
console.log(report.grade, report.overallScore, report.reportUrl);
\`\`\`

Prefer a ready-made terminal wrapper or CI gate? Use the [Vibe2A CLI Reference](/docs/cli) or [GitHub Action Guide](/docs/github-action) instead of writing boilerplate HTTP code.

## How should production clients handle caching and retries?

Respect the 10-minute server cache and backoff headers so your integration stays fast and never trips rate limits.

1. **Keep \`forceRefresh: false\` by default:** Reading cached responses returns in milliseconds and preserves quota for dashboards and monitors.
2. **Use \`forceRefresh: true\` only after deploys:** Trigger a fresh crawl once a CI deployment confirms the new release is live.
3. **Honor \`retryAfter\` on HTTP 429:** Pause for the exact number of seconds returned in \`retryAfter\` before retrying once.
4. **Do not retry HTTP 400 errors:** Validate that user-supplied URLs start with \`http://\` or \`https://\` instead of retrying permanent input errors.
5. **Handle 502 and 504 gracefully:** Surface the \`error\` field to users and allow a manual retry rather than polling in a tight loop.

## What security and privacy guarantees apply to API scans?

The Vibe2A grading service only fetches publicly accessible resources over HTTP and HTTPS. It follows up to five redirects and validates every resolved IP address against private network ranges before connecting.

Scan requests never send cookies, session tokens, or custom authentication headers to your target site. That mirrors what anonymous search engines and AI crawlers see when they index your public pages.

Every scan creates a read-only shareable report link (\`reportUrl\`) containing only public metadata, header observations, and issue recommendations. Avoid passing sensitive query strings or private tokens inside the \`url\` parameter.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Overview of grading, scoring weights, and fast wins.
- [CLI Command Reference](/docs/cli) — Call this API from any terminal with \`npx vibe2a\`.
- [Report Guide](/docs/report-guide) — Understand every check behind \`categoryScores\` and \`issues\`.
- [Claude Code & MCP Setup](/docs/claude-code) — Expose grading as MCP tools over stdio or HTTP.
- [Troubleshooting](/docs/troubleshooting) — Resolve \`URL_UNREACHABLE\`, \`TIMEOUT\`, and \`RATE_LIMITED\` errors.

## Primary references

- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) — IETF specification for HTTP methods, status codes, and caching headers.
- [MDN Web Docs: HTTP Response Status Codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status) — Standard reference for \`200\`, \`400\`, \`429\`, \`502\`, and \`504\` responses.
- [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) — Security guidelines behind private-IP and loopback blocking.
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

## How does Vibe2A weight each scoring category?

Your overall 0–100 score is a weighted average of five independent category scores. Each category reflects a distinct failure mode for modern search engines, browsers, and AI agents.

- **AI Readiness (25%):** Can ChatGPT, Claude, and Perplexity read, cite, and understand your page without executing JavaScript?
- **SEO (20%):** Are titles, descriptions, canonicals, Open Graph tags, and crawl directives properly configured?
- **Security (20%):** Does the server enforce HTTPS and modern browser defense headers?
- **Structure & Accessibility (20%):** Does the DOM use clean heading hierarchy, semantic landmarks, and descriptive alt text?
- **Performance (15%):** Is the HTML payload lean, compressed, and free of avoidable render-blocking bloat?

Every failed check is assigned a severity: \`critical\` (major blocker), \`important\` (meaningful score and trust impact), or \`optional\` (polish opportunity).

## What does the SEO category check?

The SEO category inspects the metadata and indexability signals in your raw server HTML response.

- **Page title (\`<title>\`):** Present, unique, and between 30 and 60 characters so search results do not truncate it.
- **Meta description:** Present and between 110 and 160 characters summarizing what the page delivers.
- **Single \`<h1>\`:** Exactly one primary heading matching the page subject.
- **Canonical URL:** A self-referencing \`<link rel="canonical" href="...">\` tag to prevent duplicate-URL dilution.
- **Open Graph & Twitter Cards:** \`og:title\`, \`og:description\`, \`og:image\`, and \`twitter:card\` so shared links render previews.
- **Sitemap & robots.txt:** Valid \`/robots.txt\` and \`/sitemap.xml\` files at the domain root.

**Fast win:** Put your title, meta description, canonical link, and Open Graph tags directly in the server-rendered \`<head>\` rather than injecting them after client-side JavaScript loads.

## What does the Security category check?

The Security category inspects your TLS transport and HTTP response headers for baseline web hardening.

- **HTTPS transport:** Redirects plain HTTP to HTTPS with a valid certificate.
- **Strict-Transport-Security (HSTS):** Instructs browsers to connect only over HTTPS (for example \`max-age=31536000; includeSubDomains\`).
- **Content-Security-Policy (CSP):** Restricts script, style, image, and frame origins to reduce XSS exposure.
- **Clickjacking defense:** Sets \`X-Frame-Options: DENY\` (or \`SAMEORIGIN\`) or CSP \`frame-ancestors\`.
- **MIME sniffing protection:** Sets \`X-Content-Type-Options: nosniff\`.
- **Security contact:** Optional \`/.well-known/security.txt\` file for responsible disclosure.

**Fast win:** Configure these four response headers once at your reverse proxy, Node server, or CDN edge. See copy-paste config files in our [Platform Guides](/docs/platforms).

## What does the Performance category check?

The Performance category measures how efficiently your initial document and assets reach the browser.

- **HTML document size:** Flags oversized HTML payloads bloated with inline scripts or huge serialized JSON blobs.
- **Compression:** Checks for gzip or Brotli response compression.
- **Asset minification:** Confirms JavaScript and CSS bundles are minified in production.
- **Render-blocking resources:** Flags synchronous scripts in \`<head>\` that delay first paint.

**Fast win:** Defer non-critical scripts with \`defer\` or \`type="module"\`, enable Brotli/gzip compression, and keep production bundles minified.

## What does the AI Readiness category check?

The AI Readiness category tests whether LLM crawlers and answer engines can extract accurate facts from your site without running a headless browser.

- **Plain HTML without JavaScript:** Verifies meaningful headings and body copy exist in the raw HTML response. Empty \`<div id="root"></div>\` shells score poorly.
- **Schema.org JSON-LD:** Checks for valid \`<script type="application/ld+json">\` blocks (\`Organization\`, \`WebPage\`, \`Article\`, or \`WebApplication\`).
- **\`/llms.txt\` file:** Looks for a root Markdown summary explaining your product and linking key documentation URLs.
- **AI crawler access in \`/robots.txt\`:** Parses RFC 9309 rules to confirm \`GPTBot\`, \`ClaudeBot\`, and \`PerplexityBot\` are not accidentally blocked.
- **Optional MCP signals:** Detects \`/.well-known/mcp\` or \`/api/mcp\` when present (never penalized when absent).

**Fast win:** Server-render or prerender semantic HTML inside \`#root\`, publish \`/llms.txt\`, and add valid JSON-LD in \`<head>\`.

## What does Structure & Accessibility check?

The Structure category checks whether humans, screen readers, and parsers can navigate your document outline cleanly.

- **Heading hierarchy:** One \`<h1>\` followed by logical \`<h2>\` and \`<h3>\` sections without skipped levels.
- **Semantic landmarks:** Uses \`<header>\`, \`<nav>\`, \`<main>\`, and \`<footer>\` elements.
- **Image alt attributes:** Every content \`<img>\` includes descriptive \`alt\` text (decorative images use \`alt=""\`).
- **Mobile viewport:** Includes \`<meta name="viewport" content="width=device-width, initial-scale=1">\`.

## How do you re-verify fixes after editing your site?

Deploy your changes to your live host, then run \`npx vibe2a grade yourdomain.com --refresh\` or scan again on the [Free Website Grader](/grader). Every fixed check disappears from \`issues\` immediately and raises its category score.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Run your first scan in 30 seconds.
- [CLI Command Reference](/docs/cli) — Filter issues by severity using \`--json\`.
- [Public API Reference](/docs/api) — Read the exact \`categoryScores\` and \`issues\` schema.
- [Platform Guides](/docs/platforms) — Apply header and metadata fixes on Replit, Vercel, Netlify, and Cloudflare.
- [Troubleshooting](/docs/troubleshooting) — Diagnose JS-only pages and blocked crawlers.

## Primary references

- [MDN Web Docs: Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP) — Official specification guide for configuring browser XSS defenses.
- [W3C Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) — International standard for semantic landmarks, heading structure, and alt text.
- [Schema.org Getting Started](https://schema.org/docs/gs.html) — Official structured data vocabulary for JSON-LD markup.
`,
  },
  {
    slug: "github-action",
    title: "GitHub Action Guide — Vibe2A Docs",
    navTitle: "GitHub Action",
    description:
      "Run Vibe2A automatically on every pull request or deployment, comment the scorecard on PRs, and gate merges with fail-under.",
    markdown: `# Vibe2A GitHub Action Guide

The Vibe2A GitHub Action is a CI workflow step for GitHub repositories. It grades preview or production URLs on pull requests, posts an updating scorecard comment, and optionally fails checks below your target score.

## How do you add Vibe2A to a GitHub Actions workflow?

Create \`.github/workflows/vibe2a.yml\` in your repository and point \`url\` at your live or preview deployment. The action uses zero-dependency Node 20 ESM so startup takes seconds.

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

Granting \`pull-requests: write\` allows the action to post and update a scorecard comment on each pull request. If you only want build-log gating without PR comments, omit \`pull-requests: write\`.

## What inputs and outputs does the Vibe2A Action support?

Configure the action through four clear inputs inside the \`with:\` block.

- **\`url\` (required):** Public HTTP or HTTPS URL to grade. Works with production domains or preview URLs from Vercel, Netlify, and Cloudflare Pages.
- **\`fail-under\` (optional):** Integer between \`0\` and \`100\`. Fails the workflow step when \`overallScore\` is strictly below this threshold.
- **\`refresh\` (optional, default \`true\` in CI):** Forces a fresh scan instead of reusing the 10-minute cache after a new deployment.
- **\`api-key\` (optional):** Your Vibe2A/TriFused API key stored in GitHub Actions Secrets as \`VIBE2A_API_KEY\`.

The step prints a summary table to the GitHub Actions job summary and exports \`grade\`, \`overall-score\`, and \`report-url\` outputs for downstream steps.

## How do you gate merges with a pass threshold?

Set \`fail-under\` to your team's minimum acceptable score, such as \`80\` or \`85\`.

When a pull request drops below \`fail-under\`, the action marks the check red with a clear failure reason. It still posts the full PR scorecard comment so the author sees exactly which headers, meta tags, or AI readiness checks regressed.

Re-running the workflow updates the single existing Vibe2A comment on the pull request. It never spams duplicate comments across commits.

## How do you grade dynamic preview URLs after deploy?

Trigger Vibe2A inside a \`deployment_status\` workflow so it runs automatically once your host publishes the preview link.

\`\`\`yaml
name: Vibe2A Preview Grade

on:
  deployment_status:

permissions:
  contents: read
  pull-requests: write

jobs:
  grade-preview:
    if: github.event.deployment_status.state == 'success'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Grade preview deployment
        uses: ./.github/actions/vibe2a
        with:
          url: \${{ github.event.deployment_status.target_url }}
          fail-under: "80"
          api-key: \${{ secrets.VIBE2A_API_KEY }}
\`\`\`

Make sure preview deployments are publicly reachable without a login wall. Password-protected preview URLs return HTTP \`401\` or \`403\` and cannot be graded anonymously.

## How do you run Vibe2A in CI without the custom action?

Any CI platform (GitLab CI, CircleCI, Buildkite, or plain GitHub Actions) can call the CLI directly in one shell step.

\`\`\`yaml
- name: Grade site with Vibe2A CLI
  env:
    VIBE2A_API_KEY: \${{ secrets.VIBE2A_API_KEY }}
  run: npx -y vibe2a grade https://yourdomain.com --refresh --fail-under 85
\`\`\`

The CLI exits with code \`0\` on pass, \`1\` on score below threshold, and \`2\` on network or API error. See the [CLI Command Reference](/docs/cli) for all flags and JSON piping examples.

## Why should you add VIBE2A_API_KEY in CI?

Shared GitHub Actions runners rotate across common IP ranges. Anonymous requests share the 5-scans-per-10-minutes IP quota, which busy teams can exhaust quickly.

Adding a free \`VIBE2A_API_KEY\` secret from https://trifused.com/signup gives your repository its own dedicated 30-scans-per-10-minutes quota.

## How do you store the API key safely in GitHub?

Never commit your Vibe2A API key into \`.github/workflows/vibe2a.yml\` or any tracked source file. Store it as an encrypted repository or organization secret.

1. Open your GitHub repository and navigate to **Settings → Secrets and variables → Actions**.
2. Click **New repository secret**.
3. Set the name to \`VIBE2A_API_KEY\` and paste your key from the TriFused portal.
4. Reference it in your workflow as \`\${{ secrets.VIBE2A_API_KEY }}\`.

For pull requests opened from external forks, GitHub intentionally withholds repository secrets for security. If your project accepts public fork PRs, run the grading job on \`push\` to \`main\` or inside a \`deployment_status\` workflow instead of \`pull_request\`.

## What pass threshold should your team start with?

Choose a baseline threshold that matches your current live score, then raise it as you close open findings.

- **Starting out (70–75):** Catches broken HTTPS, missing titles, and major crawl blockers without stalling active feature branches.
- **Production standard (80–85):** Enforces baseline security headers, clean metadata, and plain-HTML AI readability on every release.
- **High-bar marketing & docs (90+):** Keeps SEO, security hardening, performance, structure, and AI discoverability consistently in the A range.

If a check fails unexpectedly in CI, open the \`reportUrl\` printed in the job summary or PR comment. Every failed item includes its exact \`suggestedFix\` so the author can patch the regression in the same branch and push again.

## How do you grade multiple routes in one workflow?

Use a GitHub Actions strategy matrix when your site has distinct templates such as a marketing homepage, a pricing page, and a documentation index.

\`\`\`yaml
strategy:
  fail-fast: false
  matrix:
    url:
      - https://yourdomain.com
      - https://yourdomain.com/grader
      - https://yourdomain.com/docs
\`\`\`

Setting \`fail-fast: false\` ensures every route finishes grading even if one URL drops below \`fail-under\`. That gives your team a complete scorecard in a single CI run.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Learn how overall grades and category weights work.
- [CLI Command Reference](/docs/cli) — Flags, exit codes, and \`--json\` output for custom CI scripts.
- [Public API Reference](/docs/api) — Call \`/api/v1/grade\` directly from custom webhooks.
- [Platform Guides](/docs/platforms) — Deploy and header recipes for Replit, Vercel, Netlify, and Cloudflare.
- [Troubleshooting](/docs/troubleshooting) — Fix \`429 RATE_LIMITED\` or \`URL_UNREACHABLE\` in CI runs.

## Primary references

- [GitHub Docs: Workflow Syntax for GitHub Actions](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions) — Official reference for triggers, permissions, and matrix jobs.
- [GitHub Docs: Using Secrets in GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions) — Best practices for storing \`VIBE2A_API_KEY\` securely.
- [Node.js Global Fetch API](https://nodejs.org/api/globals.html#fetch) — Native Node 20 runtime HTTP client powering the zero-dependency action.
`,
  },
  {
    slug: "platforms",
    title: "Replit, Vercel & Netlify Guides",
    navTitle: "Platform Guides",
    description:
      "Step-by-step deploy, grade, fix, and redeploy guides for checking your live website on Replit, Vercel, Netlify, and Cloudflare Pages.",
    markdown: `# Platform How-To Guides

Vibe2A platform guides are step-by-step deploy, grade, fix, and redeploy checklists for hosting providers including Replit, Vercel, Netlify, and Cloudflare Pages. Every host follows the same fast loop: deploy, grade, fix, redeploy, and regrade.

## How do you check and fix a Replit site before launch?

Publish your Replit app first so it has a live public URL, then run Vibe2A against that published domain. Development preview URLs may sleep or block anonymous crawlers.

1. Click **Publish** in Replit to deploy your production URL (for example \`https://your-app.replit.app\` or your custom domain).
2. Run \`npx vibe2a grade https://your-app.replit.app --fail-under 80\`.
3. Add security headers in your Node/Express server middleware (\`Strict-Transport-Security\`, \`Content-Security-Policy\`, \`X-Frame-Options: DENY\`, \`X-Content-Type-Options: nosniff\`).
4. Place \`llms.txt\`, \`robots.txt\`, and \`sitemap.xml\` in your \`public/\` directory and confirm unknown routes return HTTP \`404\`.
5. Ensure your server injects semantic plain HTML inside \`#root\` for crawlers if you run a client-side React SPA.
6. Republish and verify with \`npx vibe2a grade https://your-app.replit.app --refresh\`.

## How do you configure headers and AI files on Vercel?

Deploy a production or public preview URL on Vercel, then add security headers in \`vercel.json\` and discovery files in \`public/\`.

1. Deploy your branch and copy the live \`*.vercel.app\` or custom domain URL.
2. Run \`npx vibe2a grade https://your-project.vercel.app\`.
3. Add response headers in \`vercel.json\` at the repository root:

\`\`\`json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Content-Security-Policy", "value": "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'" }
      ]
    }
  ]
}
\`\`\`

4. Put \`llms.txt\`, \`robots.txt\`, and \`sitemap.xml\` inside \`public/\`.
5. Push your commit, wait for Vercel to finish building, and regrade with \`--refresh\`.

Note: Disable Vercel Deployment Protection on preview URLs if you grade previews from CI with the [Vibe2A GitHub Action](/docs/github-action).

## How do you configure headers and AI files on Netlify?

Netlify applies response headers from \`public/_headers\` (or \`netlify.toml\`) without writing server code.

1. Publish your site on Netlify and run \`npx vibe2a grade https://your-site.netlify.app\`.
2. Create \`public/_headers\` with baseline security headers:

\`\`\`text
/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Content-Security-Policy: default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'
\`\`\`

3. Add \`public/llms.txt\`, \`public/robots.txt\`, and \`public/sitemap.xml\`.
4. Confirm your \`_redirects\` file does not return HTTP \`200\` for nonexistent paths unless they are real SPA routes.
5. Redeploy and regrade with \`npx vibe2a grade https://your-site.netlify.app --refresh\`.

## How do you check and fix a Cloudflare Pages site?

Cloudflare Pages also supports a root \`_headers\` file, and you should verify that bot rules do not challenge AI crawlers.

1. Deploy to \`*.pages.dev\` or your custom domain and run \`npx vibe2a grade https://your-site.pages.dev\`.
2. Add security headers in \`public/_headers\` using the same syntax shown for Netlify above.
3. In the Cloudflare dashboard under **Security → Bots**, check that AI crawler blocking does not contradict your \`robots.txt\` policy if you want ChatGPT, Claude, and Perplexity to cite your site.
4. Confirm \`Vibe2A/1.0\` is not challenged by a managed CAPTCHA rule.
5. Redeploy and run \`npx vibe2a grade https://your-site.pages.dev --fail-under 85 --refresh\`.

## What checks fail most often across all hosting platforms?

Across all four hosts, the same three gaps account for most sub-85 first scans.

- **Missing CSP and HSTS headers:** Static hosts rarely enable strict Content-Security-Policy by default.
- **JavaScript-only SPA shells:** Client-rendered apps serve an empty \`<div id="root"></div>\` until JS runs, hurting AI Readiness.
- **Missing \`/llms.txt\` and JSON-LD:** Adding both takes under five minutes and makes your product immediately machine-readable.

Check the [Vibe2A Report Guide](/docs/report-guide) for exact remediation details on every check.

## How do you verify headers and plain HTML from your terminal?

Before re-running a Vibe2A scan, run two quick \`curl\` checks against your live domain. They take two seconds and confirm your host actually deployed the new configuration.

1. **Inspect response headers:** Run \`curl -I https://yourdomain.com\` and confirm \`strict-transport-security\`, \`content-security-policy\`, \`x-frame-options\`, and \`x-content-type-options: nosniff\` appear in the output.
2. **Inspect unknown URLs:** Run \`curl -I https://yourdomain.com/nonexistent-check-404\` and confirm your host returns HTTP \`404\`, not HTTP \`200\` with your app shell.
3. **Inspect plain HTML:** Run \`curl -s https://yourdomain.com | grep -i "<h1"\` to verify your primary heading exists without running JavaScript.
4. **Inspect AI discovery files:** Run \`curl -I https://yourdomain.com/llms.txt\` and \`curl -I https://yourdomain.com/robots.txt\` to confirm both return HTTP \`200\` with \`text/plain\`.

## How should custom domains and www redirects behave?

Pick one canonical host (either \`https://yourdomain.com\` or \`https://www.yourdomain.com\`) and issue a permanent \`301\` redirect from the alternate host.

Avoid redirect chains that hop from \`http://\` to \`https://www.\` and then to \`https://\` apex. A single direct \`301\` hop improves load speed, preserves link equity, and keeps canonical URLs consistent across search engines and AI crawlers.

Verify your redirect path with \`curl -IL https://www.yourdomain.com\` and confirm it reaches HTTP \`200\` in one hop. Consistent canonical hosts also prevent split search equity across duplicate domain variants.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Run your first scan and read letter grades.
- [Report Guide](/docs/report-guide) — Detailed explanations for SEO, Security, Performance, Structure, and AI Readiness.
- [GitHub Action Guide](/docs/github-action) — Automate grading on every pull request.
- [Claude Code & MCP Setup](/docs/claude-code) — Let Claude Code apply host config patches automatically.
- [Troubleshooting](/docs/troubleshooting) — Fix unreachable deploys, CAPTCHA blocks, and rate limits.

## Primary references

- [Vercel Project Configuration: Headers](https://vercel.com/docs/projects/project-configuration#headers) — Official schema for setting response headers in \`vercel.json\`.
- [Netlify Docs: Custom Headers](https://docs.netlify.com/routing/headers/) — Reference for \`_headers\` and \`netlify.toml\` security header syntax.
- [Cloudflare Pages Docs: Headers](https://developers.cloudflare.com/pages/configuration/headers/) — Official guide for configuring edge response headers on Cloudflare Pages.
`,
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting — Vibe2A Docs",
    navTitle: "Troubleshooting",
    description:
      "Step-by-step fixes for unreachable sites, JavaScript-only pages, blocked AI crawlers, and rate limit errors in Vibe2A.",
    markdown: `# Troubleshooting Vibe2A

Vibe2A troubleshooting is a diagnostic reference for resolving unreachable URLs, JavaScript-only pages, blocked crawlers, and rate limit errors across the CLI, API, and MCP server.

## Why is Vibe2A reporting URL_UNREACHABLE or TIMEOUT?

Vibe2A returns \`502 URL_UNREACHABLE\` or \`504 TIMEOUT\` when the target server refuses connections, blocks the scanner, or takes too long to return HTML.

Check these four items in order:

1. **Confirm public access:** Run \`curl -i https://yourdomain.com\` from a clean terminal. Your server must return HTTP \`200\` with \`Content-Type: text/html\`.
2. **Check private or local URLs:** \`localhost\`, \`127.0.0.1\`, private RFC 1918 IPs, and internal staging hosts return \`400 BLOCKED_URL\` for SSRF protection. Deploy to a public preview URL first.
3. **Inspect login walls:** Vercel Deployment Protection, HTTP Basic Auth, and SSO gates return \`401\` or \`403\`. Disable auth on public marketing pages before grading.
4. **Check origin latency:** If your server takes more than 15 seconds to cold-start, warm the URL once and re-run \`npx vibe2a grade yourdomain.com --refresh\`.

## Why is my AI Readiness score low on a working React or Vue app?

A low AI Readiness score on a working app almost always means your server sends an empty \`<div id="root"></div>\` shell before JavaScript executes.

Many AI crawlers, LLM fetchers, and lightweight bots do not execute client-side JavaScript. When they fetch your URL, they only see an empty root element and a \`<noscript>\` warning.

**How to fix it:**

- Use SSR, static generation, or server-side HTML injection inside \`<div id="root">...</div>\`. React replaces that markup cleanly on hydration or mount.
- Publish \`/llms.txt\` at your domain root summarizing what your product does and linking key pages.
- Add valid Schema.org JSON-LD (\`Organization\`, \`WebPage\`, or \`Article\`) directly inside \`<head>\`.
- Verify what crawlers actually see by running \`curl -s https://yourdomain.com | grep -oE '<h1[^>]*>.*?</h1>'\`.

See the [Vibe2A Report Guide](/docs/report-guide) for the complete AI Readiness checklist.

## Why are crawlers or Vibe2A blocked by my firewall or robots.txt?

Overly strict \`/robots.txt\` rules or CDN bot-fight settings can block search engines, AI crawlers, and the Vibe2A scanner simultaneously.

- **Inspect \`/robots.txt\`:** Fetch \`https://yourdomain.com/robots.txt\` and confirm \`User-agent: *\`, \`GPTBot\`, \`ClaudeBot\`, and \`PerplexityBot\` are allowed on public routes.
- **Watch for named-group overrides:** Under RFC 9309, a crawler named in its own \`User-agent:\` block ignores the wildcard \`*\` block. Repeat your \`Allow: /\` and \`Disallow: /private/\` rules inside named crawler groups.
- **Check Cloudflare or WAF rules:** Ensure your firewall does not serve a JavaScript CAPTCHA challenge to \`Vibe2A/1.0\` or standard HTTP fetchers.

## How do you fix 429 RATE_LIMITED errors?

HTTP \`429 RATE_LIMITED\` means your IP address or API key reached its 10-minute scan quota.

- **Anonymous limit:** 5 scans per 10 minutes per IP address.
- **Free API key limit:** 30 scans per 10 minutes per key.

**Fast fixes:**

1. Read the \`retryAfter\` value (in seconds) in the error message and wait before retrying.
2. Omit \`--refresh\` when inspecting the same URL within 10 minutes so you read the cached report instead of forcing a fresh crawl.
3. Get a free API key at https://trifused.com/signup and pass it via \`VIBE2A_API_KEY\` or \`--api-key\`.

## Why did my score not change right after deploying fixes?

Two caches can temporarily serve your older page after a deploy: the Vibe2A 10-minute scan cache and your hosting CDN cache.

1. Confirm your live host serves the updated HTML or headers directly with \`curl -i https://yourdomain.com\`.
2. Run \`npx vibe2a grade https://yourdomain.com --refresh\` (or pass \`forceRefresh: true\` in the API or MCP tool) to bypass the 10-minute Vibe2A cache.
3. If \`curl -i\` still shows old headers, purge your CDN cache on Cloudflare, Netlify, or Vercel and retry.

## Where can you get help if an issue persists?

If a public URL still fails unexpectedly, email **support@trifused.com** with the target URL, the CLI or API error code, and the output of \`curl -I https://yourdomain.com\`. You can also visit our [Contact page](/contact).

## How do you diagnose redirect loops or TLS certificate errors?

Redirect loops and broken certificate chains both trigger \`502 URL_UNREACHABLE\` because the scanner refuses to follow insecure or infinite redirects.

1. Run \`curl -IL --max-redirs 5 https://yourdomain.com\` to see every redirect hop and status code.
2. Confirm your TLS certificate covers both the apex domain and \`www\` subdomain if both are live.
3. Check that your CDN SSL mode is set to **Full (Strict)** rather than **Flexible**, which commonly causes infinite HTTP-to-HTTPS redirect loops between Cloudflare and origin servers.
4. Verify your server does not redirect bots to a region-gated or cookie-required URL that fails when cookies are absent.

Once \`curl -IL\` resolves cleanly to HTTP \`200\` with \`Content-Type: text/html\`, run \`npx vibe2a grade https://yourdomain.com --refresh\` to confirm the scan succeeds.

## Related Vibe2A guides

- [Vibe2A Quick Start](/docs) — Basic commands and scoring overview.
- [CLI Command Reference](/docs/cli) — Exit codes, \`--refresh\`, and \`--api-key\` flags.
- [Public API Reference](/docs/api) — Complete list of HTTP status codes and JSON error fields.
- [Platform Guides](/docs/platforms) — Host-specific fixes for Replit, Vercel, Netlify, and Cloudflare Pages.
- [Free Website Grader](/grader) — Test your live URL directly in the browser.

## Primary references

- [RFC 9309: Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309) — Standard rules for named crawler groups and path matching in \`/robots.txt\`.
- [MDN Web Docs: 429 Too Many Requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/429) — HTTP specification for rate-limiting and retry backoff handling.
- [Cloudflare Docs: SSL/TLS Encryption Modes](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/) — Guidance on preventing Flexible-SSL redirect loops.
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
  const authorUrl = `${canonicalBase}/author/lawrence-billinghurst`;
  const fullTitle = `${page.title} | Vibe2A by TriFused`;
  const articleJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: fullTitle,
    description: page.description,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    image: VIBE2A_OG_IMAGE,
    author: {
      "@type": "Person",
      name: "Lawrence Billinghurst",
      url: authorUrl,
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

  const rawBodyHtml = markdownToPlainHtml(page.markdown).replaceAll('href="/docs/', `href="${docsBasePath}/`);
  const bylineAndDiagramHtml = `<p style="margin:6px 0 18px;font-size:0.875rem;color:#94a3b8;">Written by <a href="/author/lawrence-billinghurst" rel="author" style="color:#22d3ee;text-decoration:underline;">Lawrence Billinghurst</a> · Founder &amp; Principal Engineer, TriFused · Updated December 16, 2026</p>
<figure style="margin:0 0 24px;">
  <img src="/vibe2a-docs-workflow.svg" alt="${escapeHtml(`Vibe2A ${page.navTitle} workflow diagram showing deploy, grade via CLI/API/MCP/GitHub Action, 5-category scoring, and fix-and-regrade loop`)}" width="880" height="280" style="width:100%;height:auto;border-radius:12px;border:1px solid rgba(255,255,255,0.12);display:block;" />
  <figcaption style="margin-top:8px;font-size:0.8125rem;color:#94a3b8;">Vibe2A ${escapeHtml(page.navTitle)} — automated deploy, grade, 5-category scoring, and regrade loop.</figcaption>
</figure>`;
  const bodyHtml = rawBodyHtml.replace(
    /(<h1[^>]*>[\s\S]*?<\/h1>\s*<p[^>]*>[\s\S]*?<\/p>)/i,
    `$1\n${bylineAndDiagramHtml}`,
  );

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta property="og:title" content="${escapeHtml(fullTitle)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Vibe2A by TriFused" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${VIBE2A_OG_IMAGE}" />
    <meta property="og:image:secure_url" content="${VIBE2A_OG_IMAGE}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1536" />
    <meta property="og:image:height" content="1024" />
    <meta property="og:image:alt" content="Vibe2A by TriFused documentation" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${VIBE2A_OG_IMAGE}" />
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
          <a href="/about" style="color:#94a3b8;text-decoration:none;">About</a>
          <a href="/contact" style="color:#94a3b8;text-decoration:none;">Contact</a>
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
      Vibe2A by <a href="https://trifused.com" style="color:#22d3ee;text-decoration:none;">TriFused</a> · <a href="/about" style="color:#cbd5e1;text-decoration:none;">About</a> · <a href="/contact" style="color:#cbd5e1;text-decoration:none;">Contact</a> · <a href="${escapeHtml(mdUrl)}" style="color:#cbd5e1;text-decoration:none;">Markdown version</a> · <a href="/llms.txt" style="color:#cbd5e1;text-decoration:none;">llms.txt</a> · <a href="/privacy" style="color:#cbd5e1;text-decoration:none;">Privacy</a> · <a href="/terms" style="color:#cbd5e1;text-decoration:none;">Terms</a>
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

  const page = VIBE2A_DOCS_PAGES.find((item) => item.slug === slug);
  if (!page) return null;

  const canonicalBase = isVibeHost ? "https://vibe2a.com" : "https://trifused.com";

  if (isMarkdown) {
    const mdBody = page.markdown.replaceAll("](/docs/", `](${docsBasePath}/`);
    return {
      status: 200,
      contentType: "text/markdown; charset=utf-8",
      body: mdBody,
    };
  }

  return {
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: renderDocHtmlPage(page, { docsBasePath, canonicalBase }),
  };
}
