# TriFused & Vibe2A

Monorepo for **[TriFused](https://trifused.com)** (AI-native cybersecurity, cloud infrastructure, technical SEO, and AI growth engineering) and **[Vibe2A by TriFused](https://vibe2a.com)** (free website grader and AI readiness report card with CLI, MCP server, public API, plain-HTML/Markdown agent docs, and GitHub Action).

## Repository Layout

```text
artifacts/
  api-server/        Express 5 API server (public grading API, MCP endpoint, portal & billing APIs)
  trifused-web/      React + Vite web app & Node production server (trifused.com + vibe2a.com, plain-HTML/Markdown docs)
  vibe2a-explainer/  Vibe2A explainer animation artifact
  mockup-sandbox/    Component preview canvas server
lib/
  vibe2a-cli/        Publish-ready zero-dependency `vibe2a` npm CLI & local stdio MCP bridge
  db/                PostgreSQL + Drizzle ORM schema and database client
  api-spec/          OpenAPI specification and Orval codegen config
  api-client-react/  Generated React Query API client hooks
  api-zod/           Generated Zod request/response schemas
.github/
  actions/vibe2a/    Reusable Node 20 GitHub Action for PR scorecards and fail-under deploy gates
```

## Vibe2A for Developers & AI Coding Agents

### 1. CLI (`lib/vibe2a-cli`)

Grade any live website from the terminal with human-readable or JSON output and optional CI threshold gating:

```bash
# Human-readable summary
npx vibe2a grade example.com

# Machine-readable JSON with fail-under gate (exit code 1 if score < 80)
npx vibe2a grade https://example.com --fail-under 80 --json

# Force a fresh scan (bypass 10-minute cache)
npx vibe2a grade https://example.com --refresh
```

Exit codes: `0` = pass, `1` = score below `--fail-under`, `2` = invalid arguments, unreachable site, rate limit, or API error.

See [`lib/vibe2a-cli/README.md`](./lib/vibe2a-cli/README.md) for full CLI options.

### 2. Claude Code & MCP Server

Connect Vibe2A to Claude Code in one line:

```bash
claude mcp add vibe2a -- npx -y vibe2a mcp
```

Or connect any HTTP MCP client directly to `https://vibe2a.com/api/mcp` (discovery at `GET https://vibe2a.com/api/mcp` and `GET https://vibe2a.com/.well-known/mcp`).

Exposed MCP tools:
- `grade_site` — Grades a live URL and returns overall grade, category scores (`seo`, `security`, `performance`, `aiReadiness`, `structure`), shareable `reportUrl`, and structured `issues` with `suggestedFix`.
- `get_issue_fix` — Returns step-by-step fix instructions, code snippets, and verification commands for any `issueId` or topic.

### 3. Public Grading API

```bash
# GET
curl "https://vibe2a.com/api/v1/grade?url=https://example.com"

# POST
curl -X POST https://vibe2a.com/api/v1/grade \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","forceRefresh":false}'
```

- **Anonymous tier:** 5 scans per 10 minutes per IP.
- **API key tier:** 30 scans per 10 minutes (pass `Authorization: Bearer <key>` or `x-api-key: <key>`).

### 4. Plain-HTML & Markdown Agent Docs

All Vibe2A developer docs are served as zero-JavaScript plain HTML with matching `.md` endpoints:
- `https://vibe2a.com/docs` (`https://vibe2a.com/docs.md`) — Quick Start
- `https://vibe2a.com/docs/claude-code` (`.md`) — Claude Code & MCP Setup
- `https://vibe2a.com/docs/cli` (`.md`) — CLI Reference
- `https://vibe2a.com/docs/api` (`.md`) — Public API Reference
- `https://vibe2a.com/docs/report-guide` (`.md`) — Report & Category Guide
- `https://vibe2a.com/docs/github-action` (`.md`) — GitHub Action Guide
- `https://vibe2a.com/docs/platforms` (`.md`) — Replit, Vercel, Netlify & Cloudflare Pages Guides
- `https://vibe2a.com/docs/troubleshooting` (`.md`) — Troubleshooting
- `https://vibe2a.com/llms.txt` — Machine-readable overview for LLMs and AI agents

### 5. GitHub Action (`.github/actions/vibe2a`)

Grade preview or production URLs on every pull request, post/update a single Markdown scorecard comment, and gate merges with `fail-under`.

See [`.github/actions/vibe2a/README.md`](./.github/actions/vibe2a/README.md) and [`.github/actions/vibe2a/example-workflow.yml`](./.github/actions/vibe2a/example-workflow.yml).

## Development & Verification

```bash
# Workspace typecheck
pnpm run typecheck

# Web server, plain-HTML/Markdown docs & host metadata tests
node --test artifacts/trifused-web/server.test.mjs

# Public grading API & MCP endpoint tests
pnpm --filter @workspace/api-server exec vitest run src/routes/publicGrade.test.ts

# Vibe2A CLI & stdio MCP tests
pnpm --filter vibe2a run test

# Vibe2A GitHub Action tests
node --test .github/actions/vibe2a/index.test.mjs
```
