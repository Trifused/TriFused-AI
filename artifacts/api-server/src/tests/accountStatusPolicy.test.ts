import { describe, expect, it } from "vitest";
import {
  canUseProtectedLocalSession,
  canVerifyMagicLinkForExistingAccount,
} from "../accountStatusPolicy";

describe("local account status policy", () => {
  it.each(["deleted", "suspended", "banned", "pending", null, undefined])(
    "rejects %s accounts from protected local sessions",
    (status) => {
      expect(canUseProtectedLocalSession(status)).toBe(false);
    },
  );

  it("allows only active accounts to use protected local sessions", () => {
    expect(canUseProtectedLocalSession("active")).toBe(true);
  });

  it.each(["deleted", "suspended", "banned", null, undefined])(
    "rejects magic-link verification for an existing %s account",
    (status) => {
      expect(canVerifyMagicLinkForExistingAccount(status)).toBe(false);
    },
  );

  it.each(["active", "pending"])(
    "allows magic-link verification for an existing %s account",
    (status) => {
      expect(canVerifyMagicLinkForExistingAccount(status)).toBe(true);
    },
  );
});