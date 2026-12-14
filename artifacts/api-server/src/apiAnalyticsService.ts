import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import type { ApiAnalyticsReportData } from "./apiAnalyticsReport";

export async function getApiAnalyticsStats(since: Date): Promise<ApiAnalyticsReportData> {
  const [summaryResult, breakdownResult] = await Promise.all([
    db.execute(sql`
      SELECT
        COUNT(*)::int AS total_calls,
        COUNT(*) FILTER (WHERE status_code >= 200 AND status_code < 300)::int AS successful_calls,
        COUNT(*) FILTER (WHERE status_code >= 400)::int AS failed_calls,
        COUNT(*) FILTER (WHERE status_code = 429)::int AS rate_limited_calls,
        COUNT(*) FILTER (WHERE status_code >= 500)::int AS server_error_calls,
        COUNT(*) FILTER (WHERE user_id IS NULL)::int AS anonymous_calls,
        COUNT(*) FILTER (WHERE user_id IS NOT NULL)::int AS authenticated_calls,
        COALESCE(ROUND(AVG(response_time_ms)), 0)::int AS average_response_time_ms
      FROM api_usage_logs
      WHERE called_at >= ${since}
    `),
    db.execute(sql`
      SELECT
        l.endpoint,
        l.method,
        CASE
          WHEN l.user_id IS NULL THEN 'anonymous'
          ELSE COALESCE(t.name, 'free')
        END AS tier,
        COUNT(*)::int AS total_calls,
        COUNT(*) FILTER (WHERE l.status_code >= 200 AND l.status_code < 300)::int AS successful_calls,
        COUNT(*) FILTER (WHERE l.status_code >= 400)::int AS failed_calls,
        COUNT(*) FILTER (WHERE l.status_code = 429)::int AS rate_limited_calls
      FROM api_usage_logs l
      LEFT JOIN api_quotas q ON q.user_id = l.user_id
      LEFT JOIN api_tiers t ON t.id = q.tier_id
      WHERE l.called_at >= ${since}
      GROUP BY l.endpoint, l.method, tier
      ORDER BY total_calls DESC
      LIMIT 20
    `),
  ]);

  const summary = (summaryResult.rows[0] || {}) as Record<string, unknown>;
  return {
    summary: {
      totalCalls: Number(summary.total_calls || 0),
      successfulCalls: Number(summary.successful_calls || 0),
      failedCalls: Number(summary.failed_calls || 0),
      rateLimitedCalls: Number(summary.rate_limited_calls || 0),
      serverErrorCalls: Number(summary.server_error_calls || 0),
      anonymousCalls: Number(summary.anonymous_calls || 0),
      authenticatedCalls: Number(summary.authenticated_calls || 0),
      averageResponseTimeMs: Number(summary.average_response_time_ms || 0),
    },
    breakdown: breakdownResult.rows.map((raw) => {
      const row = raw as Record<string, unknown>;
      return {
        endpoint: String(row.endpoint || ""),
        method: String(row.method || ""),
        tier: String(row.tier || "unknown"),
        totalCalls: Number(row.total_calls || 0),
        successfulCalls: Number(row.successful_calls || 0),
        failedCalls: Number(row.failed_calls || 0),
        rateLimitedCalls: Number(row.rate_limited_calls || 0),
      };
    }),
  };
}
