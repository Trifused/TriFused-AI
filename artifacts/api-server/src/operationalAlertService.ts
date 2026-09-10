import { getResendClient } from "./emailService";
import { logger } from "./lib/logger";

type AlertArea = "stripe" | "setup" | "workflow";

export interface OperationalAlert {
  area: AlertArea;
  operation: string;
  error: unknown;
  context?: Record<string, string | number | boolean | null | undefined>;
}

const ALERT_COOLDOWN_MS = 15 * 60 * 1000;
const lastSentAt = new Map<string, number>();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`.slice(0, 2000);
  }
  return String(error).slice(0, 2000);
}

function alertRecipients(): string[] {
  return (process.env.OPS_ALERT_EMAILS || "trifused@gmail.com")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

export async function sendOperationalAlert(alert: OperationalAlert): Promise<boolean> {
  const errorMessage = describeError(alert.error);
  const dedupeKey = `${alert.area}:${alert.operation}:${errorMessage}`;
  const now = Date.now();
  const previous = lastSentAt.get(dedupeKey);

  if (previous && now - previous < ALERT_COOLDOWN_MS) {
    logger.warn({ area: alert.area, operation: alert.operation }, "Operational alert suppressed by cooldown");
    return false;
  }

  lastSentAt.set(dedupeKey, now);

  try {
    const { client, fromEmail } = await getResendClient();
    const environment = process.env.REPLIT_DEPLOYMENT === "1" ? "production" : process.env.NODE_ENV || "unknown";
    const contextRows = Object.entries(alert.context || {})
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `<tr><td style="padding:6px 12px;color:#94a3b8">${escapeHtml(key)}</td><td style="padding:6px 12px;color:#fff">${escapeHtml(String(value))}</td></tr>`)
      .join("");

    const result = await client.emails.send({
      from: fromEmail?.includes("mailout1.trifused.com")
        ? fromEmail
        : "TriFused <noreply@mailout1.trifused.com>",
      to: alertRecipients(),
      subject: `[TriFused ${environment}] ${alert.area.toUpperCase()} error: ${alert.operation}`,
      html: `
        <div style="font-family:Arial,sans-serif;background:#0f172a;color:#fff;padding:28px">
          <h1 style="font-size:22px;color:#22d3ee">TriFused operational alert</h1>
          <table style="border-collapse:collapse">
            <tr><td style="padding:6px 12px;color:#94a3b8">Area</td><td style="padding:6px 12px">${escapeHtml(alert.area)}</td></tr>
            <tr><td style="padding:6px 12px;color:#94a3b8">Operation</td><td style="padding:6px 12px">${escapeHtml(alert.operation)}</td></tr>
            <tr><td style="padding:6px 12px;color:#94a3b8">Environment</td><td style="padding:6px 12px">${escapeHtml(environment)}</td></tr>
            <tr><td style="padding:6px 12px;color:#94a3b8">Time</td><td style="padding:6px 12px">${new Date().toISOString()}</td></tr>
            ${contextRows}
          </table>
          <pre style="white-space:pre-wrap;background:#020617;border:1px solid #334155;border-radius:8px;padding:16px;color:#fecaca">${escapeHtml(errorMessage)}</pre>
        </div>
      `,
    });

    if (result.error) {
      throw new Error(result.error.message);
    }
    logger.info(
      { area: alert.area, operation: alert.operation, recipientCount: alertRecipients().length },
      "Operational alert sent",
    );
    return true;
  } catch (alertError) {
    lastSentAt.delete(dedupeKey);
    logger.error({ alertError, area: alert.area, operation: alert.operation }, "Failed to send operational alert");
    return false;
  }
}

export function installProcessErrorAlerts(): void {
  process.on("unhandledRejection", (error) => {
    logger.error({ error }, "Unhandled promise rejection");
    void sendOperationalAlert({
      area: "workflow",
      operation: "unhandled promise rejection",
      error,
    });
  });

  process.on("uncaughtException", (error) => {
    logger.fatal({ error }, "Uncaught exception");
    void sendOperationalAlert({
      area: "workflow",
      operation: "uncaught exception",
      error,
    }).finally(() => process.exit(1));
  });
}