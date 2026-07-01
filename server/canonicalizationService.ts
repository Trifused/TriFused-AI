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
const HOP_TIMEOUT_MS = 8000;

async function followRedirects(startUrl: string): Promise<{
  finalUrl: string;
  hops: number;
  chain: string[];
  loop: boolean;
  error?: string;
}> {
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
    const isHttps = parsedInput.protocol === "https:";
    const hasWww = parsedInput.hostname.startsWith("www.");

    const redirectResult = await followRedirects(url);
    details.finalUrl = redirectResult.finalUrl;
    details.redirectHops = redirectResult.hops;
    details.redirectChain = redirectResult.chain;
    if (redirectResult.error) details.error = redirectResult.error;

    checks.noRedirectLoop = !redirectResult.loop;
    checks.redirectHopsAcceptable = redirectResult.hops <= 2;

    if (details.finalUrl) {
      const finalParsed = new URL(details.finalUrl);
      checks.httpToHttpsRedirect = isHttps || finalParsed.protocol === "https:";

      const finalHasWww = finalParsed.hostname.startsWith("www.");
      checks.wwwConsolidated = hasWww === finalHasWww || (redirectResult.hops > 0);
    } else {
      checks.httpToHttpsRedirect = isHttps;
      checks.wwwConsolidated = true;
    }

    if (canonicalTagHref && canonicalTagHref.trim() !== "") {
      checks.canonicalTagExists = true;

      try {
        const canonUrl = new URL(canonicalTagHref, url);
        const canonStr = canonUrl.toString();
        checks.canonicalTagValid = true;

        const inputNorm = new URL(url);
        const canonNorm = new URL(canonStr);
        const sameHost = inputNorm.hostname === canonNorm.hostname || canonNorm.hostname.replace(/^www\./, "") === inputNorm.hostname.replace(/^www\./, "");
        const samePath = inputNorm.pathname === canonNorm.pathname || canonNorm.pathname === "/" || inputNorm.pathname === "/";
        checks.canonicalIsSelfReferencing = sameHost && samePath;

        if (details.finalUrl) {
          const finalParsed = new URL(details.finalUrl);
          checks.canonicalMatchesFinalUrl =
            canonNorm.hostname.replace(/^www\./, "") === finalParsed.hostname.replace(/^www\./, "") &&
            (canonNorm.pathname === finalParsed.pathname || canonNorm.pathname === "/" && finalParsed.pathname === "/");
        } else {
          checks.canonicalMatchesFinalUrl = checks.canonicalIsSelfReferencing;
        }
      } catch {
        checks.canonicalTagValid = false;
      }
    } else {
      checks.canonicalTagExists = false;
    }
  } catch (err: any) {
    details.error = err?.message || "Analysis failed";
    checks.noRedirectLoop = true;
    checks.redirectHopsAcceptable = true;
  }

  const weights = {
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
