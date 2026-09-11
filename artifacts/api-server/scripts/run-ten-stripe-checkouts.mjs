import pg from "pg";
import fs from "node:fs/promises";
import { chromium } from "playwright";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const baseUrl = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const outputPath = "/tmp/task88-stripe-results.json";
const chromiumPath =
  "/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium";
const emails = Array.from(
  { length: 10 },
  (_, index) => `TriFused+tuser${index + 1}@gmail.com`,
);

async function query(text, values = []) {
  return (await pool.query(text, values)).rows;
}

async function jsonRequest(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}: ${text.slice(0, 300)}`);
  }
  return { response, body: text ? JSON.parse(text) : null };
}

async function createSession(email) {
  await jsonRequest("/api/auth/magic-link", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  const rows = await query(
    `select token from magic_link_tokens
     where lower(email) = lower($1) and used_at is null
     order by created_at desc limit 1`,
    [email],
  );
  if (!rows[0]) throw new Error(`No login token found for ${email}`);
  const verified = await jsonRequest("/api/auth/verify-magic-link", {
    method: "POST",
    body: JSON.stringify({ token: rows[0].token }),
  });
  const cookie = verified.response.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error(`No authenticated session created for ${email}`);
  return cookie;
}

async function pay(context, email, cookie) {
  const page = await context.newPage();
  const [name, value] = cookie.split("=");
  await context.addCookies([
    {
      name,
      value,
      domain: new URL(baseUrl).hostname,
      path: "/",
      secure: true,
      httpOnly: true,
    },
  ]);
  await page.goto(`${baseUrl}/api/checkout/vibe2a-year`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  if (!page.url().includes("/cs_test_")) {
    throw new Error(`Checkout was not test mode for ${email}`);
  }
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="cardNumber"]').fill("4242424242424242");
  await page.locator('input[name="cardExpiry"]').fill("1234");
  await page.locator('input[name="cardCvc"]').fill("123");
  await page.locator('input[name="billingName"]').fill("TriFused Test User");
  const postal = page.locator('input[name="billingPostalCode"]');
  if (await postal.isVisible()) await postal.fill("94105");
  const link = page.locator('input[name="enableStripePass"]');
  if ((await link.count()) && (await link.isChecked())) await link.uncheck();
  await page.getByRole("button", { name: /subscribe/i }).click();
  await page.waitForURL(/\/checkout\/success\?session_id=cs_test_/, {
    timeout: 90_000,
  });
  const sessionId = new URL(page.url()).searchParams.get("session_id");
  await page.close();
  if (!sessionId?.startsWith("cs_test_")) {
    throw new Error(`Missing test checkout session for ${email}`);
  }
  return sessionId;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: chromiumPath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const results = [];
  try {
    for (const email of emails) {
      console.log(`Starting test checkout for ${email}`);
      const linked = await query(
        `select stripe_customer_id, stripe_subscription_id
         from users where lower(email) = lower($1) limit 1`,
        [email],
      );
      if (linked[0]?.stripe_subscription_id) {
        results.push({ email, checkout: "previously_completed", linked: true });
        continue;
      }

      const cookie = await createSession(email);
      const completed = await query(
        `select id from stripe.checkout_sessions
         where lower(coalesce(customer_email, customer_details->>'email', '')) = lower($1)
           and status = 'complete'
           and payment_status = 'paid'
           and livemode = false
         order by created desc limit 1`,
        [email],
      );
      let sessionId = completed[0]?.id;
      if (!sessionId) {
        const context = await browser.newContext();
        sessionId = await pay(context, email, cookie);
        await context.close();
      }
      const link = await jsonRequest("/api/link-purchase", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ sessionId }),
      });
      const updated = await query(
        `select stripe_customer_id, stripe_subscription_id
         from users where lower(email) = lower($1) limit 1`,
        [email],
      );
      results.push({
        email,
        checkout: "complete",
        linked: Boolean(
          link.body?.success &&
            updated[0]?.stripe_customer_id &&
            updated[0]?.stripe_subscription_id,
        ),
      });
      await fs.writeFile(outputPath, JSON.stringify(results, null, 2));
      console.log(`Completed test checkout for ${email}`);
    }
  } finally {
    await browser.close();
  }
  console.log(`Saved ${results.length} Stripe results to ${outputPath}`);
}

try {
  await main();
} finally {
  await pool.end();
}