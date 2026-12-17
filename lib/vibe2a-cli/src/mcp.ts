import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";
import { callRemoteMcpTool, gradeWebsite } from "./client.js";
import { CLI_VERSION } from "./version.js";

export const CLI_MCP_TOOLS = [
  {
    name: "grade_site",
    description:
      "Grade a live website URL with Vibe2A by TriFused across SEO, security headers, performance, structure, and AI crawler readiness. Call this after deploying a site or when asked to audit or improve SEO, security, performance, or AI discoverability.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "Public website URL or domain to grade (e.g., https://example.com or example.com)",
        },
        forceRefresh: {
          type: "boolean",
          description: "Bypass the 10-minute cache and run a fresh scan after deploying fixes.",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "get_issue_fix",
    description:
      "Get step-by-step fix instructions, code snippets, and verification steps for a specific Vibe2A website issue (by issueId from grade_site or a topic like CSP, HSTS, llms.txt, meta description, or JSON-LD).",
    inputSchema: {
      type: "object",
      properties: {
        issueId: {
          type: "string",
          description: "Issue ID returned by grade_site",
        },
        issue: {
          type: "string",
          description: "Short issue description or keyword",
        },
        category: {
          type: "string",
          description: "Optional category (seo, security, performance, structure, ai-readiness)",
        },
        url: {
          type: "string",
          description: "Optional website URL from a recent grade_site call",
        },
      },
    },
  },
];

export interface StdioMcpOptions {
  apiBase?: string;
  apiKey?: string;
  input?: Readable;
  output?: Writable;
  fetchImpl?: typeof fetch;
}

export async function handleStdioRpcMessage(
  msg: any,
  options: Pick<StdioMcpOptions, "apiBase" | "apiKey" | "fetchImpl">,
): Promise<Record<string, unknown> | null> {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    return {
      jsonrpc: "2.0",
      id: msg?.id ?? null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
    };
  }

  const { id, method, params } = msg;

  // Notifications have no id and require no response
  if (method === "notifications/initialized" || (id === undefined && typeof method === "string" && method.startsWith("notifications/"))) {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: "vibe2a-cli-mcp",
          version: CLI_VERSION,
        },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: { tools: CLI_MCP_TOOLS },
    };
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = (params?.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "grade_site") {
      const result = await gradeWebsite({
        url: String(args.url ?? ""),
        forceRefresh: Boolean(args.forceRefresh),
        apiBase: options.apiBase,
        apiKey: options.apiKey,
        fetchImpl: options.fetchImpl,
      });
      const payload = result.ok ? result.report : { success: false, ...result.error };
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: !result.ok,
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    if (toolName === "get_issue_fix") {
      const result = await callRemoteMcpTool({
        name: "get_issue_fix",
        args,
        apiBase: options.apiBase,
        apiKey: options.apiKey,
        fetchImpl: options.fetchImpl,
      });
      if (!result.ok) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: JSON.stringify({ success: false, error: result.message }, null, 2) }],
          },
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unknown tool: ${String(toolName)}` },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${String(method)}` },
  };
}

export function startStdioMcpServer(options: StdioMcpOptions = {}): Promise<void> {
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const rl = createInterface({ input, crlfDelay: Infinity });

  return new Promise((resolve) => {
    let pending = Promise.resolve();

    rl.on("line", (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      pending = pending.then(async () => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          output.write(
            `${JSON.stringify({
              jsonrpc: "2.0",
              id: null,
              error: { code: -32700, message: "Parse error" },
            })}\n`,
          );
          return;
        }

        try {
          const response = await handleStdioRpcMessage(parsed, {
            apiBase: options.apiBase,
            apiKey: options.apiKey,
            fetchImpl: options.fetchImpl,
          });
          if (response !== null) {
            output.write(`${JSON.stringify(response)}\n`);
          }
        } catch (err: any) {
          output.write(
            `${JSON.stringify({
              jsonrpc: "2.0",
              id: (parsed as any)?.id ?? null,
              error: { code: -32603, message: err?.message || "Internal error" },
            })}\n`,
          );
        }
      });
    });

    rl.on("close", () => {
      pending.finally(() => resolve());
    });
  });
}
