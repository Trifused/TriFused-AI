import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  applyVibe2AMetadata,
  isVibe2AHost,
  isVibe2ARequest,
  VIBE2A_LLMS_TXT,
  VIBE2A_ROBOTS_TXT,
  VIBE2A_SITEMAP_XML,
} from "./server-meta.mjs";
import { resolveVibe2ADocRoute } from "./vibe2a-docs.mjs";

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://in.heycatch.ai https: wss:",
  "frame-src 'self' https://www.google.com/recaptcha/ https://www.recaptcha.net/recaptcha/ https://js.stripe.com https://hooks.stripe.com",
  "form-action 'self' https://checkout.stripe.com",
  "frame-ancestors 'none'",
].join("; ");

function securityHeaders(pathname) {
  const isEmbeddableGrade = pathname.startsWith("/grade/");
  const contentSecurityPolicy = isEmbeddableGrade
    ? CONTENT_SECURITY_POLICY.replace(
        "frame-ancestors 'none'",
        "frame-ancestors https:",
      )
    : CONTENT_SECURITY_POLICY;

  return {
    "Content-Security-Policy": contentSecurityPolicy,
    "X-Content-Type-Options": "nosniff",
    ...(isEmbeddableGrade ? {} : { "X-Frame-Options": "DENY" }),
  };
}

const HEYCATCH_SHORTLINK_PLATFORMS = {
  x: "x",
  f: "facebook",
  i: "instagram",
  r: "reddit",
  l: "linkedin",
  t: "tiktok",
  y: "youtube",
  h: "threads",
  p: "pinterest",
};

const KNOWN_SPA_ROUTES = new Set([
  "/",
  "/blog",
  "/signup",
  "/auth",
  "/grader",
  "/store",
  "/shop",
  "/products",
  "/checkout/success",
  "/portal",
  "/portal/login",
  "/portal/signup",
  "/portal/dashboard",
  "/portal/admin",
  "/portal/mft",
  "/portal/media",
  "/portal/integrations",
  "/portal/billing",
  "/portal/tokens",
  "/portal/api",
  "/portal/reports",
  "/portal/websites",
  "/portal/library",
  "/media",
  "/privacy",
  "/legal/privacy",
  "/terms",
  "/legal/terms",
  "/cookies",
  "/legal/cookies",
  "/backup-calculator",
  "/docs",
  "/docs/tutorials",
  "/docs/trust-billing",
  "/docs/teams",
  "/docs/changelog",
  "/docs/scoring",
  "/about",
  "/author/lawrence-billinghurst",
  "/contact",
  "/mcp",
  "/mcp-toolbox",
  "/1year",
  "/vibe2a",
  "/developers",
  "/ai",
  "/sma",
  "/api-docs",
]);

const KNOWN_SPA_ROUTE_PATTERNS = [
  /^\/report\/[^/]+$/,
  /^\/products\/[^/]+$/,
  /^\/book\/[^/]+$/,
  /^\/grade\/[^/]+$/,
];

function normalizeRoutePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

export function isKnownSpaRoute(pathname) {
  const normalized = normalizeRoutePath(pathname);
  if (KNOWN_SPA_ROUTES.has(normalized)) return true;
  return KNOWN_SPA_ROUTE_PATTERNS.some((pattern) => pattern.test(normalized));
}

function isMissingFilePath(pathname) {
  if (pathname.startsWith("/.well-known/") || pathname.startsWith("/assets/")) {
    return true;
  }
  const lastSegment = pathname.split("/").pop() || "";
  return /\.[a-z0-9]{1,12}$/i.test(lastSegment);
}

