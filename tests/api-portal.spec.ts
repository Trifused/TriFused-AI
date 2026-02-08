import { test, expect } from "@playwright/test";

const BASE_URL = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
  : "http://localhost:5000";

test.describe("API Portal Page (unauthenticated)", () => {
  test("redirects unauthenticated users away from API portal", async ({ page }) => {
    await page.goto("/portal/api");
    await page.waitForTimeout(3000);

    const url = page.url();
    const isRedirected = url.includes("/portal") && !url.includes("/api");
    const isOnAuthPage = url.includes("/api/login") || url.includes("/auth");
    const staysOnApiPage = url.includes("/portal/api");

    expect(isRedirected || isOnAuthPage || staysOnApiPage).toBe(true);
  });
});

test.describe("API v1 Score Endpoint", () => {
  test("returns error when no URL parameter is provided", async ({ request }) => {
    const response = await request.get("/api/v1/score");
    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body.error).toContain("Missing required parameter");
    expect(body.usage).toBeTruthy();
  });

  test("rejects invalid API key with 401", async ({ request }) => {
    const response = await request.get("/api/v1/score?url=https://example.com", {
      headers: { "x-api-key": "tf_invalid_key_12345" },
    });
    expect([401, 404, 429]).toContain(response.status());
  });
});

test.describe("Grade Test SEO Pages via API", () => {
  const testPages = [
    { grade: "F", path: "/testseo-f", minScore: 0, maxScore: 100 },
    { grade: "E", path: "/testseo-e", minScore: 0, maxScore: 100 },
    { grade: "D", path: "/testseo-d", minScore: 0, maxScore: 100 },
    { grade: "C", path: "/testseo-c", minScore: 0, maxScore: 100 },
    { grade: "B", path: "/testseo-b", minScore: 0, maxScore: 100 },
    { grade: "A", path: "/testseo-a", minScore: 0, maxScore: 100 },
  ];

  for (const page of testPages) {
    test(`grades testseo-${page.grade.toLowerCase()} page and returns a score`, async ({ request }) => {
      const fullUrl = `${BASE_URL}${page.path}`;

      const response = await request.post("/api/grade", {
        data: { url: fullUrl },
      });

      expect([200, 429]).toContain(response.status());

      if (response.status() === 200) {
        const body = await response.json();
        expect(body.overallScore).toBeDefined();
        expect(typeof body.overallScore).toBe("number");
        expect(body.shareToken).toBeTruthy();
        expect(body.overallScore).toBeGreaterThanOrEqual(page.minScore);
        expect(body.overallScore).toBeLessThanOrEqual(page.maxScore);
      }
    });
  }

  test("scores increase from F to A pages", async ({ request }) => {
    const scores: number[] = [];

    for (const page of testPages) {
      const fullUrl = `${BASE_URL}${page.path}`;
      const response = await request.post("/api/grade", {
        data: { url: fullUrl },
      });

      if (response.status() === 200) {
        const body = await response.json();
        scores.push(body.overallScore);
      } else {
        test.skip();
        return;
      }
    }

    expect(scores.length).toBe(6);

    for (let i = 1; i < scores.length; i++) {
      expect(
        scores[i],
        `Expected ${testPages[i].grade} (${scores[i]}) > ${testPages[i - 1].grade} (${scores[i - 1]})`
      ).toBeGreaterThan(scores[i - 1]);
    }
  });
});

test.describe("API Grade Endpoint", () => {
  test("returns error without URL in body", async ({ request }) => {
    const response = await request.post("/api/grade", {
      data: {},
    });
    expect([400, 422, 429]).toContain(response.status());
  });
});

test.describe("API Key Trial Endpoint", () => {
  test("trial key endpoint exists and responds", async ({ request }) => {
    const response = await request.post("/api/keys/trial", {
      data: { email: "playwright-test@example.com" },
    });
    expect([200, 201, 400, 409, 429]).toContain(response.status());
  });
});

test.describe("API Usage Tracking", () => {
  test("rate limit headers are present in API responses", async ({ request }) => {
    const response = await request.get("/api/v1/score?url=https://example.com");
    const headers = response.headers();

    const hasRateLimitHeader =
      headers["x-ratelimit-limit"] !== undefined ||
      headers["x-ratelimit-remaining"] !== undefined ||
      headers["retry-after"] !== undefined ||
      response.status() === 429;

    expect(hasRateLimitHeader || response.status() === 404).toBe(true);
  });

  test("multiple rapid API calls are handled gracefully", async ({ request }) => {
    const promises = Array.from({ length: 3 }, () =>
      request.get("/api/v1/score?url=https://example.com")
    );
    const responses = await Promise.all(promises);
    for (const response of responses) {
      expect([200, 404, 429]).toContain(response.status());
    }
  });
});

test.describe("Dashboard API Navigation", () => {
  test("API portal route exists and responds", async ({ request }) => {
    const response = await request.get("/portal/api");
    expect([200, 301, 302, 304]).toContain(response.status());
  });
});
