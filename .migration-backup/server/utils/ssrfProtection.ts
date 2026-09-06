import dns from "dns/promises";
import net from "net";
import http from "node:http";
import https from "node:https";

function isPrivateIPv4(ip: string): boolean {
  if (!net.isIPv4(ip)) return false;
  const parts = ip.split(".").map(Number);
  if (parts[0] === 10) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  if (parts[0] === 127) return true;
  if (parts[0] === 0) return true;
  if (parts[0] === 169 && parts[1] === 254) return true;
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^\[|\]$/g, "");

  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fe80:")) return true;
  if (normalized.startsWith("fc00:") || normalized.startsWith("fd")) return true;

  // IPv4-mapped IPv6 in dotted-decimal form: ::ffff:127.0.0.1
  const dottedMatch = normalized.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (dottedMatch) {
    return isPrivateIPv4(dottedMatch[1]);
  }

  // IPv4-mapped IPv6 in hex-group form: ::ffff:7f00:1 (two 16-bit groups)
  // Maps as: AABB:CCDD -> A.B.C.D where each byte is two hex digits
  const hexGroupMatch = normalized.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexGroupMatch) {
    const high = parseInt(hexGroupMatch[1], 16);
    const low = parseInt(hexGroupMatch[2], 16);
    const ipv4 = [
      (high >> 8) & 0xff,
      high & 0xff,
      (low >> 8) & 0xff,
      low & 0xff,
    ].join(".");
    return isPrivateIPv4(ipv4);
  }

  return false;
}

function isPrivateIP(ip: string): boolean {
  if (net.isIPv6(ip)) return isPrivateIPv6(ip);
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  return false;
}

export async function validateUrlForSSRF(
  urlStr: string
): Promise<{ valid: boolean; error?: string; resolvedIp?: string }> {
  try {
    const parsedUrl = new URL(urlStr);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return { valid: false, error: "Only HTTP and HTTPS URLs are allowed" };
    }

    const hostname = parsedUrl.hostname.toLowerCase();

    const blockedHosts = [
      "localhost",
      "127.0.0.1",
      "0.0.0.0",
      "::1",
      "[::1]",
      "metadata.google.internal",
      "169.254.169.254",
    ];
    if (blockedHosts.includes(hostname)) {
      return { valid: false, error: "This URL cannot be used" };
    }

    // Check literal IPv6 addresses (URL format uses brackets: [::1])
    if (hostname.startsWith("[") && hostname.endsWith("]")) {
      const ipv6 = hostname.slice(1, -1);
      if (isPrivateIPv6(ipv6)) {
        return { valid: false, error: "Private IP addresses are not allowed" };
      }
      // Return the raw IPv6 (without brackets) as the resolved address
      return { valid: true, resolvedIp: ipv6 };
    }

    // Check literal IPv4 addresses
    if (net.isIPv4(hostname)) {
      if (isPrivateIPv4(hostname)) {
        return { valid: false, error: "Private IP addresses are not allowed" };
      }
      return { valid: true, resolvedIp: hostname };
    }

    // Check bare IPv6 literals without brackets
    if (net.isIPv6(hostname)) {
      if (isPrivateIPv6(hostname)) {
        return { valid: false, error: "Private IP addresses are not allowed" };
      }
      return { valid: true, resolvedIp: hostname };
    }

    // DNS resolution via system resolver (same code path fetch uses, including /etc/hosts).
    // Fail closed: if the domain cannot be resolved at all, block the request.
    // The first safe address returned here is also exposed as `resolvedIp` so
    // callers can pin their TCP connection to the exact validated address,
    // preventing a DNS-rebinding attack via a second independent lookup.
    try {
      const addrs = await dns.lookup(hostname, { all: true });
      if (addrs.length === 0) {
        return { valid: false, error: "This URL cannot be used" };
      }
      let firstSafeIp: string | undefined;
      for (const { address } of addrs) {
        if (isPrivateIP(address)) {
          console.warn(`[SSRF] Blocked: ${urlStr} resolves to private address ${address}`);
          return { valid: false, error: "This URL cannot be used" };
        }
        if (!firstSafeIp) firstSafeIp = address;
      }
      return { valid: true, resolvedIp: firstSafeIp };
    } catch {
      // DNS lookup failed (NXDOMAIN, network error, etc.) — fail closed
      return { valid: false, error: "This URL cannot be used" };
    }
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }
}