function buildNotFoundHtml(isVibeHost) {
  const brand = isVibeHost ? "Vibe2A by TriFused" : "TriFused";
  const homeLabel = isVibeHost ? "Back to Vibe2A" : "Back to TriFused";
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>404 — Page Not Found | ${brand}</title>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;">
    <main style="max-width:520px;padding:32px 24px;text-align:center;">
      <p style="margin:0 0 8px;font-size:0.875rem;letter-spacing:0.12em;text-transform:uppercase;color:#22d3ee;">404</p>
      <h1 style="margin:0 0 12px;font-size:2rem;color:#ffffff;">Page not found</h1>
      <p style="margin:0 0 24px;color:#94a3b8;line-height:1.6;">The page you requested does not exist on ${brand}.</p>
      <a href="/" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#22d3ee;color:#020617;font-weight:600;text-decoration:none;">${homeLabel}</a>
    </main>
  </body>
</html>`;
}

function safeFilePath(publicDir, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const candidate = path.resolve(publicDir, `.${decodedPath}`);
  const relative = path.relative(publicDir, candidate);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return candidate;
}

export function createWebServer({ publicDir }) {
  const indexPath = path.join(publicDir, "index.html");
  if (!existsSync(indexPath)) {
    throw new Error(`Built frontend not found at ${indexPath}`);
  }
  const baseIndexHtml = readFileSync(indexPath, "utf8");

  return createServer((req, res) => {
    const requestUrl = new URL(req.url || "/", "http://localhost");
    const writeHead = (status, headers = {}) =>
      res.writeHead(status, {
        ...securityHeaders(requestUrl.pathname),
        ...headers,
      });

    if (req.method !== "GET" && req.method !== "HEAD") {
      writeHead(405, { Allow: "GET, HEAD" });
      res.end();
      return;
    }

    const host = req.headers["x-forwarded-host"] || req.headers.host || "";
    const hostValue = Array.isArray(host) ? host[0] : host;

    if (isVibe2AHost(hostValue)) {
      const cleanPath =
        requestUrl.pathname.length > 1
          ? requestUrl.pathname.replace(/\/+$/, "")
          : requestUrl.pathname;

      const shortLinkMatch = cleanPath.match(/^\/([a-z0-9])$/);
      if (shortLinkMatch) {
        const char = shortLinkMatch[1];
        const platform = HEYCATCH_SHORTLINK_PLATFORMS[char];
        const destination = platform
          ? `/?utm_source=${platform}&utm_campaign=heycatch&utm_content=${char}`
          : `/?utm_campaign=heycatch&utm_content=${char}`;
        writeHead(302, {
          Location: destination,
          "Cache-Control": "no-store",
          Vary: "Host, X-Forwarded-Host",
        });
        res.end();
        return;
      }

      if (
        cleanPath === "/vibe2a/docs" ||
        cleanPath === "/vibe2a/docs.md" ||
        cleanPath.startsWith("/vibe2a/docs/")
      ) {
        const targetPath = cleanPath.slice("/vibe2a".length) + requestUrl.search;
        writeHead(301, {
          Location: targetPath,
          "Cache-Control": "public, max-age=3600",
          Vary: "Host, X-Forwarded-Host",
        });
        res.end();
        return;
      }

      const hostSpecificFiles = {
        "/llms.txt": {
          body: VIBE2A_LLMS_TXT,
          contentType: "text/plain; charset=utf-8",
        },
        "/robots.txt": {
          body: VIBE2A_ROBOTS_TXT,
          contentType: "text/plain; charset=utf-8",
        },
        "/sitemap.xml": {
          body: VIBE2A_SITEMAP_XML,
          contentType: "application/xml; charset=utf-8",
        },
      };
      const hostFile = hostSpecificFiles[requestUrl.pathname];
      if (hostFile) {
        writeHead(200, {
          "Content-Type": hostFile.contentType,
          "Cache-Control": "public, max-age=3600",
          Vary: "Host, X-Forwarded-Host",
          "Content-Length": Buffer.byteLength(hostFile.body),
        });
        res.end(req.method === "HEAD" ? undefined : hostFile.body);
        return;
      }
    }

    // Plain server-rendered HTML & Markdown docs for developers and AI agents (no JS required)
    const vibeDoc = resolveVibe2ADocRoute(hostValue, requestUrl.pathname);
    if (vibeDoc) {
      writeHead(200, {
        "Content-Type": vibeDoc.contentType,
        "Cache-Control": "public, max-age=3600",
        Vary: "Host, X-Forwarded-Host",
        "Content-Length": Buffer.byteLength(vibeDoc.body),
      });
      res.end(req.method === "HEAD" ? undefined : vibeDoc.body);
      return;
    }

    // Keep previously shared cards and saved scan results working.
    const assetPath = requestUrl.pathname === "/og-image.png"
      ? "/opengraph.png" : requestUrl.pathname;
    const requestedFile = safeFilePath(publicDir, assetPath);
    const hasStaticFile =
      requestedFile &&
      existsSync(requestedFile) &&
      statSync(requestedFile).isFile();

    if (hasStaticFile) {
      const extension = path.extname(requestedFile).toLowerCase();
      const isHashedAsset = requestUrl.pathname.startsWith("/assets/");
      const stat = statSync(requestedFile);
      const baseHeaders = {
        "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
        "Cache-Control": isHashedAsset
          ? "public, max-age=31536000, immutable"
          : "public, max-age=3600",
        "Last-Modified": stat.mtime.toUTCString(),
        "Accept-Ranges": "bytes",
      };
      const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);

      if (range) {
        const start = range[1] ? Number(range[1]) : 0;
        const end = range[2] ? Number(range[2]) : stat.size - 1;
        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end) ||
          start < 0 ||
          end < start ||
          end >= stat.size
        ) {
          writeHead(416, {
            ...baseHeaders,
            "Content-Range": `bytes */${stat.size}`,
          });
          res.end();
          return;
        }

        writeHead(206, {
          ...baseHeaders,
          "Content-Length": end - start + 1,
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        });
        if (req.method === "HEAD") {
          res.end();
        } else {
          createReadStream(requestedFile, { start, end }).pipe(res);
        }
        return;
      }

      writeHead(200, {
        ...baseHeaders,
        "Content-Length": stat.size,
      });
      if (req.method === "HEAD") {
        res.end();
      } else {
        createReadStream(requestedFile).pipe(res);
      }
      return;
    }

    if (!isKnownSpaRoute(requestUrl.pathname)) {
      if (isMissingFilePath(requestUrl.pathname)) {
        const body = "Not Found\n";
        writeHead(404, {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "Content-Length": Buffer.byteLength(body),
        });
        res.end(req.method === "HEAD" ? undefined : body);
        return;
      }

      const notFoundHtml = buildNotFoundHtml(isVibe2AHost(hostValue));
      writeHead(404, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
        Vary: "Host, X-Forwarded-Host",
        "Content-Length": Buffer.byteLength(notFoundHtml),
      });
      res.end(req.method === "HEAD" ? undefined : notFoundHtml);
      return;
    }

    const html = isVibe2ARequest(hostValue, requestUrl.pathname)
      ? applyVibe2AMetadata(baseIndexHtml, {
          pathname: requestUrl.pathname,
          host: hostValue,
        })
      : baseIndexHtml;

    writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-cache, no-store, must-revalidate",
      Vary: "Host, X-Forwarded-Host",
      "Content-Length": Buffer.byteLength(html),
    });
    res.end(req.method === "HEAD" ? undefined : html);
  });
}

const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("PORT must be a positive integer");
  }

  const artifactDir = path.dirname(fileURLToPath(import.meta.url));
  const publicDir = process.env.PUBLIC_DIR
    ? path.resolve(process.env.PUBLIC_DIR)
    : path.join(artifactDir, "dist", "public");
  const server = createWebServer({ publicDir });
  server.listen(port, "0.0.0.0", () => {
    console.log(`TriFused web server listening on ${port}`);
  });
}
