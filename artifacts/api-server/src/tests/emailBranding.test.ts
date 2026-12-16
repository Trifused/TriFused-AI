import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canRetryWelcomeEmail,
  generateWebsiteReportEmailHtml,
  generateWelcomeEmailHtml,
  getTransactionalAppBaseUrl,
  getTransactionalSender,
} from "../emailService";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Vibe2A transactional email branding", () => {
  it("allows welcome email retries only when no successful send exists", () => {
    expect(canRetryWelcomeEmail(undefined)).toBe(true);
    expect(canRetryWelcomeEmail("failed")).toBe(true);
    expect(canRetryWelcomeEmail("sent")).toBe(false);
    expect(canRetryWelcomeEmail("delivered")).toBe(false);
    expect(canRetryWelcomeEmail("bounced")).toBe(false);
  });

  it("uses the verified Vibe2A sender without changing TriFused sender selection", () => {
    expect(getTransactionalSender("vibe2a")).toBe("Vibe2A <no-reply@vibe2a.com>");
    expect(
      getTransactionalSender("trifused", "TriFused <notices@mailout1.trifused.com>"),
    ).toBe("TriFused <notices@mailout1.trifused.com>");
    expect(getTransactionalSender("trifused", "other@example.com")).toBe(
      "TriFused <noreply@mailout1.trifused.com>",
    );
  });

  it("uses the development host for development links and the canonical host in production", () => {
    vi.stubEnv("REPLIT_DEV_DOMAIN", "example.replit.dev");
    vi.stubEnv("NODE_ENV", "development");
    expect(getTransactionalAppBaseUrl("vibe2a")).toBe("https://example.replit.dev");

    vi.stubEnv("NODE_ENV", "production");
    expect(getTransactionalAppBaseUrl("vibe2a")).toBe("https://vibe2a.com");
  });

  it("renders the Vibe2A welcome email with production Vibe2A links", () => {
    const html = generateWelcomeEmailHtml(
      {
        userId: "test-user",
        email: "new-user@example.com",
        firstName: "Alex",
        signupDate: new Date("2026-01-15T12:00:00Z"),
        brand: "vibe2a",
      },
      "https://vibe2a.com/portal/dashboard",
      "https://vibe2a.com/grader",
    );

    expect(html).toContain("Welcome to Vibe2A by TriFused!");
    expect(html).toContain('href="https://vibe2a.com/portal/dashboard"');
    expect(html).toContain('href="https://vibe2a.com/grader"');
    expect(html).not.toContain("full suite of AI-native technology services");
  });

  it("renders a Vibe2A scan report without a dead preferences link", () => {
    const html = generateWebsiteReportEmailHtml({
      websiteUrl: "https://example.com",
      overallScore: 88,
      performanceScore: 90,
      seoScore: 85,
      securityScore: 82,
      mobileScore: 91,
      accessibilityScore: 87,
      reportDate: new Date("2026-01-15T12:00:00Z"),
      viewReportLink: "https://vibe2a.com/report/test-share-token",
      brand: "vibe2a",
    });

    expect(html).toContain("<h1");
    expect(html).toContain(">Vibe2A</h1>");
    expect(html).toContain('href="https://vibe2a.com/report/test-share-token"');
    expect(html).toContain("Vibe2A by TriFused");
    expect(html).toContain("requested or scheduled");
    expect(html).not.toContain('href="#"');
    expect(html).not.toContain("subscribed to website report updates");
  });
});
