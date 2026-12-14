import type { NextFunction, Request, Response } from "express";

export const MCP_JSON_RPC_PATHS = new Set(["/api/mcp", "/mcp/v1"]);

/**
 * express.json() rejects malformed bodies before any route runs, and the
 * default handler answers with an HTML page. MCP clients expect a JSON-RPC
 * parse error (-32700) instead, so translate it for the MCP endpoints only.
 */
export function mcpJsonParseErrorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (err?.type === "entity.parse.failed" && MCP_JSON_RPC_PATHS.has(req.path)) {
    return res.status(400).json({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: request body is not valid JSON" },
    });
  }
  return next(err);
}
