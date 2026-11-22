import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { insertContactSubmissionSchema } from "@workspace/db/schema";
import { Vibe2AAnalyzeRequestSchema } from "../shared/vibe2a";
import { z } from "zod";
import protobuf from "protobufjs";

describe("security dependency upgrade compatibility", () => {
  it("preserves CommonJS OAuth query parsing with the patched ESM decoder", () => {
    const require = createRequire(import.meta.url);
    const oauthRequire = createRequire(require.resolve("intuit-oauth"));
    const queryString = oauthRequire("query-string");

    expect(
      { ...queryString.parse("code=hello%20world&realmId=123&scope=a%2Bb") },
    ).toEqual({ code: "hello world", realmId: "123", scope: "a+b" });
    expect(() => queryString.parse("code=%E0%A4%A")).not.toThrow();
  });

  it("keeps generated database insert schemas working with patched Zod", () => {
    const result = insertContactSubmissionSchema.safeParse({
      name: "Test",
      email: "test@example.com",
      message: "A test message",
    });
    expect(result.success).toBe(true);
    expect(insertContactSubmissionSchema.safeParse({}).success).toBe(false);
  });

  it("exposes structured errors for invalid analysis requests", () => {
    const result = Vibe2AAnalyzeRequestSchema.safeParse({ url: "not-a-url" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
      expect(result.error.issues[0].path).toEqual(["url"]);
    }
  });

  it("accepts boolean compliance maps and rejects non-boolean values", () => {
    const compliance = z.record(z.string(), z.boolean());
    expect(compliance.parse({ gdpr: true, ada: false })).toEqual({
      gdpr: true,
      ada: false,
    });
    expect(compliance.safeParse({ gdpr: "true" }).success).toBe(false);
  });

  it("round-trips protobuf messages after the patched runtime upgrade", () => {
    const root = protobuf.parse(
      'syntax = "proto3"; message Check { string url = 1; bool ok = 2; }',
    ).root;
    const type = root.lookupType("Check");
    const value = { url: "https://example.com", ok: true };
    const encoded = type.encode(type.create(value)).finish();
    expect(type.toObject(type.decode(encoded))).toEqual(value);
  });
});
