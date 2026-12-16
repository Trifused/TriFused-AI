import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canAdminResendWelcomeEmail,
  canRetryWelcomeEmail,
  formatDomainForEmailHtml,
  formatDomainForEmailSubject,
  formatWebsiteReportSubject,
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

  it("allows admins to resend welcome emails unless a send is actively in flight", () => {
    const now = new Date("2026-12-16T12:00:00Z");
    expect(canAdminResendWelcomeEmail(undefined, undefined, now)).toBe(true);
    expect(canAdminResendWelcomeEmail("failed", now, now)).toBe(true);
    expect(canAdminResendWelcomeEmail("sent", now, now)).toBe(true);
    expect(canAdminResendWelcomeEmail("delivered", now, now)).toBe(true);
    expect(canAdminResendWelcomeEmail("bounced", now, now)).toBe(true);
    expect(canAdminResendWelcomeEmail("sending", new Date("2026-12-16T11:59:30Z"), now)).toBe(false);
    expect(canAdminResendWelcomeEmail("sending", new Date("2026-12-16T11:55:00Z"), now)).toBe(true);
  });

  it("formats report subjects and HTML headings without raw URLs that email gateways rewrite", () => {
    expect(formatDomainForEmailSubject("https://usdvt.com/")).toBe("usdvt · com");
    expect(formatDomainForEmailSubject("https://www.vermontstatebank.com/loans")).toBe("vermontstatebank · com");
    expect(formatDomainForEmailSubject("https://testlive.vermontstatebank.com/")).toBe("testlive · vermontstatebank · com");

    const vibeSubject = formatWebsiteReportSubject("https://usdvt.com/", 88, "vibe2a");
    expect(vibeSubject).toBe("Vibe2A Website Report: usdvt · com - Score 88/100");
    expect(vibeSubject).not.toMatch(/https?:\/\//i);
    expect(vibeSubject).not.toContain("usdvt.com");

    const trifusedSubject = formatWebsiteReportSubject("https://usdvt.com/", 88, "trifused");
    expect(trifusedSubject).toBe("Website Report Card: usdvt · com - Score 88/100");

    expect(formatDomainForEmailHtml("https://usdvt.com/")).toBe("usdvt<span>.</span>com");
    expect(formatDomainForEmailHtml("https://usdvt.com/pricing/")).toBe("usdvt<span>.</span>com/pricing");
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
    expect(html).toContain("example<span>.</span>com");
    expect(html).not.toContain(">https://example.com<");
    expect(html).toContain('href="https://vibe2a.com/report/test-share-token"');
    expect(html).toContain("Vibe2A by TriFused");
    expect(html).toContain("requested or scheduled");
    expect(html).not.toContain('href="#"');
    expect(html).not.toContain("subscribed to website report updates");
  });
});
