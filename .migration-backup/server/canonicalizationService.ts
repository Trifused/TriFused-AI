import { validateUrlForSSRF, pinnedFetch } from "./utils/ssrfProtection";

export interface CanonicalCheckResult {
  score: number;
  checks: {
    canonicalTagExists: boolean;
    canonicalTagValid: boolean;
    canonicalIsSelfReferencing: boolean;
    httpToHttpsRedirect: boolean;
    wwwConsolidated: boolean;
    redirectHopsAcceptable: boolean;
    noRedirectLoop: boolean;
    canonicalMatchesFinalUrl: boolean;
  };
  details: {
    canonicalHref: string | null;
    finalUrl: string | null;
    redirectHops: number;
    redirectChain: string[];
    error?: string;
  };
}

const MAX_HOPS = 5;
const HOP_TIMEOUT_MS = 10000;

interface HopResult {
  finalUrl: string;
  hops: number;
  chain: string[];
  loop: boolean;
  ssrfBlocked: boolean;
  error?: string;
}

async function followRedirects(startUrl: string): Promise<HopResult> {
  const chain: string[] = [startUrl];
  let currentUrl = startUrl;

  for (let i = 0; i < MAX_HOPS; i++) {
    const validation = await validateUrlForSSRF(currentUrl);
    if (!validation.valid) {
      return { finalUrl: currentUrl, hops: i, chain, loop: false, ssrfBlocked: true, error: "SSRF blocked: " + validation.error };
    }

    const parsed = new URL(currentUrl);
    const protocol = parsed.protocol === "https:" ? "https" : "http";
    const hostname = parsed.hostname;
    const pinnedIp = validation.resolvedIp || hostname;
    const path = (parsed.pathname + parsed.search) || "/";

    let status: number;
    let location: string | null;

    try {
      const resp = await pinnedFetch(hostname, pinnedIp, protocol, HOP_TIMEOUT_MS, path, "HEAD");
      status = resp.status;
      location = resp.location;
    } catch {
      return { finalUrl: currentUrl, hops: i, chain, loop: false, ssrfBlocked: false, error: "Hop failed" };
    }

    if (status >= 300 && status < 400 && location) {
      const nextUrl = new URL(location, currentUrl).toString();
      if (chain.includes(nextUrl)) {
        return { finalUrl: nextUrl, hops: i + 1, chain: [...chain, nextUrl], loop: true, ssrfBlocked: false };
      }
      chain.push(nextUrl);
      currentUrl = nextUrl;
    } else {
      return { finalUrl: currentUrl, hops: i, chain, loop: false, ssrfBlocked: false };
    }
  }

  return { finalUrl: currentUrl, hops: MAX_HOPS, chain, loop: false, ssrfBlocked: false, error: "Too many redirects" };
}

/**
 * Probes the http:// variant of the URL (single HEAD request) and checks whether
 * the server responds with a 3xx redirect whose Location points to https://.
 */
async function probeHttpToHttps(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url);
    parsed.protocol = "http:";
    const httpUrl = parsed.toString();
    const validation = await validateUrlForSSRF(httpUrl);
    if (!validation.valid) return false;
    const hostname = parsed.hostname;
    const pinnedIp = validation.resolvedIp || hostname;
    const path = (parsed.pathname + parsed.search) || "/";
    const resp = await pinnedFetch(hostname, pinnedIp, "http", HOP_TIMEOUT_MS, path, "HEAD");
    if (resp.status >= 300 && resp.status < 400 && resp.location) {
      const locationUrl = new URL(resp.location, httpUrl);
      return locationUrl.protocol === "https:";
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Probes the opposite www/non-www variant (single HEAD request) and checks whether
 * the server responds with a 3xx redirect that resolves to the same root hostname.
 */
async function probeWwwConsolidation(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url);
    const hasWww = parsed.hostname.startsWith("www.");
    const oppositeHostname = hasWww
      ? parsed.hostname.slice(4)
      : "www." + parsed.hostname;

    const oppositeUrl = new URL(url);
    oppositeUrl.hostname = oppositeHostname;
    const oppositeStr = oppositeUrl.toString();

    const validation = await validateUrlForSSRF(oppositeStr);
    if (!validation.valid) return false;

    const pinnedIp = validation.resolvedIp || oppositeHostname;
    const protocol = parsed.protocol === "https:" ? "https" : "http";
    const path = (parsed.pathname + parsed.search) || "/";

    const resp = await pinnedFetch(oppositeHostname, pinnedIp, protocol, HOP_TIMEOUT_MS, path, "HEAD");
    if (resp.status >= 300 && resp.status < 400 && resp.location) {
      const locationUrl = new URL(resp.location, oppositeStr);
      // Both root hostnames (stripped of www.) should match
      return locationUrl.hostname.replace(/^www\./, "") === parsed.hostname.replace(/^www\./, "");
    }
    return false;
  } catch {
    return false;
  }
}

