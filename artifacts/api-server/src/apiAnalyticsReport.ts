export interface ApiAnalyticsSummary {
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  rateLimitedCalls: number;
  serverErrorCalls: number;
  anonymousCalls: number;
  authenticatedCalls: number;
  averageResponseTimeMs: number;
}

export interface ApiAnalyticsBreakdown {
  endpoint: string;
  method: string;
  tier: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  rateLimitedCalls: number;
}

export interface ApiAnalyticsReportData {
  summary: ApiAnalyticsSummary;
  breakdown: ApiAnalyticsBreakdown[];
}

function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderApiAnalyticsSection(data: ApiAnalyticsReportData): string {
  const summary = data.summary;
  const rows = data.breakdown.length
    ? data.breakdown.map((row) => `
        <tr>
          <td>${escapeHtml(row.method.toUpperCase())} ${escapeHtml(row.endpoint)}</td>
          <td>${escapeHtml(row.tier)}</td>
          <td>${row.totalCalls}</td>
          <td>${row.successfulCalls}</td>
          <td>${row.failedCalls}</td>
          <td>${row.rateLimitedCalls}</td>
        </tr>
      `).join("")
    : `<tr><td colspan="6">No API requests were recorded in this period.</td></tr>`;

  return `
    <h2>API Usage (Last 24 Hours)</h2>
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-value">${summary.totalCalls}</div><div class="stat-label">Total Requests</div></div>
      <div class="stat-box"><div class="stat-value">${summary.successfulCalls}</div><div class="stat-label">Successful (2xx)</div></div>
      <div class="stat-box"><div class="stat-value">${summary.failedCalls}</div><div class="stat-label">Failed (4xx/5xx)</div></div>
      <div class="stat-box"><div class="stat-value">${summary.rateLimitedCalls}</div><div class="stat-label">Rate Limited (429)</div></div>
    </div>
    <p style="color:#94a3b8;">Anonymous: ${summary.anonymousCalls} · API-key authenticated: ${summary.authenticatedCalls} · Server errors (5xx): ${summary.serverErrorCalls} · Average response: ${summary.averageResponseTimeMs} ms</p>
    <table>
      <thead>
        <tr><th>Endpoint</th><th>Tier</th><th>Requests</th><th>Success</th><th>Failed</th><th>Rate Limited</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}
