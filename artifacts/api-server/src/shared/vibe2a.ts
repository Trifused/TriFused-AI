import { z } from "zod";

export const Vibe2APriority = z.enum(["critical", "important", "optional"]);
export type Vibe2APriority = z.infer<typeof Vibe2APriority>;

export const Vibe2ACategory = z.enum([
  "seo",
  "ai-readiness", 
  "structure",
  "performance",
  "security",
  "accessibility",
  "mobile",
  "email",
  "canonicalization",
  "aeo"
]);
export type Vibe2ACategory = z.infer<typeof Vibe2ACategory>;

export const Vibe2AFindingSchema = z.object({
  category: z.string(),
  subcategory: z.string().optional(),
  issue: z.string(),
  impact: z.string(),
  priority: Vibe2APriority,
  howToFix: z.string(),
  codeExample: z.string().optional(),
  passed: z.boolean(),
});
export type Vibe2AFinding = z.infer<typeof Vibe2AFindingSchema>;

export const Vibe2ACategoryScoresSchema = z.object({
  seo: z.number().min(0).max(100),
  aiReadiness: z.number().min(0).max(100),
  structure: z.number().min(0).max(100),
  performance: z.number().min(0).max(100),
  security: z.number().min(0).max(100).optional(),
  accessibility: z.number().min(0).max(100).optional(),
  mobile: z.number().min(0).max(100).optional(),
  email: z.number().min(0).max(100).optional(),
  canonicalization: z.number().min(0).max(100).optional(),
  aeo: z.number().min(0).max(100).optional(),
});
export type Vibe2ACategoryScores = z.infer<typeof Vibe2ACategoryScoresSchema>;

export const Vibe2AAIReadinessBreakdownSchema = z.object({
  contentAccessibility: z.number().min(0).max(100),
  structuredData: z.number().min(0).max(100),
  // null = no MCP endpoint detected (optional; not counted in the AI readiness score)
  mcpCompliance: z.number().min(0).max(100).nullable(),
  crawlability: z.number().min(0).max(100),
});
export type Vibe2AAIReadinessBreakdown = z.infer<typeof Vibe2AAIReadinessBreakdownSchema>;

export const Vibe2AMetadataSchema = z.object({
  url: z.string().url(),
  scannedAt: z.string(),
  scanDuration: z.number().optional(),
  isSSR: z.boolean().optional(),
  hasLlmsTxt: z.boolean().optional(),
  hasMcpEndpoint: z.boolean().optional(),
  jsonLdCount: z.number().optional(),
  ogTitle: z.string().nullable().optional(),
  ogDescription: z.string().nullable().optional(),
  ogImage: z.string().nullable().optional(),
  favicon: z.string().nullable().optional(),
});
export type Vibe2AMetadata = z.infer<typeof Vibe2AMetadataSchema>;

export const Vibe2AResultSchema = z.object({
  success: z.boolean(),
  overallScore: z.number().min(0).max(100),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  categoryScores: Vibe2ACategoryScoresSchema,
  aiReadinessBreakdown: Vibe2AAIReadinessBreakdownSchema.optional(),
  findings: z.array(Vibe2AFindingSchema),
  summary: z.object({
    passed: z.number(),
    issues: z.number(),
    critical: z.number(),
    important: z.number(),
    optional: z.number(),
  }),
  metadata: Vibe2AMetadataSchema,
  shareUrl: z.string().optional(),
  reportId: z.string().optional(),
});
export type Vibe2AResult = z.infer<typeof Vibe2AResultSchema>;

export const Vibe2AAnalyzeRequestSchema = z.object({
  url: z.string().url(),
  options: z.object({
    includeAiReadiness: z.boolean().default(true),
    includeLighthouse: z.boolean().default(false),
    includeSecurityScan: z.boolean().default(false),
    forceRefresh: z.boolean().default(false),
    includeCanonicalCheck: z.boolean().default(false),
    includeAEOCheck: z.boolean().default(false),
  }).optional(),
});
export type Vibe2AAnalyzeRequest = z.infer<typeof Vibe2AAnalyzeRequestSchema>;

export const Vibe2AErrorSchema = z.object({
  success: z.literal(false),
  error: z.string(),
  code: z.enum([
    "INVALID_URL",
    "URL_UNREACHABLE",
    "TIMEOUT",
    "RATE_LIMITED",
    "INTERNAL_ERROR",
    "BLOCKED_URL",
    "RESPONSE_TOO_LARGE",
  ]),
  message: z.string(),
});
export type Vibe2AError = z.infer<typeof Vibe2AErrorSchema>;

export function getGradeLetter(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function summarizeFindings(findings: Vibe2AFinding[]) {
  const issues = findings.filter(f => !f.passed);
  return {
    passed: findings.filter(f => f.passed).length,
    issues: issues.length,
    critical: issues.filter(f => f.priority === "critical").length,
    important: issues.filter(f => f.priority === "important").length,
    optional: issues.filter(f => f.priority === "optional").length,
  };
}
