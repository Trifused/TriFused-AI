import { appendFileSync, readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const COMMENT_MARKER = "<!-- vibe2a-grade-report -->";
export const DEFAULT_API_URL = "https://vibe2a.com";

export function normalizeTargetUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) throw new Error("Input 'url' is required.");
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withScheme);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Target URL must use http:// or https://.");
  }
  return parsed.toString();
}

export function parseFailUnder(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") return undefined;
  const num = Number(String(raw).trim());
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    throw new Error("Input 'fail-under' must be a number between 0 and 100.");
  }
  return num;
}

export function evaluateThreshold(score, failUnder) {
  if (typeof failUnder !== "number") {
    return { passed: true, message: null };
  }
  if (score >= failUnder) {
    return {
      passed: true,
      message: `Vibe2A score ${score}/100 meets fail-under threshold (${failUnder}).`,
    };
  }
  return {
    passed: false,
    message: `Vibe2A score ${score}/100 is below fail-under threshold (${failUnder}).`,
  };
}

export function formatPrComment(report, { failUnder } = {}) {
  const scores = report.categoryScores || {};
  const threshold = evaluateThreshold(report.overallScore, failUnder);
  const statusBadge =
    typeof failUnder === "number"
      ? threshold.passed
        ? `PASS (threshold >= ${failUnder})`
        : `FAIL (below ${failUnder})`
      : "REPORTED";

  const lines = [
    COMMENT_MARKER,
    `## Vibe2A Website Grade: **${report.grade} (${report.overallScore}/100)** — ${statusBadge}`,
    "",
    `**URL:** ${report.url}`,
    "",
    "| Category | Score |",
    "| --- | ---: |",
    `| SEO | ${scores.seo ?? "-"} |`,
    `| Security | ${scores.security ?? "-"} |`,
    `| Performance | ${scores.performance ?? "-"} |`,
    `| AI Readiness | ${scores.aiReadiness ?? "-"} |`,
    `| Structure | ${scores.structure ?? "-"} |`,
    "",
  ];

  const issues = Array.isArray(report.issues) ? report.issues : [];
  if (issues.length === 0) {
    lines.push("No issues found. All checks passed.");
  } else {
    const shown = issues.slice(0, 5);
    lines.push(`### Top Issues (${issues.length} total)`);
    for (const issue of shown) {
      const sev = String(issue.severity || "important").toUpperCase();
      lines.push(`- **[${sev}] (${issue.category})** ${issue.description} — _Fix: ${issue.suggestedFix}_`);
    }
    if (issues.length > shown.length) {
      lines.push(`- _...and ${issues.length - shown.length} more issue(s)._`);
    }
  }

  lines.push("");
  if (report.reportUrl) {
    lines.push(`[View full Vibe2A report](${report.reportUrl}) · Powered by [Vibe2A by TriFused](https://vibe2a.com)`);
  } else {
    lines.push("Powered by [Vibe2A by TriFused](https://vibe2a.com)");
  }

  return lines.join("\n");
}

export async function upsertPrComment({
  repo,
  prNumber,
  token,
  body,
  githubApiBase = "https://api.github.com",
  fetchImpl = fetch,
}) {
  const base = githubApiBase.replace(/\/+$/, "");
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "vibe2a-github-action/0.1.0",
  };

  const listUrl = `${base}/repos/${repo}/issues/${prNumber}/comments?per_page=100`;
  const listRes = await fetchImpl(listUrl, { method: "GET", headers });
  if (!listRes.ok) {
    throw new Error(`Failed to list PR comments (HTTP ${listRes.status})`);
  }
  const comments = await listRes.json();
  const existing = Array.isArray(comments)
    ? comments.find((c) => typeof c?.body === "string" && c.body.includes(COMMENT_MARKER))
    : null;

  if (existing?.id) {
    const patchUrl = `${base}/repos/${repo}/issues/comments/${existing.id}`;
    const patchRes = await fetchImpl(patchUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ body }),
    });
    if (!patchRes.ok) {
      throw new Error(`Failed to update PR comment (HTTP ${patchRes.status})`);
    }
    return { action: "updated", commentId: existing.id };
  }

  const createUrl = `${base}/repos/${repo}/issues/${prNumber}/comments`;
  const createRes = await fetchImpl(createUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({ body }),
  });
  if (!createRes.ok) {
    throw new Error(`Failed to create PR comment (HTTP ${createRes.status})`);
  }
  const created = await createRes.json().catch(() => ({}));
  return { action: "created", commentId: created?.id ?? null };
}