export async function analyzeCanonicalization(
  url: string,
  canonicalTagHref: string | null
): Promise<CanonicalCheckResult> {
  // Default all checks to false — ensures SSRF-blocked paths don't award points
  const checks: CanonicalCheckResult["checks"] = {
    canonicalTagExists: false,
    canonicalTagValid: false,
    canonicalIsSelfReferencing: false,
    httpToHttpsRedirect: false,
    wwwConsolidated: false,
    redirectHopsAcceptable: false,
    noRedirectLoop: false,
    canonicalMatchesFinalUrl: false,
  };

  const details: CanonicalCheckResult["details"] = {
    canonicalHref: canonicalTagHref,
    finalUrl: null,
    redirectHops: 0,
    redirectChain: [],
  };

  try {
    // --- Primary redirect chain ---
    const primaryResult = await followRedirects(url);
    details.finalUrl = primaryResult.finalUrl;
    details.redirectHops = primaryResult.hops;
    details.redirectChain = primaryResult.chain;
    if (primaryResult.error) details.error = primaryResult.error;

    // SSRF-blocked: neither loop nor hop-count checks can be trusted → leave as false
    if (!primaryResult.ssrfBlocked) {
      checks.noRedirectLoop = !primaryResult.loop;
      // Only award "acceptable hops" if chain fully resolved without being SSRF-blocked or erroring
      checks.redirectHopsAcceptable = !primaryResult.error && primaryResult.hops <= 2;
    }

    // --- HTTP → HTTPS (actual redirect check) ---
    checks.httpToHttpsRedirect = await probeHttpToHttps(url);

    // --- WWW consolidation (actual redirect check) ---
    checks.wwwConsolidated = await probeWwwConsolidation(url);

    // --- Canonical tag checks ---
    if (canonicalTagHref && canonicalTagHref.trim() !== "") {
      checks.canonicalTagExists = true;

      try {
        const canonUrl = new URL(canonicalTagHref, url);
        const canonStr = canonUrl.toString();
        checks.canonicalTagValid = true;

        // Self-referencing: compare canonical against the FINAL URL (after redirects)
        const compareAgainst = details.finalUrl || url;
        const finalNorm = new URL(compareAgainst);
        const canonNorm = new URL(canonStr);

        const sameHost =
          canonNorm.hostname.replace(/^www\./, "") === finalNorm.hostname.replace(/^www\./, "");
        const samePath =
          (canonNorm.pathname || "/") === (finalNorm.pathname || "/");
        checks.canonicalIsSelfReferencing = sameHost && samePath;

        // Canonical matches final URL
        checks.canonicalMatchesFinalUrl =
          canonNorm.hostname.replace(/^www\./, "") === finalNorm.hostname.replace(/^www\./, "") &&
          (canonNorm.pathname || "/") === (finalNorm.pathname || "/");
      } catch {
        // canonical href is not a parseable URL — checks 2/3/8 stay false
      }
    }
    // When canonicalTagHref is absent/empty: checks 1/2/3/8 stay false (no canonical)

  } catch (err: any) {
    details.error = err?.message || "Analysis failed";
    // All checks stay false (fail-closed)
  }

  const weights: Record<keyof CanonicalCheckResult["checks"], number> = {
    canonicalTagExists: 10,
    canonicalTagValid: 10,
    canonicalIsSelfReferencing: 20,
    httpToHttpsRedirect: 15,
    wwwConsolidated: 15,
    redirectHopsAcceptable: 10,
    noRedirectLoop: 10,
    canonicalMatchesFinalUrl: 10,
  };

  let score = 0;
  for (const [key, weight] of Object.entries(weights)) {
    if (checks[key as keyof typeof checks]) score += weight;
  }

  return { score, checks, details };
}
