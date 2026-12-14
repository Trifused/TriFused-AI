import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { logger } from "./lib/logger";
import { WebhookHandlers } from "./webhookHandlers";
import { sendOperationalAlert } from "./operationalAlertService";
import { mcpJsonParseErrorHandler } from "./lib/mcpJsonParseError";

const app: Express = express();
app.disable("x-powered-by");

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());

app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const signature = req.headers["stripe-signature"];
    if (!signature) {
      return res.status(400).json({ error: "Missing stripe-signature" });
    }

    try {
      const value = Array.isArray(signature) ? signature[0] : signature;
      if (!Buffer.isBuffer(req.body)) {
        return res.status(500).json({ error: "Webhook processing error" });
      }
      await WebhookHandlers.processWebhook(req.body, value);
      return res.status(200).json({ received: true });
    } catch (error) {
      req.log.error({ error }, "Stripe webhook failed");
      void sendOperationalAlert({
        area: "stripe",
        operation: "webhook processing",
        error,
      });
      return res.status(400).json({ error: "Webhook processing error" });
    }
  },
);

app.use(express.json());
// MCP clients expect a JSON-RPC parse error, not Express's HTML 400 page.
app.use(mcpJsonParseErrorHandler);
app.use(express.urlencoded({ extended: true }));

app.get("/api/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

export default app;
