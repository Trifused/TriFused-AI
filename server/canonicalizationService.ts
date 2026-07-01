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
  error?: string;
}

async function followRedirects(startUrl: string): Promise<HopResult> {
  const chain: string[] = [startUrl];
  let currentUrl = startUrl;

  for (let i = 0; i < MAX_HOPS; i++) {
    const validation = await validateUrlForSSRF(currentUrl);
    if (!validation.valid) {
      return { finalUrl: currentUrl, hops: i, chain, loop: false, error: "SSRF blocked: " + validation.error };
    }

    const parsed = new URL(currentUrl);
    const protocol = parsed.protocol === "https:" ? "https" : "http";
    const hostname = parsed.hostname;
    const pinnedIp = validation.resolvedIp || hostname;
    const path = parsed.pathname + parsed.search || "/";

    let status: number;
    let location: string | null;

    try {
      const resp = await pinnedFetch(hostname, pinnedIp, protocol, HOP_TIMEOUT_MS, path, "HEAD");
      status = resp.status;
      location = resp.location;
    } catch {
      return { finalUrl: currentUrl, hops: i, chain, loop: false, error: "Hop failed" };
    }

    if (status >= 300 && status < 400 && location) {
      const nextUrl = new URL(location, currentUrl).toString();
      if (chain.includes(nextUrl)) {
        return { finalUrl: nextUrl, hops: i + 1, chain: [...chain, nextUrl], loop: true };
      }
      chain.push(nextUrl);
      currentUrl = nextUrl;
    } else {
      return { finalUrl: currentUrl, hops: i, chain, loop: false };
    }
  }

  return { finalUrl: currentUrl, hops: MAX_HOPS, chain, loop: false, error: "Too many redirects" };
}

export async function analyzeCanonicalization(
  url: string,
  canonicalTagHref: string | null
): Promise<CanonicalCheckResult> {
  const checks = {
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
    const parsedInput = new URL(url);
    const inputHostname = parsedInput.hostname;
    const hasWww = inputHostname.startsWith("www.");

    // Follow the primary URL redirect chain
    const primaryResult = await followRedirects(url);
    details.finalUrl = primaryResult.finalUrl;
    details.redirectHops = primaryResult.hops;
    details.redirectChain = primaryResult.chain;
    if (primaryResult.error) details.error = primaryResult.error;

    checks.noRedirectLoop = !primaryResult.loop;
    checks.redirectHopsAcceptable = primaryResult.hops <= 2;

    // Check 1: HTTP → HTTPS
    // Probe the http:// variant regardless of input protocol, and see if it lands on https://
    try {
      const httpVariantUrl = new URL(url);
      httpVariantUrl.protocol = "http:";
      const httpResult = await followRedirects(httpVariantUrl.toString());
      if (httpResult.finalUrl) {
        const finalParsed = new URL(httpResult.finalUrl);
        checks.httpToHttpsRedirect = finalParsed.protocol === "https:";
      }
    } catch {
      // If probing fails, fall back to checking the primary result
      if (details.finalUrl) {
        checks.httpToHttpsRedirect = new URL(details.finalUrl).protocol === "https:";
      }
    }

    // Check 2: WWW consolidation
    // Probe the opposite www/non-www variant and verify both converge to the same canonical host
    try {
      let oppositeUrl: string;
      if (hasWww) {
        oppositeUrl = url.replace(/^(https?:\/\/)www\./, "$1");
      } else {
        const parsed = new URL(url);
        parsed.hostname = "www." + parsed.hostname;
        oppositeUrl = parsed.toString();
      }
      const oppositeResult = await followRedirects(oppositeUrl);
      if (oppositeResult.finalUrl && details.finalUrl) {
        const oppFinal = new URL(oppositeResult.finalUrl);
        const priFinal = new URL(details.finalUrl);
        // Both should converge to the same hostname (modulo www prefix)
        checks.wwwConsolidated =
          oppFinal.hostname.replace(/^www\./, "") === priFinal.hostname.replace(/^www\./, "");
      } else {
        checks.wwwConsolidated = false;
      }
    } catch {
      checks.wwwConsolidated = false;
    }

    // Canonical tag checks
    if (canonicalTagHref && canonicalTagHref.trim() !== "") {
      checks.canonicalTagExists = true;

      try {
        const canonUrl = new URL(canonicalTagHref, url);
        const canonStr = canonUrl.toString();
        checks.canonicalTagValid = true;

        // Self-referencing: canonical hostname and path match the input URL
        const inputNorm = new URL(url);
        const canonNorm = new URL(canonStr);
        const sameHost =
          canonNorm.hostname.replace(/^www\./, "") === inputNorm.hostname.replace(/^www\./, "");
        const samePath =
          (canonNorm.pathname || "/") === (inputNorm.pathname || "/") ||
          canonNorm.pathname === "/" ||
          inputNorm.pathname === "/";
        checks.canonicalIsSelfReferencing = sameHost && samePath;

        // Canonical matches final URL after redirects
        if (details.finalUrl) {
          const finalParsed = new URL(details.finalUrl);
          checks.canonicalMatchesFinalUrl =
            canonNorm.hostname.replace(/^www\./, "") ===
              finalParsed.hostname.replace(/^www\./, "") &&
            (canonNorm.pathname || "/") === (finalParsed.pathname || "/");
        } else {
          checks.canonicalMatchesFinalUrl = checks.canonicalIsSelfReferencing;
        }
      } catch {
        checks.canonicalTagValid = false;
        checks.canonicalIsSelfReferencing = false;
        checks.canonicalMatchesFinalUrl = false;
      }
    }
  } catch (err: any) {
    details.error = err?.message || "Analysis failed";
    // Partial results; keep defaults (false) for unchecked items
    checks.noRedirectLoop = true;
    checks.redirectHopsAcceptable = true;
  }

  const weights: Record<keyof typeof checks, number> = {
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
