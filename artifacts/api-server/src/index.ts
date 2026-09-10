import app from "./app";
import { logger } from "./lib/logger";
import { createServer } from "node:http";
import { registerRoutes } from "./routes/routes";
import { startLeadReportScheduler } from "./leadReportScheduler";
import { startWebsiteReportScheduler } from "./websiteReportScheduler";
import { runMigrations } from "stripe-replit-sync";
import { getStripeSync } from "./stripeClient";
import { installProcessErrorAlerts, sendOperationalAlert } from "./operationalAlertService";

installProcessErrorAlerts();

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const server = createServer(app);

async function initializeStripe() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    logger.warn("DATABASE_URL not set; skipping Stripe initialization");
    return;
  }

  try {
    await runMigrations({ databaseUrl });
    const stripeSync = await getStripeSync();
    const domain = process.env.REPLIT_DOMAINS?.split(",")[0];
    if (domain) {
      await stripeSync.findOrCreateManagedWebhook(
        `https://${domain}/api/stripe/webhook`,
      );
    }
    void stripeSync.syncBackfill().catch((error: unknown) => {
      logger.error({ error }, "Stripe backfill failed");
      void sendOperationalAlert({
        area: "stripe",
        operation: "startup backfill",
        error,
      });
    });
  } catch (error) {
    logger.error({ error }, "Stripe initialization failed");
    void sendOperationalAlert({
      area: "setup",
      operation: "Stripe initialization",
      error,
    });
  }
}

await initializeStripe();
await registerRoutes(server, app);

server.listen(port, "0.0.0.0", () => {
  logger.info({ port }, "Server listening");
  startLeadReportScheduler();
  startWebsiteReportScheduler();
});
