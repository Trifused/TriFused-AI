#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_API_BASE, gradeWebsite } from "./client.js";
import { formatError, formatGradeSummary } from "./format.js";
import { startStdioMcpServer } from "./mcp.js";

import { CLI_VERSION } from "./version.js";
export { CLI_VERSION };

export const HELP_TEXT = `Vibe2A CLI (v${CLI_VERSION}) — Free Website Grader by TriFused (https://vibe2a.com)

Usage:
  vibe2a grade <url> [options]    Grade a live website URL
  vibe2a mcp [options]            Run local stdio MCP server for Claude Code & MCP clients

Options:
  --json                          Output machine-readable JSON
  --fail-under <0-100>            Exit with code 1 if overall score is below threshold
  --refresh                       Bypass the 10-minute cache and run a fresh scan
  --api-key <key>                 Optional Vibe2A/TriFused API key (or set VIBE2A_API_KEY)
  --api-url <url>                 Override API base URL (default: ${DEFAULT_API_BASE})
  -h, --help                      Show this help message
  -v, --version                   Show CLI version

Exit codes:
  0  Success (and score >= --fail-under if set)
  1  Score is below --fail-under threshold
  2  Invalid arguments, unreachable site, rate limit, or API error

Examples:
  npx vibe2a grade example.com
  npx vibe2a grade https://example.com --fail-under 80 --json
  claude mcp add vibe2a -- npx -y vibe2a mcp
`;

export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}

interface ParsedArgs {
  command: string | null;
  positional: string[];
  json: boolean;
  refresh: boolean;
  help: boolean;
  version: boolean;
  failUnder?: number;
  apiKey?: string;
  apiUrl?: string;
  error?: string;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    command: null,
    positional: [],
    json: false,
    refresh: false,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      result.help = true;
    } else if (arg === "-v" || arg === "--version") {
      result.version = true;
    } else if (arg === "--json") {
      result.json = true;
    } else if (arg === "--refresh" || arg === "--force-refresh") {
      result.refresh = true;
    } else if (arg === "--fail-under" || arg.startsWith("--fail-under=")) {
      const raw = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
      const num = Number(raw);
      if (raw === undefined || raw === "" || !Number.isFinite(num) || num < 0 || num > 100) {
        result.error = "Invalid --fail-under value. Provide a number between 0 and 100.";
        return result;
      }
      result.failUnder = num;
    } else if (arg === "--api-key" || arg.startsWith("--api-key=")) {
      const val = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
      if (!val) {
        result.error = "Missing value for --api-key.";
        return result;
      }
      result.apiKey = val;
    } else if (arg === "--api-url" || arg.startsWith("--api-url=")) {
      const val = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
      if (!val) {
        result.error = "Missing value for --api-url.";
        return result;
      }
      result.apiUrl = val;
    } else if (arg.startsWith("-")) {
      result.error = `Unknown option "${arg}". Run "vibe2a --help" for usage.`;
      return result;
    } else if (!result.command) {
      result.command = arg;
    } else {
      result.positional.push(arg);
    }
  }

  return result;
}

export async function runCli(
  argv: string[],
  io: CliIo = {
    stdout: (text) => process.stdout.write(`${text}\n`),
    stderr: (text) => process.stderr.write(`${text}\n`),
  },
): Promise<number> {
  const parsed = parseArgs(argv);
  const env = io.env ?? process.env;

  if (parsed.error) {
    io.stderr(parsed.error);
    return 2;
  }

  if (parsed.version) {
    io.stdout(CLI_VERSION);
    return 0;
  }

  if (parsed.help || !parsed.command) {
    io.stdout(HELP_TEXT.trimEnd());
    return 0;
  }

  const apiKey = parsed.apiKey || env.VIBE2A_API_KEY;
  const apiUrl = parsed.apiUrl || env.VIBE2A_API_URL || DEFAULT_API_BASE;

  if (parsed.command === "mcp") {
    await startStdioMcpServer({
      apiBase: apiUrl,
      apiKey,
      fetchImpl: io.fetchImpl,
    });
    return 0;
  }

  if (parsed.command === "grade") {
    const targetUrl = parsed.positional[0];
    if (!targetUrl) {
      io.stderr("Missing URL. Usage: vibe2a grade <url> [--json] [--fail-under <score>]");
      return 2;
    }

    const result = await gradeWebsite({
      url: targetUrl,
      apiBase: apiUrl,
      apiKey,
      forceRefresh: parsed.refresh,
      fetchImpl: io.fetchImpl,
    });

    if (!result.ok) {
      if (parsed.json) {
        io.stdout(JSON.stringify({ success: false, ...result.error }, null, 2));
      } else {
        io.stderr(formatError(result.error));
      }
      return 2;
    }

    if (parsed.json) {
      io.stdout(JSON.stringify(result.report, null, 2));
    } else {
      io.stdout(formatGradeSummary(result.report, { failUnder: parsed.failUnder }));
    }

    if (typeof parsed.failUnder === "number" && result.report.overallScore < parsed.failUnder) {
      return 1;
    }
    return 0;
  }

  io.stderr(`Unknown command "${parsed.command}". Run "vibe2a --help" for usage.`);
  return 2;
}

function isExecutedDirectly(): boolean {
  if (!process.argv[1]) return false;
  try {
    const argvPath = realpathSync(process.argv[1]);
    const selfPath = realpathSync(fileURLToPath(import.meta.url));
    return argvPath === selfPath;
  } catch {
    return resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
  }
}

if (isExecutedDirectly()) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