function getInput(env, name, fallback = "") {
  const key = `INPUT_${name.toUpperCase()}`;
  const underscored = `INPUT_${name.replace(/-/g, "_").toUpperCase()}`;
  return (env[key] ?? env[underscored] ?? fallback).trim();
}

function resolvePrNumber(env, readFile = readFileSync) {
  if (!env.GITHUB_EVENT_PATH) return null;
  try {
    const raw = readFile(env.GITHUB_EVENT_PATH, "utf8");
    const payload = JSON.parse(raw);
    return payload?.pull_request?.number ?? payload?.issue?.number ?? null;
  } catch {
    return null;
  }
}

export async function runAction({
  env = process.env,
  fetchImpl = fetch,
  stdout = (msg) => process.stdout.write(`${msg}\n`),
  stderr = (msg) => process.stderr.write(`${msg}\n`),
  readFile = readFileSync,
  appendFile = appendFileSync,
} = {}) {
  let targetUrl;
  let failUnder;
  try {
    targetUrl = normalizeTargetUrl(getInput(env, "url"));
    failUnder = parseFailUnder(getInput(env, "fail-under"));
  } catch (err) {
    stderr(`::error::${err.message}`);
    return 2;
  }

  const apiKey = getInput(env, "api-key") || env.VIBE2A_API_KEY || "";
  const apiUrl = (getInput(env, "api-url", DEFAULT_API_URL) || DEFAULT_API_URL).replace(/\/+$/, "");
  const refresh = getInput(env, "refresh", "false").toLowerCase() === "true";
  const commentOnPr = getInput(env, "comment-on-pr", "true").toLowerCase() !== "false";
  const githubToken = getInput(env, "github-token") || env.GITHUB_TOKEN || "";

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "User-Agent": "vibe2a-github-action/0.1.0",
  };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  let response;
  try {
    response = await fetchImpl(`${apiUrl}/api/v1/grade`, {
      method: "POST",
      headers,
      body: JSON.stringify({ url: targetUrl, forceRefresh: refresh }),
    });
  } catch (err) {
    stderr(`::error::Could not reach Vibe2A API at ${apiUrl}: ${err.message}`);
    return 2;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.success) {
    const msg = data?.message || data?.error || `Vibe2A API returned HTTP ${response.status}`;
    stderr(`::error::Vibe2A grade failed: ${msg}`);
    return 2;
  }

  const threshold = evaluateThreshold(data.overallScore, failUnder);
  const markdown = formatPrComment(data, { failUnder });

  stdout(`Vibe2A Grade for ${data.url}: ${data.grade} (${data.overallScore}/100)`);
  if (data.reportUrl) stdout(`Report: ${data.reportUrl}`);

  if (env.GITHUB_OUTPUT) {
    const outputLines = [
      `score=${data.overallScore}`,
      `grade=${data.grade}`,
      `report-url=${data.reportUrl || ""}`,
      `passed=${threshold.passed}`,
      "",
    ].join("\n");
    appendFile(env.GITHUB_OUTPUT, outputLines);
  }

  if (env.GITHUB_STEP_SUMMARY) {
    appendFile(env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  }

  if (commentOnPr && githubToken && env.GITHUB_REPOSITORY) {
    const prNumber = resolvePrNumber(env, readFile);
    if (prNumber) {
      try {
        const result = await upsertPrComment({
          repo: env.GITHUB_REPOSITORY,
          prNumber,
          token: githubToken,
          body: markdown,
          githubApiBase: env.GITHUB_API_URL || "https://api.github.com",
          fetchImpl,
        });
        stdout(`Vibe2A PR comment ${result.action} on PR #${prNumber}.`);
      } catch (err) {
        stderr(`::warning::Could not post PR comment: ${err.message}`);
      }
    }
  }

  if (!threshold.passed) {
    stderr(`::error::${threshold.message}`);
    return 1;
  }

  if (threshold.message) stdout(threshold.message);
  return 0;
}

function isExecutedDirectly() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
  }
}

if (isExecutedDirectly()) {
  runAction().then((code) => {
    process.exitCode = code;
  });
}
