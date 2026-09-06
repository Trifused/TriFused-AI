import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { applyRouteMeta, routeMetaTags, type Vibe2AStats } from "./meta";

async function fetchVibe2AStats(): Promise<Vibe2AStats> {
  const defaults: Vibe2AStats = { scanCount: 100, avgLift: 12, avgFixes: 8 };
  try {
    const [countResult, liftResult, fixesResult] = await Promise.all([
      db.execute(sql`SELECT COUNT(*)::int AS count FROM website_grades`),
      db.execute(sql`
        SELECT COALESCE(ROUND(AVG(lift))::int, 12) AS avg_lift
        FROM (
          SELECT MAX(overall_score) - MIN(overall_score) AS lift
          FROM website_grades
          GROUP BY url
          HAVING COUNT(*) > 1 AND MAX(overall_score) > MIN(overall_score)
        ) improvements
      `),
      db.execute(sql`
        SELECT COALESCE(ROUND(AVG(fail_count))::int, 8) AS avg_fixes
        FROM (
          SELECT (
            SELECT COUNT(*)
            FROM jsonb_array_elements(findings::jsonb) f
            WHERE (f->>'passed')::boolean = false
          )::int AS fail_count
          FROM website_grades
          WHERE findings IS NOT NULL
          ORDER BY created_at DESC
          LIMIT 500
        ) counts
        WHERE fail_count > 0
      `),
    ]);
    return {
      scanCount: parseInt((countResult.rows[0] as any)?.count || '100', 10) || defaults.scanCount,
      avgLift: parseInt((liftResult.rows[0] as any)?.avg_lift || '12', 10) || defaults.avgLift,
      avgFixes: parseInt((fixesResult.rows[0] as any)?.avg_fixes || '8', 10) || defaults.avgFixes,
    };
  } catch {
    return defaults;
  }
}

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (req, res) => {
    const indexPath = path.resolve(distPath, "index.html");
    const route = req.originalUrl.split('?')[0];

    const matchedRoute = Object.keys(routeMetaTags).find(r => route.startsWith(r));

    if (matchedRoute) {
      fs.readFile(indexPath, 'utf8', async (err, html) => {
        if (err) {
          return res.sendFile(indexPath);
        }
        const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
        const host = req.headers['x-forwarded-host'] || req.headers.host || '';
        const baseUrl = `${protocol}://${host}`;

        // For routes that need live stats in the static prerender, fetch them now
        let vibe2aStats: Vibe2AStats | undefined;
        if (matchedRoute === '/vibe2a') {
          vibe2aStats = await fetchVibe2AStats();
        }

        const modifiedHtml = applyRouteMeta(html, req.originalUrl, baseUrl, vibe2aStats);
        res.type('html').send(modifiedHtml);
      });
    } else {
      res.sendFile(indexPath);
    }
  });
}