const MAX_REDIRECT_HOPS = 5;

/**
 * Default maximum response body size enforced by safeFetch when the caller
 * passes a maxBodyBytes option.  Individual callers may override this.
 */
export const SAFE_FETCH_DEFAULT_MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * A fetch wrapper that follows redirects only after re-validating each hop
 * with SSRF protection. Use this instead of raw `fetch` for user-supplied URLs.
 *
 * Pass `maxBodyBytes` to reject responses whose Content-Length header exceeds
 * the limit before any body bytes are read.  Callers that need streaming byte
 * caps beyond the Content-Length check should read the response body themselves
 * with a running counter (see pinnedFetchFull for the pattern).
 */
export async function safeFetch(
  url: string,
  options: RequestInit & { maxBodyBytes?: number } = {},
  signal?: AbortSignal
): Promise<Response> {
  const { maxBodyBytes, ...fetchOptions } = options;
  let currentUrl = url;
  let hops = 0;

  while (hops < MAX_REDIRECT_HOPS) {
    const response = await fetch(currentUrl, {
      ...fetchOptions,
      redirect: "manual",
      signal,
    });

    // Not a redirect — enforce Content-Length cap then return
    if (response.status < 300 || response.status >= 400) {
      if (maxBodyBytes !== undefined) {
        const clRaw = response.headers.get("content-length");
        if (clRaw) {
          const cl = parseInt(clRaw, 10);
          if (!isNaN(cl) && cl > maxBodyBytes) {
            throw new Error(
              `safeFetch: response Content-Length ${cl} exceeds limit of ${maxBodyBytes} bytes`
            );
          }
        }
      }
      return response;
    }

    const location = response.headers.get("location");
    if (!location) {
      return response;
    }

    // Resolve relative redirect URLs against the current URL
    const nextUrl = new URL(location, currentUrl).toString();

    // Re-validate the redirect destination before following
    const check = await validateUrlForSSRF(nextUrl);
    if (!check.valid) {
      throw new Error(`SSRF protection blocked redirect to: ${nextUrl}`);
    }

    currentUrl = nextUrl;
    hops++;
  }

  throw new Error("Too many redirects");
}

/**
 * Makes an HTTP request to `hostname` by opening a TCP connection directly to
 * `pinnedIp`, eliminating the second DNS lookup that enables DNS-rebinding
 * attacks.  For HTTPS the hostname is used for both SNI and TLS certificate
 * verification, so the connection is still fully authenticated even though the
 * TCP layer targets the pre-validated IP address.
 *
 * @param path    URL path to request (default "/")
 * @param method  HTTP method (default "HEAD")
 */
export function pinnedFetch(
  hostname: string,
  pinnedIp: string,
  protocol: "http" | "https",
  timeoutMs = 8000,
  path = "/",
  method = "HEAD"
): Promise<{ status: number; location: string | null }> {
  return new Promise((resolve, reject) => {
    function onResponse(res: http.IncomingMessage) {
      clearTimeout(timer);
      res.resume(); // discard body so the socket is released
      resolve({
        status: res.statusCode ?? 0,
        location: (res.headers.location as string | undefined) ?? null,
      });
    }

    function onError(err: Error) {
      clearTimeout(timer);
      reject(err);
    }

    let req: http.ClientRequest;
    if (protocol === "https") {
      req = https.request(
        {
          hostname: pinnedIp,
          port: 443,
          servername: hostname, // SNI + cert verification use the real hostname
          path,
          method,
          headers: { Host: hostname },
        },
        onResponse
      );
    } else {
      req = http.request(
        {
          hostname: pinnedIp,
          port: 80,
          path,
          method,
          headers: { Host: hostname },
        },
        onResponse
      );
    }

    req.on("error", onError);
    // Set timer after req is assigned so req.destroy() is always valid
    const timer = setTimeout(
      () => req.destroy(new Error("pinnedFetch timed out")),
      timeoutMs
    );
    req.end();
  });
}

