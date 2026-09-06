import { test, expect } from "@playwright/test";

test.describe("Portal Login Page", () => {
  test("loads the login page successfully", async ({ page }) => {
    await page.goto("/portal");
    await expect(page.locator("text=Client Portal").first()).toBeVisible();
  });

  test("displays secure portal badge", async ({ page }) => {
    await page.goto("/portal");
    await expect(page.locator("text=Secure Portal")).toBeVisible();
  });

  test("shows sign in button", async ({ page }) => {
    await page.goto("/portal");
    const loginButton = page.locator('[data-testid="button-login"]');
    await expect(loginButton).toBeVisible();
    await expect(loginButton).toContainText("Sign In Securely");
  });

  test("sign in button triggers login navigation", async ({ page }) => {
    await page.goto("/portal");
    const loginButton = page.locator('[data-testid="button-login"]');

    const [request] = await Promise.all([
      page.waitForRequest((req) => req.url().includes("/api/login")),
      loginButton.click(),
    ]);

    expect(request.url()).toContain("/api/login");
  });

  test("shows signup option for new users", async ({ page }) => {
    await page.goto("/portal");
    const signupButton = page.locator('[data-testid="button-goto-signup"]');
    await expect(signupButton).toBeVisible();
  });

  test("signup button navigates to /signup", async ({ page }) => {
    await page.goto("/portal");
    const signupButton = page.locator('[data-testid="button-goto-signup"]');
    await signupButton.click();
    await page.waitForURL("**/signup");
    expect(page.url()).toContain("/signup");
  });

  test("displays security features", async ({ page }) => {
    await page.goto("/portal");
    await expect(
      page.locator("text=End-to-end encrypted authentication")
    ).toBeVisible();
    await expect(
      page.locator("text=Instant access to your dashboard")
    ).toBeVisible();
  });
});

test.describe("Dashboard Access", () => {
  test("unauthenticated user visiting /portal/dashboard is redirected to login", async ({
    page,
  }) => {
    await page.goto("/portal/dashboard");
    await page.waitForTimeout(3000);

    const url = page.url();

    const isRedirectedToPortal = url.includes("/portal") && !url.includes("/dashboard");
    const isRedirectedToAuth = url.includes("/api/login") || url.includes("/auth");

    expect(isRedirectedToPortal || isRedirectedToAuth).toBe(true);
  });
});
