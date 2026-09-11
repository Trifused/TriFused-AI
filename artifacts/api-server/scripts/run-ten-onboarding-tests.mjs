import pg from "pg";
import fs from "node:fs/promises";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const baseUrl = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const outputPath = "/tmp/task88-onboarding-results.json";
const sessions = new Map();

const journeys = [
  ["TriFused+tuser1@gmail.com", "https://hubspot.com"],
  ["TriFused+tuser2@gmail.com", "https://semrush.com"],
  ["TriFused+tuser3@gmail.com", "https://ahrefs.com"],
  ["TriFused+tuser4@gmail.com", "https://seoptimer.com"],
  ["TriFused+tuser5@gmail.com", "https://sitechecker.pro"],
  ["TriFused+tuser6@gmail.com", "https://woorank.com"],
  ["TriFused+tuser7@gmail.com", "https://seomator.com"],
  ["TriFused+tuser8@gmail.com", "https://webscore.ai"],
  ["TriFused+tuser9@gmail.com", "https://foglift.io"],
  ["TriFused+tuser10@gmail.com", "https://thehovi.com"],
];

async function request(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}: ${body.slice(0, 300)}`);
  }
  return { response, body: body ? JSON.parse(body) : null };
}

async function query(text, values = []) {
  return (await pool.query(text, values)).rows;
}

async function waitForEmail(type, recipient, metadataEmail) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const rows = await query(
      `select status, resend_id
       from email_logs
       where email_type = $1
         and lower("to") = lower($2)
         and ($3::text is null or lower(metadata->>'email') = lower($3))
       order by sent_at desc
       limit 1`,
      [type, recipient, metadataEmail],
    );
    if (rows[0]) return rows[0];
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return null;
}

async function main() {
  const results = [];
  for (const [email, website] of journeys) {
    console.log(`Starting ${email} → ${website}`);
    const existingUsers = await query(
      `select id from users where lower(email) = lower($1) limit 1`,
      [email],
    );
    const existingGrades = await query(
      `select share_token, overall_score from website_grades
       where lower(email) = lower($1) and url = $2 and user_id is null
       order by created_at desc limit 1`,
      [email, website],
    );
    const grade = existingGrades[0]
      ? { body: { shareToken: existingGrades[0].share_token, overallScore: existingGrades[0].overall_score } }
      : await request("/api/grade", {
          method: "POST",
          body: JSON.stringify({
            url: website,
            email,
            forceRefresh: true,
            useCanonicalCheck: true,
          }),
        });

    await request("/api/auth/magic-link", {
      method: "POST",
      body: JSON.stringify({
        email,
        gradeShareToken: existingUsers[0] ? undefined : grade.body.shareToken,
      }),
    });
    const tokens = await query(
      `select token from magic_link_tokens
       where lower(email) = lower($1) and used_at is null
       order by created_at desc limit 1`,
      [email],
    );
    if (!tokens[0]) throw new Error(`No magic-link token found for ${email}`);

    const verified = await request("/api/auth/verify-magic-link", {
      method: "POST",
      body: JSON.stringify({ token: tokens[0].token }),
    });
    const sessionCookie = verified.response.headers.get("set-cookie")?.split(";")[0];
    if (!sessionCookie) throw new Error(`No session cookie returned for ${email}`);
    sessions.set(email.toLowerCase(), sessionCookie);

    const accountRows = await query(
      `select u.status, u.email_verified, uw.id as website_id, uws.grade_id
       from users u
       left join user_websites uw on uw.user_id = u.id
       left join user_website_scans uws on uws.user_website_id = uw.id
       where lower(u.email) = lower($1)
       order by uws.created_at desc nulls last limit 1`,
      [email],
    );
    const account = accountRows[0];
    const welcome = await waitForEmail("welcome", email, null);
    const notification = await waitForEmail(
      "new_account_notification",
      "trifused@gmail.com",
      email,
    );

    results.push({
      email,
      website,
      score: grade.body.overallScore,
      accountActive: account?.status === "active" && account?.email_verified === 1,
      gradeLinked: Boolean(account?.website_id && account?.grade_id),
      welcomeEmail: welcome?.status || "missing",
      welcomeProviderId: Boolean(welcome?.resend_id),
      adminAlert: notification?.status || "missing",
      adminAlertProviderId: Boolean(notification?.resend_id),
    });
    await fs.writeFile(outputPath, JSON.stringify(results, null, 2));
    console.log(`Completed ${email}`);
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
  console.log(`Saved ${results.length} onboarding results to ${outputPath}`);
}

try {
  await main();
} finally {
  await pool.end();
}