/**
 * Response-like object returned by pinnedFetchFull.
 */
export interface PinnedResponse {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  location: string | null;
  text(): Promise<string>;
  json<T = unknown>(): Promise<T>;
}

/**
 * Makes a full HTTP request to `urlStr` by opening a TCP connection directly
 * to `pinnedIp`, preventing DNS-rebinding attacks.  The hostname is used for
 * the Host header, SNI, and TLS certificate verification so the connection is
 * fully authenticated despite bypassing the OS resolver.
 *
 * Use this instead of raw `fetch()` when you need the response body and you
 * already have a validated IP from `validateUrlForSSRF`.
 */
/** Maximum response body size (10 MB) enforced by pinnedFetchFull. */
const PINNED_FETCH_MAX_BODY_BYTES = 10 * 1024 * 1024;

export function pinnedFetchFull(
  urlStr: string,
  pinnedIp: string,
  options: {
    headers?: Record<string, string>;
    method?: string;
    signal?: AbortSignal;
    timeoutMs?: number;
    maxBodyBytes?: number;
  } = {}
): Promise<PinnedResponse> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const protocol = parsed.protocol === "https:" ? "https" : "http";
    const hostname = parsed.hostname;
    const port = parsed.port
      ? parseInt(parsed.port, 10)
      : protocol === "https"
      ? 443
      : 80;
    const path = parsed.pathname + parsed.search;
    const method = options.method ?? "GET";
    const timeoutMs = options.timeoutMs ?? 30000;
    const maxBodyBytes = options.maxBodyBytes ?? PINNED_FETCH_MAX_BODY_BYTES;

    const reqHeaders: Record<string, string> = {
      Host: hostname,
      ...(options.headers ?? {}),
    };

    function onResponse(res: http.IncomingMessage) {
      clearTimeout(timer);

      const chunks: Buffer[] = [];
      let bytesReceived = 0;
      res.on("data", (chunk: Buffer) => {
        bytesReceived += chunk.length;
        if (bytesReceived > maxBodyBytes) {
          req.destroy(new Error(`pinnedFetchFull: response body exceeds ${maxBodyBytes} byte limit`));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8");
        const headers: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.headers)) {
          if (typeof v === "string") headers[k.toLowerCase()] = v;
          else if (Array.isArray(v)) headers[k.toLowerCase()] = v.join(", ");
        }
        const status = res.statusCode ?? 0;
        resolve({
          status,
          ok: status >= 200 && status < 300,
          headers,
          location: headers["location"] ?? null,
          text: async () => body,
          json: async () => JSON.parse(body),
        });
      });
      res.on("error", onError);
    }

    function onError(err: Error) {
      clearTimeout(timer);
      reject(err);
    }

    let req: http.ClientRequest;
    if (protocol === "https") {
      req = https.request(
        {
          hostname: pinnedIp,
          port,
          servername: hostname,
          path,
          method,
          headers: reqHeaders,
        },
        onResponse
      );
    } else {
      req = http.request(
        {
          hostname: pinnedIp,
          port,
          path,
          method,
          headers: reqHeaders,
        },
        onResponse
      );
    }

    req.on("error", onError);

    const timer = setTimeout(
      () => req.destroy(new Error("pinnedFetchFull timed out")),
      timeoutMs
    );

    if (options.signal) {
      options.signal.addEventListener("abort", () => {
        req.destroy(new Error("pinnedFetchFull aborted"));
      });
    }

    req.end();
  });
}
