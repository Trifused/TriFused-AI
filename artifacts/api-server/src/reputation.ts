import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";

export const REPUTATION_VERSION = 2;
const providers = [
  { zone: "zen.spamhaus.org", codes: [2, 3, 4, 9, 10, 11] },
  { zone: "bl.spamcop.net", codes: [2] },
  { zone: "b.barracudacentral.org", codes: [2] },
];
type Status = "listed" | "clean" | "unknown";
export interface ReputationDetail {
  version: number;
  blacklist: string;
  status: Status;
  listed: boolean;
  answers: string[];
  reason?: string;
}
export function hasCurrentReputation(details: unknown): boolean {
  return Array.isArray(details) && details.length === providers.length &&
    providers.every(({ zone }) => details.some(d =>
      d?.version === REPUTATION_VERSION && d.blacklist === zone));
}

export async function checkBlacklists(
  ip: string | null,
  resolve?: (name: string) => Promise<string[]>,
) {
  // Use bounded DNS queries; DNSBLs below accept IPv4 only.
  const resolver = new Resolver({ timeout: 2000, tries: 1 });
  const lookup = resolve ?? ((name: string) => resolver.resolve4(name));
  const blacklistDetails: ReputationDetail[] = await Promise.all(providers.map(async provider => {
    const detail: ReputationDetail = {
      version: REPUTATION_VERSION, blacklist: provider.zone,
      status: "unknown", listed: false, answers: [],
    };
    if (!ip || isIP(ip) !== 4) return { ...detail, reason: "No supported IPv4 address" };
    try {
      detail.answers = await lookup(`${ip.split(".").reverse().join(".")}.${provider.zone}`);
      // Provider error codes (notably 127.255.255.254/255) are NOT listings.
      detail.listed = detail.answers.some(answer =>
        provider.codes.some(code => answer === `127.0.0.${code}`));
      detail.status = detail.listed ? "listed" : "unknown";
      if (!detail.listed) detail.reason = "Unrecognized or provider access/error response";
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOTFOUND" || code === "ENODATA") detail.status = "clean";
      else detail.reason = code || "DNS query failed";
    }
    return detail;
  }));
  const blacklistStatus: Status = blacklistDetails.some(d => d.status === "listed")
    ? "listed" : blacklistDetails.every(d => d.status === "clean") ? "clean" : "unknown";
  return { blacklistStatus, blacklistDetails };
}

// Old records contain no DNS answers, so their conclusions cannot be verified.
// Keep historical scores intact rather than guessing how clamped deductions applied.
export function withVerifiedReputation<T extends {
  blacklistStatus?: string | null; blacklistDetails?: unknown; findings?: unknown;
}>(grade: T): T {
  if (hasCurrentReputation(grade.blacklistDetails) || !grade.blacklistStatus) return grade;
  const findings = Array.isArray(grade.findings) ? grade.findings.filter(f =>
    !/^Domain IP (listed on|not on any checked blacklists)/.test(f.issue || "")) : [];
  findings.push({
    category: "security", issue: "Historical reputation check needs a rescan",
    impact: "This saved score may include an obsolete reputation penalty; it has not been recalculated.",
    priority: "optional", passed: true,
    howToFix: "Run a new scan to verify hosting IP reputation and calculate a current score.",
  });
  return { ...grade, blacklistStatus: "unknown", blacklistDetails: [], findings };
}
