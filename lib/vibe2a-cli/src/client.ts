import { CLI_VERSION } from "./version.js";
export const DEFAULT_API_BASE = "https://vibe2a.com";

export interface GradeIssue {
  id: string;
  category: string;
  severity: "critical" | "important" | "optional";
  description: string;
  impact: string;
  affectedPage: string;
  suggestedFix: string;
  codeExample?: string;
}

export interface GradeReport {
  success: true;
  url: string;
  grade: "A" | "B" | "C" | "D" | "F";
  overallScore: number;
  cached: boolean;
  scannedAt: string;
  scanDurationMs: number;
  reportUrl: string | null;
  categoryScores: {
    seo: number;
    security: number;
    performance: number;
    aiReadiness: number;
    structure: number;
  };
  summary: {
    passed: number;
    totalIssues: number;
    critical: number;
    important: number;
    optional: number;
  };
  issues: GradeIssue[];
  metadata?: {
    isSSR?: boolean;
    hasLlmsTxt?: boolean;
    hasMcpEndpoint?: boolean;
    jsonLdCount?: number;
  };
}

export interface GradeApiError {
  code: string;
  error: string;
  message: string;
  status?: number;
  retryAfter?: number;
}

export type GradeClientResult =
  | { ok: true; report: GradeReport }
  | { ok: false; error: GradeApiError };

export function normalizeTargetUrl(raw: string): { ok: true; url: string } | { ok: false; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: "Missing URL. Example: npx vibe2a grade example.com" };
  }
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, message: `Invalid URL "${trimmed}". Provide a valid domain or HTTP/HTTPS URL.` };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, message: `Unsupported URL scheme "${parsed.protocol}". Only http:// and https:// are supported.` };
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    return { ok: false, message: `Invalid domain "${parsed.hostname || trimmed}". Example: example.com` };
  }

  return { ok: true, url: parsed.toString().replace(/\/$/, "") };
}

export interface GradeRequestOptions {
  url: string;
  apiBase?: string;
  apiKey?: string;
  forceRefresh?: boolean;
  fetchImpl?: typeof fetch;
}

export async function gradeWebsite(options: GradeRequestOptions): Promise<GradeClientResult> {
  const normalized = normalizeTargetUrl(options.url);
  if (!normalized.ok) {
    return {
      ok: false,
      error: {
        code: "INVALID_URL",
        error: "Invalid URL",
        message: normalized.message,
      },
    };
  }

  const base = (options.apiBase || process.env.VIBE2A_API_URL || DEFAULT_API_BASE).replace(/\/+$/, "");
  const fetchFn = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": `vibe2a-cli/${CLI_VERSION}`,
  };
  if (options.apiKey) {
    headers.Authorization = `Bearer ${options.apiKey}`;
  }

  let response: Response;
  try {
    response = await fetchFn(`${base}/api/v1/grade`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        url: normalized.url,
        forceRefresh: Boolean(options.forceRefresh),
      }),
    });
  } catch (err: any) {
    return {
      ok: false,
      error: {
        code: "API_UNREACHABLE",
        error: "Could not reach Vibe2A API",
        message: `Failed to connect to ${base}/api/v1/grade: ${err?.message || "network error"}`,
      },
    };
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok || !body || body.success === false) {
    const retryAfterHeader = response.headers.get("retry-after");
    const retryAfter =
      typeof body?.retryAfter === "number"
        ? body.retryAfter
        : retryAfterHeader
          ? Number.parseInt(retryAfterHeader, 10)
          : undefined;

    return {
      ok: false,
      error: {
        code: body?.code || (response.status === 429 ? "RATE_LIMITED" : "GRADE_FAILED"),
        error: body?.error || `HTTP ${response.status}`,
        message:
          body?.message ||
          (response.status === 429
            ? "Rate limit exceeded. Wait a moment or set VIBE2A_API_KEY for higher limits."
            : `Vibe2A returned HTTP ${response.status} for ${normalized.url}.`),
        status: response.status,
        retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
      },
    };
  }

  return { ok: true, report: body as GradeReport };
}

export async function callRemoteMcpTool(options: {
  name: string;
  args: Record<string, unknown>;
  apiBase?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<{ ok: true; data: unknown } | { ok: false; message: string }> {
  const base = (options.apiBase || process.env.VIBE2A_API_URL || DEFAULT_API_BASE).replace(/\/+$/, "");
  const fetchFn = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": `vibe2a-cli/${CLI_VERSION}`,
  };
  if (options.apiKey) {
    headers.Authorization = `Bearer ${options.apiKey}`;
  }

  try {
    const response = await fetchFn(`${base}/api/mcp`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: options.name,
          arguments: options.args,
        },
      }),
    });

    const payload: any = await response.json();
    if (!response.ok || payload?.error) {
      return {
        ok: false,
        message: payload?.error?.message || payload?.message || `MCP call failed with HTTP ${response.status}`,
      };
    }

    const text = payload?.result?.content?.[0]?.text;
    if (typeof text === "string") {
      try {
        return { ok: true, data: JSON.parse(text) };
      } catch {
        return { ok: true, data: text };
      }
    }
    return { ok: true, data: payload?.result ?? payload };
  } catch (err: any) {
    return {
      ok: false,
      message: `Could not reach ${base}/api/mcp: ${err?.message || "network error"}`,
    };
  }
}
