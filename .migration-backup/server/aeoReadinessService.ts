import * as cheerio from "cheerio";

export interface AEOReadinessResult {
  score: number;
  checks: {
    hasFAQPageSchema: boolean;
    hasHowToSchema: boolean;
    hasArticleSchema: boolean;
    hasRecentDateModified: boolean;
    hasDatePublished: boolean;
    directAnswerNearTop: boolean;
    questionFormHeadings: boolean;
    independentlyCitableSections: boolean;
  };
  details: {
    schemaTypes: string[];
    dateModified: string | null;
    datePublished: string | null;
    firstParagraphWordCount: number | null;
    h2Count: number;
    questionHeadingCount: number;
  };
}

const QUESTION_WORDS_RE = /^(what|how|why|when|where|who|which|can|does|is|are)\b/i;

function extractJsonLdSchemas(html: string): any[] {
  const $ = cheerio.load(html);
  const results: any[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const text = $(el).html() || "";
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) results.push(...parsed);
      else results.push(parsed);
    } catch {
      // skip malformed JSON-LD
    }
  });
  return results;
}

function flattenSchemas(schemas: any[]): any[] {
  const all: any[] = [];
  for (const s of schemas) {
    all.push(s);
    if (s["@graph"] && Array.isArray(s["@graph"])) {
      all.push(...s["@graph"]);
    }
  }
  return all;
}

function getSchemaTypes(schema: any): string[] {
  const t = schema["@type"];
  if (!t) return [];
  return Array.isArray(t) ? t : [t];
}

/**
 * Analyses already-fetched HTML for AEO (Answer Engine Optimisation) readiness.
 * Pure synchronous HTML analysis — no network calls.
 * All 8 checks default to false (fail-closed).
 */
export function analyzeAEOReadiness(html: string): AEOReadinessResult {
  const checks: AEOReadinessResult["checks"] = {
    hasFAQPageSchema: false,
    hasHowToSchema: false,
    hasArticleSchema: false,
    hasRecentDateModified: false,
    hasDatePublished: false,
    directAnswerNearTop: false,
    questionFormHeadings: false,
    independentlyCitableSections: false,
  };

  const details: AEOReadinessResult["details"] = {
    schemaTypes: [],
    dateModified: null,
    datePublished: null,
    firstParagraphWordCount: null,
    h2Count: 0,
    questionHeadingCount: 0,
  };

  try {
    const $ = cheerio.load(html);

    // ── JSON-LD checks (1–5) ──────────────────────────────────────────────────
    const rawSchemas = extractJsonLdSchemas(html);
    const schemas = flattenSchemas(rawSchemas);
    const allTypes: string[] = [];
    for (const s of schemas) allTypes.push(...getSchemaTypes(s));
    details.schemaTypes = [...new Set(allTypes)];

    // Check 1: FAQPage schema
    checks.hasFAQPageSchema = schemas.some(s => getSchemaTypes(s).includes("FAQPage"));

    // Check 2: HowTo schema
    checks.hasHowToSchema = schemas.some(s => getSchemaTypes(s).includes("HowTo"));

    // Check 3: Article schema with both headline and description
    const articleTypes = ["Article", "BlogPosting", "NewsArticle", "TechArticle", "WebPage"];
    const articleSchema = schemas.find(s =>
      getSchemaTypes(s).some(t => articleTypes.includes(t))
    );
    if (articleSchema) {
      checks.hasArticleSchema =
        typeof articleSchema.headline === "string" && articleSchema.headline.trim() !== "" &&
        typeof articleSchema.description === "string" && articleSchema.description.trim() !== "";
    }

    // Check 4: dateModified within 12 months
    const modSchema = schemas.find(s => s.dateModified);
    if (modSchema?.dateModified) {
      details.dateModified = String(modSchema.dateModified);
      try {
        const modDate = new Date(modSchema.dateModified);
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - 12);
        checks.hasRecentDateModified = !isNaN(modDate.getTime()) && modDate >= cutoff;
      } catch { /* stay false */ }
    }

    // Check 5: datePublished present anywhere in JSON-LD
    const pubSchema = schemas.find(s => s.datePublished);
    if (pubSchema?.datePublished) {
      details.datePublished = String(pubSchema.datePublished);
      checks.hasDatePublished = true;
    }

    // ── Content structure checks (6–8) ────────────────────────────────────────
    // Strip boilerplate elements so we're analysing main content only
    $("nav, header, footer, aside, script, style, noscript, [role='navigation'], [role='banner'], [role='contentinfo']").remove();

    // Check 6: Direct answer near top
    // First meaningful <p> is ≤120 words and ends with sentence-ending punctuation
    $("p").each((_, el) => {
      if (details.firstParagraphWordCount !== null) return false; // break
      const text = $(el).text().trim();
      if (text.length < 20) return; // skip trivially short paragraphs
      const words = text.split(/\s+/).filter(Boolean);
      details.firstParagraphWordCount = words.length;
      checks.directAnswerNearTop = words.length <= 120 && /[.!]$/.test(text);
    });

    // Check 7: Question-form headings
    let questionHeadingCount = 0;
    $("h2, h3").each((_, el) => {
      const text = $(el).text().trim();
      if (text.endsWith("?") || QUESTION_WORDS_RE.test(text)) {
        questionHeadingCount++;
      }
    });
    details.questionHeadingCount = questionHeadingCount;
    checks.questionFormHeadings = questionHeadingCount > 0;

    // Check 8: Independently citable sections
    // Every h2 section must have ≥40 words of its own body text
    const h2Elements = $("h2").toArray();
    details.h2Count = h2Elements.length;

    if (h2Elements.length > 0) {
      let allSectionsSufficient = true;
      for (const h2El of h2Elements) {
        // Collect sibling elements until the next h2 or h3
        const sectionText = $(h2El).nextUntil("h2, h3").text().trim();
        const wordCount = sectionText.split(/\s+/).filter(Boolean).length;
        if (wordCount < 40) {
          allSectionsSufficient = false;
          break;
        }
      }
      checks.independentlyCitableSections = allSectionsSufficient;
    }

  } catch {
    // All checks stay false (fail-closed)
  }

  // ── Scoring ───────────────────────────────────────────────────────────────
  const weights: Record<keyof AEOReadinessResult["checks"], number> = {
    hasFAQPageSchema: 15,
    hasHowToSchema: 10,
    hasArticleSchema: 10,
    hasRecentDateModified: 15,
    hasDatePublished: 10,
    directAnswerNearTop: 15,
    questionFormHeadings: 15,
    independentlyCitableSections: 10,
  };

  let score = 0;
  for (const [key, weight] of Object.entries(weights)) {
    if (checks[key as keyof typeof checks]) score += weight;
  }

  return { score, checks, details };
}
