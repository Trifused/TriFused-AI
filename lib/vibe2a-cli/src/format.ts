import type { GradeApiError, GradeReport } from "./client.js";

export function formatGradeSummary(
  report: GradeReport,
  options: { failUnder?: number; maxIssues?: number } = {},
): string {
  const lines: string[] = [];
  const cachedTag = report.cached ? " (cached)" : "";
  lines.push(`Vibe2A by TriFused — ${report.url}${cachedTag}`);

  let thresholdTag = "";
  if (typeof options.failUnder === "number") {
    thresholdTag =
      report.overallScore >= options.failUnder
        ? ` [PASS >= ${options.failUnder}]`
        : ` [FAIL < ${options.failUnder}]`;
  }
  lines.push(`Overall: ${report.grade} (${report.overallScore}/100)${thresholdTag}`);

  const c = report.categoryScores;
  lines.push(
    `Scores:  SEO ${c.seo} | Security ${c.security} | Performance ${c.performance} | AI Readiness ${c.aiReadiness} | Structure ${c.structure}`,
  );
  lines.push(
    `Checks:  ${report.summary.passed} passed, ${report.summary.totalIssues} issues (${report.summary.critical} critical, ${report.summary.important} important, ${report.summary.optional} optional)`,
  );

  const maxIssues = options.maxIssues ?? 8;
  if (report.issues.length > 0) {
    lines.push("");
    lines.push("Top Issues:");
    const shown = report.issues.slice(0, maxIssues);
    for (const issue of shown) {
      const tag = issue.severity.toUpperCase();
      lines.push(`  [${tag}] (${issue.category}) ${issue.description}`);
      lines.push(`    Fix: ${issue.suggestedFix}`);
      lines.push(`    ID:  ${issue.id}`);
    }
    if (report.issues.length > shown.length) {
      lines.push(`  ...and ${report.issues.length - shown.length} more issue(s). Run with --json to see all.`);
    }
  } else {
    lines.push("");
    lines.push("No open issues found.");
  }

  if (report.reportUrl) {
    lines.push("");
    lines.push(`Report: ${report.reportUrl}`);
  }

  return lines.join("\n");
}

export function formatError(error: GradeApiError): string {
  const lines = [`Error [${error.code}]: ${error.message}`];
  if (error.code === "RATE_LIMITED") {
    if (error.retryAfter) {
      lines.push(`Retry after: ${error.retryAfter}s`);
    }
    lines.push("Tip: Set VIBE2A_API_KEY or pass --api-key <key> for higher limits.");
  } else if (error.code === "URL_UNREACHABLE" || error.code === "TIMEOUT") {
    lines.push("Tip: Confirm the site is publicly reachable over HTTP/HTTPS and try again.");
  }
  return lines.join("\n");
}
