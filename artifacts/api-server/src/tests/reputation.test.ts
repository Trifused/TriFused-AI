import { describe, it, expect } from "vitest";
import { checkBlacklists, hasCurrentReputation, withVerifiedReputation } from "../reputation";

const fail = (code: string) => Promise.reject(Object.assign(new Error(code), { code }));

describe("IP reputation", () => {
  it("does not interpret Spamhaus public-resolver errors as listings", async () => {
    const result = await checkBlacklists("34.111.179.208", name =>
      name.endsWith("spamhaus.org") ? Promise.resolve(["127.255.255.254"]) : fail("ENOTFOUND"));
    expect(result.blacklistStatus).toBe("unknown");
    expect(result.blacklistDetails.filter(d => d.listed)).toHaveLength(0);
    expect(result.blacklistDetails[0].answers).toEqual(["127.255.255.254"]);
    expect(hasCurrentReputation(result.blacklistDetails)).toBe(true);
  });

  it("rejects quota error and arbitrary DNS answers", async () => {
    for (const answer of ["127.255.255.255", "1.2.3.4", "127.0.0.99"]) {
      expect((await checkBlacklists("8.8.8.8", async () => [answer])).blacklistStatus).toBe("unknown");
    }
  });

  it("recognizes documented listings and keeps provider evidence", async () => {
    const result = await checkBlacklists("8.8.8.8", async name => {
      expect(name.startsWith("8.8.8.8.")).toBe(true);
      return ["127.0.0.2"];
    });
    expect(result.blacklistStatus).toBe("listed");
    expect(result.blacklistDetails.every(d => d.listed)).toBe(true);
  });

  it("validates provider-specific codes", async () => {
    const result = await checkBlacklists("1.2.3.4", async name => {
      expect(name.startsWith("4.3.2.1.")).toBe(true);
      return ["127.0.0.10"];
    });
    expect(result.blacklistDetails.map(d => d.status)).toEqual(["listed", "unknown", "unknown"]);
  });

  it("returns clean only when every provider returns a negative response", async () => {
    expect((await checkBlacklists("8.8.8.8", () => fail("ENOTFOUND"))).blacklistStatus).toBe("clean");
    expect((await checkBlacklists("8.8.8.8", () => fail("ENODATA"))).blacklistStatus).toBe("clean");
  });

  it("does not mistake timeouts and resolver failures for clean", async () => {
    for (const code of ["ETIMEOUT", "ECONNREFUSED", "ESERVFAIL", "EREFUSED"]) {
      expect((await checkBlacklists("8.8.8.8", () => fail(code))).blacklistStatus).toBe("unknown");
    }
  });

  it("does not query unsupported or absent addresses", async () => {
    for (const ip of [null, "::1", "invalid"]) {
      expect((await checkBlacklists(ip, async () => { throw new Error("Must not query"); })).blacklistStatus).toBe("unknown");
    }
  });

  it("invalidates legacy cache evidence", () => {
    expect(hasCurrentReputation([])).toBe(false);
    expect(hasCurrentReputation([{ blacklist: "zen.spamhaus.org", listed: true }])).toBe(false);
  });

  it("marks historical reports unverified without inventing a new score", () => {
    const old = { blacklistStatus: "listed", blacklistDetails: [{ listed: true }],
      securityScore: 55, findings: [{ issue: "Domain IP listed on 1 blacklist(s)", passed: false }] };
    const result = withVerifiedReputation(old);
    expect(result.blacklistStatus).toBe("unknown");
    expect(result.securityScore).toBe(55);
    expect(result.findings.some(f => /Domain IP listed/.test(f.issue))).toBe(false);
    expect(result.findings.some(f => /needs a rescan/.test(f.issue))).toBe(true);
    expect(old.blacklistStatus).toBe("listed");
  });

  it("leaves current reports untouched", async () => {
    const result = await checkBlacklists("8.8.8.8", () => fail("ENOTFOUND"));
    expect(withVerifiedReputation(result)).toBe(result);
  });
});
