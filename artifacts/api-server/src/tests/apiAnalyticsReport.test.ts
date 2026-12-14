import { describe, expect, it } from "vitest";
import { renderApiAnalyticsSection } from "../apiAnalyticsReport";

describe("API analytics in scheduled report", () => {
  it("renders daily volume, success/error totals, and endpoint/tier breakdown", () => {
    const html = renderApiAnalyticsSection({
      summary: {
        totalCalls: 42,
        successfulCalls: 36,
        failedCalls: 6,
        rateLimitedCalls: 2,
        serverErrorCalls: 1,
        anonymousCalls: 12,
        authenticatedCalls: 30,
        averageResponseTimeMs: 187,
      },
      breakdown: [{
        endpoint: "/api/v1/grade",
        method: "post",
        tier: "anonymous",
        totalCalls: 10,
        successfulCalls: 8,
        failedCalls: 2,
        rateLimitedCalls: 1,
      }],
    });

    expect(html).toContain("API Usage (Last 24 Hours)");
    expect(html).toContain("42");
    expect(html).toContain("Successful (2xx)");
    expect(html).toContain("Rate Limited (429)");
    expect(html).toContain("Anonymous: 12");
    expect(html).toContain("API-key authenticated: 30");
    expect(html).toContain("POST /api/v1/grade");
    expect(html).toContain("anonymous");
  });

  it("renders an empty state and escapes endpoint values", () => {
    const html = renderApiAnalyticsSection({
      summary: {
        totalCalls: 0,
        successfulCalls: 0,
        failedCalls: 0,
        rateLimitedCalls: 0,
        serverErrorCalls: 0,
        anonymousCalls: 0,
        authenticatedCalls: 0,
        averageResponseTimeMs: 0,
      },
      breakdown: [{
        endpoint: "<script>alert(1)</script>",
        method: "get",
        tier: "free",
        totalCalls: 1,
        successfulCalls: 1,
        failedCalls: 0,
        rateLimitedCalls: 0,
      }],
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
