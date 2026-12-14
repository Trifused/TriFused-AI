/**
 * Pure helpers for AI readiness checks: robots.txt evaluation, AI crawler
 * catalogue, soft-404 (SPA fallback) detection and JSON-LD type collection.
 * Kept free of network access so they can be unit tested directly.
 */

// ---------------------------------------------------------------------------
// AI crawler catalogue
// ---------------------------------------------------------------------------

export type AiCrawlerPurpose = "training" | "search" | "user";

export interface AiCrawler {
  /** robots.txt product token, matched case-insensitively. */
  token: string;
  operator: string;
  purpose: AiCrawlerPurpose;
}

/**
 * Current AI crawlers. Deprecated tokens (anthropic-ai, Claude-Web) are
 * intentionally omitted: rules for them no longer affect any live crawler.
 */
export const AI_CRAWLERS: AiCrawler[] = [
  { token: "GPTBot", operator: "OpenAI", purpose: "training" },
  { token: "OAI-SearchBot", operator: "OpenAI", purpose: "search" },
  { token: "ChatGPT-User", operator: "OpenAI", purpose: "user" },
  { token: "ClaudeBot", operator: "Anthropic", purpose: "training" },
  { token: "Claude-SearchBot", operator: "Anthropic", purpose: "search" },
  { token: "Claude-User", operator: "Anthropic", purpose: "user" },
  { token: "PerplexityBot", operator: "Perplexity", purpose: "search" },
  { token: "Perplexity-User", operator: "Perplexity", purpose: "user" },
  { token: "Google-Extended", operator: "Google", purpose: "training" },
  { token: "Applebot-Extended", operator: "Apple", purpose: "training" },
  { token: "Meta-ExternalAgent", operator: "Meta", purpose: "training" },
  { token: "CCBot", operator: "Common Crawl", purpose: "training" },
];

// ---------------------------------------------------------------------------
// robots.txt (RFC 9309)
// ---------------------------------------------------------------------------

interface RobotsRule {
  allow: boolean;
  pattern: string;
}

interface RobotsGroup {
  agents: string[]; // lower-cased
  rules: RobotsRule[];
}

export interface ParsedRobots {
  groups: RobotsGroup[];
  sitemaps: string[];
}

export function parseRobotsTxt(content: string): ParsedRobots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (key === "user-agent") {
      // Consecutive user-agent lines share one group.
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (!current) continue; // rules before any user-agent are ignored
      // An empty Disallow means "allow everything" and adds no rule.
      if (value === "") continue;
      current.rules.push({ allow: key === "allow", pattern: value });
    } else if (key === "sitemap") {
      sitemaps.push(value);
    } else {
      lastWasAgent = false;
    }
  }

  return { groups, sitemaps };
}

function patternMatches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const regex = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${regex}${anchored ? "$" : ""}`).test(path);
}

/** Groups that apply to `token`: its own group(s), else the `*` group(s). */
function groupsFor(robots: ParsedRobots, token: string): RobotsGroup[] {
  const t = token.toLowerCase();
  const specific = robots.groups.filter((g) => g.agents.includes(t));
  if (specific.length > 0) return specific;
  return robots.groups.filter((g) => g.agents.includes("*"));
}

/**
 * Whether `token` may fetch `path` under RFC 9309: the longest matching rule
 * wins, and on a tie Allow beats Disallow. No matching rule means allowed.
 */
export function isPathAllowed(robots: ParsedRobots, token: string, path = "/"): boolean {
  let best: RobotsRule | null = null;
  for (const group of groupsFor(robots, token)) {
    for (const rule of group.rules) {
      if (!patternMatches(rule.pattern, path)) continue;
      if (
        !best ||
        rule.pattern.length > best.pattern.length ||
        (rule.pattern.length === best.pattern.length && rule.allow && !best.allow)
      ) {
        best = rule;
      }
    }
  }
  return best ? best.allow : true;
}

/** Whether robots.txt names `token` in a group of its own. */
export function hasSpecificGroup(robots: ParsedRobots, token: string): boolean {
  const t = token.toLowerCase();
  return robots.groups.some((g) => g.agents.includes(t));
}

// ---------------------------------------------------------------------------
// Soft 404 detection
// ---------------------------------------------------------------------------

/**
 * Many single-page apps answer every unknown path with 200 and their HTML
 * shell. Treat such a response as "not found" when probing for machine files
 * (llms.txt, robots.txt, /.well-known/*).
 */
export function looksLikeHtmlPage(contentType: string | undefined, body: string): boolean {
  if (contentType && /text\/html|application\/xhtml\+xml/i.test(contentType)) return true;
  const start = body.slice(0, 512).trimStart().toLowerCase();
  return start.startsWith("<!doctype html") || start.startsWith("<html") || start.startsWith("<head");
}

// ---------------------------------------------------------------------------
// JSON-LD
// ---------------------------------------------------------------------------

/**
 * Collect every schema.org @type in a parsed JSON-LD document, including
 * arrays of nodes, @graph containers, multi-valued @type and nested nodes.
 * Types are returned without any "schema:" / URL prefix.
 */
export function collectJsonLdTypes(doc: unknown, out: Set<string> = new Set()): Set<string> {
  if (Array.isArray(doc)) {
    for (const item of doc) collectJsonLdTypes(item, out);
    return out;
  }
  if (!doc || typeof doc !== "object") return out;
  const node = doc as Record<string, unknown>;
  const type = node["@type"];
  for (const t of Array.isArray(type) ? type : [type]) {
    if (typeof t === "string" && t) out.add(t.replace(/^.*[/:#]/, ""));
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === "@type" || key === "@context") continue;
    if (value && typeof value === "object") collectJsonLdTypes(value, out);
  }
  return out;
}
