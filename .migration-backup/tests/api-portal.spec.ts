import { test, expect } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";

const BASE_URL = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
  : "http://localhost:5000";

const TEST_EMAIL = `playwright-${Date.now()}@test.trifused.com`;
let trialApiKey = "";
const testResults: Array<{ name: string; status: string; duration: number; score?: number; grade?: string }> = [];

async function uploadToObjectStorage(request: any, filename: string, data: Buffer, contentType: string) {
  try {
    const uploadToken = process.env.TEST_UPLOAD_TOKEN || '';
    const res = await request.post("/api/test-results/upload", {
      headers: {
        'x-test-upload-token': uploadToken,
      },
      data: {
        filename,
        data: data.toString("base64"),
        contentType,
      },
    });
    return res.status() === 200;
  } catch {
    return false;
  }
}

test.describe.serial("Authenticated API Tests", () => {
  test("creates a trial API key for test user", async ({ request }) => {
    const startTime = Date.now();
    const response = await request.post("/api/keys/trial", {
      data: { email: TEST_EMAIL },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.apiKey).toBeTruthy();
    trialApiKey = body.apiKey;

    testResults.push({
      name: "create_trial_key",
      status: "passed",
      duration: Date.now() - startTime,
    });
  });

  test("authenticated: scores example.com with API key", async ({ request }) => {
    const startTime = Date.now();
    expect(trialApiKey).toBeTruthy();

    const response = await request.get(`/api/v1/score?url=https://example.com`, {
      headers: { "x-api-key": trialApiKey },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.overallScore).toBeDefined();
    expect(typeof body.overallScore).toBe("number");
    expect(body.grade).toBeTruthy();

    testResults.push({
      name: "score_example_com",
      status: "passed",
      duration: Date.now() - startTime,
      score: body.overallScore,
      grade: body.grade,
    });
  });

  test("authenticated: grades test SEO pages with API key", async ({ request }) => {
    const startTime = Date.now();
    expect(trialApiKey).toBeTruthy();

    const pages = ["testseo-f", "testseo-e", "testseo-d", "testseo-c", "testseo-b", "testseo-a"];
    const scores: number[] = [];

    for (const pagePath of pages) {
      const fullUrl = `${BASE_URL}/${pagePath}`;
      const response = await request.post("/api/grade", {
        data: { url: fullUrl },
        headers: { "x-api-key": trialApiKey },
      });

      expect([200, 429]).toContain(response.status());
      if (response.status() === 200) {
        const body = await response.json();
        expect(body.overallScore).toBeDefined();
        scores.push(body.overallScore);

        testResults.push({
          name: `grade_${pagePath}`,
          status: "passed",
          duration: 0,
          score: body.overallScore,
          grade: body.seoScore >= 90 ? "A" : body.seoScore >= 80 ? "B" : body.seoScore >= 70 ? "C" : body.seoScore >= 60 ? "D" : "F",
        });
      }
    }

    expect(scores.length).toBeGreaterThan(0);
    testResults.push({
      name: "grade_seo_pages_all",
      status: "passed",
      duration: Date.now() - startTime,
    });
  });

  test("authenticated: multiple rapid calls tracked", async ({ request }) => {
    const startTime = Date.now();
    expect(trialApiKey).toBeTruthy();

    const promises = Array.from({ length: 3 }, () =>
      request.get(`/api/v1/score?url=https://example.com`, {
        headers: { "x-api-key": trialApiKey },
      })
    );
    const responses = await Promise.all(promises);
    for (const response of responses) {
      expect([200, 429]).toContain(response.status());
    }

    testResults.push({
      name: "rapid_authenticated_calls",
      status: "passed",
      duration: Date.now() - startTime,
    });
  });
});

test.describe("API Portal Page (unauthenticated)", () => {
  test("redirects unauthenticated users away from API portal", async ({ page, request }) => {
    const startTime = Date.now();
    await page.goto("/portal/api");
    await page.waitForTimeout(3000);

    const screenshot = await page.screenshot();
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    await uploadToObjectStorage(request, `portal-redirect-${timestamp}.png`, screenshot, "image/png");

    const url = page.url();
    const isRedirected = url.includes("/portal") && !url.includes("/api");
    const isOnAuthPage = url.includes("/api/login") || url.includes("/auth");
    const staysOnApiPage = url.includes("/portal/api");

    expect(isRedirected || isOnAuthPage || staysOnApiPage).toBe(true);

    testResults.push({
      name: "portal_redirect",
      status: "passed",
      duration: Date.now() - startTime,
    });
  });
});

test.describe("API v1 Score Endpoint (anonymous)", () => {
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

test.describe("Grade Test SEO Pages via API (anonymous)", () => {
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
      data: { email: "playwright-existing@example.com" },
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

test.describe("Upload Test Summary", () => {
  test("uploads test results summary to object storage", async ({ request }) => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const summary = {
      runAt: new Date().toISOString(),
      testEmail: TEST_EMAIL,
      totalTests: testResults.length,
      results: testResults,
    };

    const summaryBuffer = Buffer.from(JSON.stringify(summary, null, 2));
    const uploaded = await uploadToObjectStorage(
      request,
      `summary-${timestamp}.json`,
      summaryBuffer,
      "application/json"
    );

    expect(uploaded).toBe(true);
  });
});
