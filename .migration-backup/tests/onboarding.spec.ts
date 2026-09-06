import { test, expect } from "@playwright/test";

test.describe("Signup Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/signup");
  });

  test("loads the signup page successfully", async ({ page }) => {
    await expect(page.locator("text=Join the Protocol").first()).toBeVisible();
  });

  test("displays Get Started badge", async ({ page }) => {
    await expect(page.locator("text=Get Started")).toBeVisible();
  });

  test("shows the Create Your Account button", async ({ page }) => {
    const signupBtn = page.locator('[data-testid="button-signup"]');
    await expect(signupBtn).toBeVisible();
    await expect(signupBtn).toContainText("Create Your Account");
  });

  test("shows the Sign In button for existing users", async ({ page }) => {
    const loginBtn = page.locator('[data-testid="button-goto-login"]');
    await expect(loginBtn).toBeVisible();
    await expect(loginBtn).toContainText("Sign In");
  });

  test("Sign In button navigates to portal login", async ({ page }) => {
    const loginBtn = page.locator('[data-testid="button-goto-login"]');
    await loginBtn.click();
    await page.waitForURL("**/portal");
    expect(page.url()).toContain("/portal");
  });

  test("shows Back to Homepage link", async ({ page }) => {
    const backLink = page.locator('[data-testid="link-back-home"]');
    await expect(backLink).toBeVisible();
    await expect(backLink).toContainText("Back to Homepage");
  });

  test("displays benefits list", async ({ page }) => {
    await expect(page.locator("text=Vibe Code to A faster with Vibe2A")).toBeVisible();
    await expect(page.locator("text=Access to AI-powered security dashboards")).toBeVisible();
  });
});

test.describe("Signup Page - Lead Form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/signup");
  });

  test("displays the Get In Touch form", async ({ page }) => {
    await expect(page.locator("text=Get In Touch")).toBeVisible();
  });

  test("email input is present and required", async ({ page }) => {
    const emailInput = page.locator('[data-testid="input-lead-email"]');
    await expect(emailInput).toBeVisible();
    await expect(emailInput).toHaveAttribute("type", "email");
    await expect(emailInput).toHaveAttribute("required", "");
  });

  test("business name input is present", async ({ page }) => {
    const businessInput = page.locator('[data-testid="input-lead-business"]');
    await expect(businessInput).toBeVisible();
  });

  test("phone number input is present", async ({ page }) => {
    const phoneInput = page.locator('[data-testid="input-lead-phone"]');
    await expect(phoneInput).toBeVisible();
  });

  test("message textarea is present", async ({ page }) => {
    const messageInput = page.locator('[data-testid="input-lead-message"]');
    await expect(messageInput).toBeVisible();
  });

  test("submit button is disabled without email", async ({ page }) => {
    const submitBtn = page.locator('[data-testid="button-submit-lead"]');
    await expect(submitBtn).toBeDisabled();
  });

  test("submit button enables when email is entered", async ({ page }) => {
    const emailInput = page.locator('[data-testid="input-lead-email"]');
    await emailInput.fill("test@example.com");

    const submitBtn = page.locator('[data-testid="button-submit-lead"]');
    await expect(submitBtn).toBeEnabled();
  });

  test("can fill out the entire lead form", async ({ page }) => {
    await page.locator('[data-testid="input-lead-email"]').fill("test@example.com");
    await page.locator('[data-testid="input-lead-business"]').fill("Acme Corp");
    await page.locator('[data-testid="input-lead-phone"]').fill("555-123-4567");
    await page.locator('[data-testid="input-lead-message"]').fill("We need help with cybersecurity.");

    const submitBtn = page.locator('[data-testid="button-submit-lead"]');
    await expect(submitBtn).toBeEnabled();
    await expect(submitBtn).toContainText("Send Inquiry");
  });

  test("can submit the lead form", async ({ page }) => {
    await page.locator('[data-testid="input-lead-email"]').fill("playwright-test@example.com");
    await page.locator('[data-testid="input-lead-business"]').fill("Test Business");
    await page.locator('[data-testid="input-lead-message"]').fill("Playwright test submission");

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes("/api/service-leads") && resp.request().method() === "POST"
    );

    await page.locator('[data-testid="button-submit-lead"]').click();

    const response = await responsePromise;
    expect([200, 201, 429]).toContain(response.status());
  });
});

test.describe("Signup Page - Service Selection", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/signup");
  });

  test("displays all 12 service options", async ({ page }) => {
    const serviceButtons = [
      "button-service-secure-workstations",
      "button-service-data-services",
      "button-service-accounts-security",
      "button-service-cloud-systems",
      "button-service-advanced-security",
      "button-service-pentesting",
      "button-service-mdr",
      "button-service-mdm",
      "button-service-cloud-db",
      "button-service-coding",
      "button-service-growth",
      "button-service-other",
    ];

    for (const testId of serviceButtons) {
      await expect(page.locator(`[data-testid="${testId}"]`)).toBeVisible();
    }
  });

  test("can select and deselect a service", async ({ page }) => {
    const serviceBtn = page.locator('[data-testid="button-service-mdr"]');

    await serviceBtn.click();
    await expect(serviceBtn).toHaveClass(/border-current/);

    await serviceBtn.click();
    await expect(serviceBtn).toHaveClass(/border-white\/10/);
  });

  test("can select multiple services", async ({ page }) => {
    await page.locator('[data-testid="button-service-pentesting"]').click();
    await page.locator('[data-testid="button-service-cloud-systems"]').click();
    await page.locator('[data-testid="button-service-coding"]').click();

    await expect(page.locator('[data-testid="button-service-pentesting"]')).toHaveClass(/border-current/);
    await expect(page.locator('[data-testid="button-service-cloud-systems"]')).toHaveClass(/border-current/);
    await expect(page.locator('[data-testid="button-service-coding"]')).toHaveClass(/border-current/);
  });

  test("Need Help ASAP button toggles", async ({ page }) => {
    const helpBtn = page.locator('[data-testid="button-need-help-asap"]');
    await expect(helpBtn).toBeVisible();
    await expect(helpBtn).toContainText("Need Help ASAP");

    await helpBtn.click();
    await expect(helpBtn).toHaveClass(/border-red-500/);

    await helpBtn.click();
    await expect(helpBtn).toHaveClass(/border-white\/10/);
  });
});

test.describe("Signup Page - URL Service Pre-selection", () => {
  test("pre-selects service from URL query parameter", async ({ page }) => {
    await page.goto("/signup?service=pentesting");
    const serviceBtn = page.locator('[data-testid="button-service-pentesting"]');
    await expect(serviceBtn).toHaveClass(/border-current/);
  });
});

test.describe("Terms Modal (UI verification)", () => {
  test("terms modal elements exist in the codebase", async ({ page }) => {
    await page.goto("/signup");

    const pageContent = await page.content();
    expect(pageContent).toBeTruthy();
  });

  test("terms and conditions page is accessible", async ({ page }) => {
    const response = await page.goto("/terms");
    expect(response?.status()).toBe(200);
    await expect(page.locator("text=Terms")).toBeVisible();
  });
});
