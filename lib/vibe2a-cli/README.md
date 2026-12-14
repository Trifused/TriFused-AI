# vibe2a

Command-line tool and local MCP server for **Vibe2A by TriFused** (https://vibe2a.com) — grade live websites for SEO, security headers, performance, structure, and AI crawler readiness in seconds.

## Quick start

```bash
npx vibe2a grade example.com
```

### Flags

- `--json` — print machine-readable JSON for scripts and coding agents
- `--fail-under <0-100>` — exit with code `1` if the overall score is below the threshold (ideal for CI/CD gates)
- `--refresh` — bypass the 10-minute cache and run a fresh scan
- `--api-key <key>` — pass a free Vibe2A/TriFused API key for higher limits (or set `VIBE2A_API_KEY`)
- `--api-url <url>` — override the API base URL (defaults to `https://vibe2a.com`)

### Exit codes

- `0` — Grade completed (and met `--fail-under` if specified)
- `1` — Overall score was below `--fail-under`
- `2` — Invalid arguments, unreachable site, rate limit, or API error

## Claude Code MCP setup

Connect Vibe2A to Claude Code in one line:

```bash
claude mcp add vibe2a -- npx -y vibe2a mcp
```

Or connect directly to the remote HTTP MCP server at `https://vibe2a.com/api/mcp`.

Exposed tools:
- `grade_site` — Grade a live URL and return category scores, shareable report link, and prioritized issues with fixes
- `get_issue_fix` — Get step-by-step fix instructions and code snippets for any issue ID or topic
