# TriFused & Vibe2A

Monorepo for **TriFused** (`trifused.com`) and **Vibe2A by TriFused** (`vibe2a.com`) — a free website grader and AI readiness report card with a public HTTP API, CLI, MCP server, plain-HTML/Markdown agent docs, and GitHub Action.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/trifused-web run dev` — run the web frontend (Vite dev server with Vibe2A docs middleware)
- `pnpm run typecheck` — full TypeScript check across all workspace packages
- `pnpm --filter vibe2a run test` — build and test the `vibe2a` CLI & stdio MCP package
- `node --test artifacts/trifused-web/server.test.mjs` — test host-aware metadata, `llms.txt`, `robots.txt`, `sitemap.xml`, and plain-HTML/Markdown docs
- `node --test .github/actions/vibe2a/index.test.mjs` — test the Vibe2A GitHub Action
- `pnpm --filter @workspace/api-server exec vitest run src/routes/publicGrade.test.ts` — test `/api/v1/grade` and `/api/mcp`
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (`artifacts/api-server`)
- Web: React + Vite + Tailwind CSS + Node production server (`artifacts/trifused-web`)
- CLI: Zero-dependency ESM package (`lib/vibe2a-cli`, npm name `vibe2a`)
- GitHub Action: Zero-dependency Node 20 ESM action (`.github/actions/vibe2a`)
- DB: PostgreSQL + Drizzle ORM (`lib/db`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (`lib/api-spec`)

## Where Things Live

- `artifacts/api-server/src/services/publicGradeService.ts` — Public grading service (10-min cache, tiered rate limiter, structured issues, issue fix playbooks)
- `artifacts/api-server/src/services/vibe2aService.ts` — Website grading engine (SEO, security headers, performance, AI readiness, structure)
- `artifacts/api-server/src/routes/publicGrade.ts` — `GET`/`POST /api/v1/grade`
- `artifacts/api-server/src/routes/mcp.ts` — Remote HTTP MCP JSON-RPC endpoint (`GET`/`POST /api/mcp`) with `grade_site` and `get_issue_fix`
- `artifacts/trifused-web/server.mjs` — Production web server serving static assets, host-aware `llms.txt`/`robots.txt`/`sitemap.xml`, and plain-HTML/Markdown docs
- `artifacts/trifused-web/server-meta.mjs` — Host-specific metadata and plain-HTML prerender injection for `vibe2a.com`
- `artifacts/trifused-web/vibe2a-docs.mjs` — Plain-HTML and `.md` Vibe2A developer & agent docs (shared with `vite.config.ts` in dev)
- `artifacts/trifused-web/src/pages/vibe2a.tsx` — Interactive Vibe2A homepage and example report
- `lib/vibe2a-cli/` — Standalone `vibe2a` CLI (`vibe2a grade`, `vibe2a mcp`)
- `.github/actions/vibe2a/` — Reusable GitHub Action with PR comment upsert and `fail-under` gating

## Architecture Decisions

- **Host-aware dual branding (`trifused.com` + `vibe2a.com`)**: Both domains share one web artifact; `server.mjs` and `server-meta.mjs` rewrite metadata, `llms.txt`, `robots.txt`, `sitemap.xml`, and root plain HTML at runtime based on `Host` / `X-Forwarded-Host`.
- **Zero-JS plain-HTML + Markdown docs**: `vibe2a-docs.mjs` serves complete server-rendered HTML and matching `.md` files on `/vibe2a/docs/*` (any host) and `/docs/*` (`vibe2a.com` only, preserving `trifused.com/docs`).
- **Zero-dependency CLI & GitHub Action**: Both `lib/vibe2a-cli` and `.github/actions/vibe2a` use native Node `fetch` and built-in modules so `npx vibe2a` and GitHub runners start fast with minimal supply-chain surface.
- **Symlink-safe CLI entrypoint**: `lib/vibe2a-cli/src/cli.ts` compares `realpathSync` paths so `npx` and global npm bin symlinks execute reliably.

## Pointers

- See [README.md](./README.md) for the GitHub repository overview and quick-start examples.
- See `.local/skills/pnpm-workspace/SKILL.md` for workspace structure and TypeScript setup.
