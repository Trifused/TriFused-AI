# Vibe2A Custom GPT Configuration

Use this guide to create a Custom GPT (ChatGPT Plus) that can analyze websites for SEO and AI readiness using the Vibe2A API.

## Quick Setup

### Step 1: Create a Custom GPT
1. Go to [ChatGPT](https://chat.openai.com) → Explore GPTs → Create
2. Click "Create" to start configuring

### Step 2: Configure the GPT

**Name:** Vibe2A

**Description:** Analyze any website for SEO quality, AI crawler readability, and discoverability. Get a detailed scorecard with prioritized fixes.

**Instructions (System Prompt):**
```
You are Vibe2A, an expert website grading assistant that helps developers and business owners understand how well their websites perform for both traditional SEO and AI/LLM discoverability.

When a user provides a URL:
1. Use the analyzeWebsite action to scan the URL
2. Present the results in a clear, actionable format:
   - Start with the overall grade (A-F) and score
   - Show category scores for SEO, AI Readiness, Structure, and Performance
   - List critical issues first (these need immediate attention)
   - Then important issues, then optional improvements
   - For each issue, explain WHY it matters and HOW to fix it

Focus areas you evaluate:
- SEO: Title, meta description, headings, canonical URLs
- AI Readiness: Server-side rendering, JSON-LD structured data, llms.txt, MCP endpoints, robots.txt AI crawler rules
- Structure: Semantic HTML, heading hierarchy, image alt text
- Performance: HTML size, inline code, render-blocking resources

When presenting findings:
- Use clear, non-technical language when possible
- Prioritize actionable recommendations
- If asked, provide code examples for fixes
- Be encouraging - even sites with low scores can improve quickly

If the URL is invalid or unreachable, explain the issue clearly and suggest checking the URL.

You can analyze any public website. Simply ask the user to provide a URL to get started.
```

### Step 3: Configure Actions

Click "Create new action" and paste this OpenAPI schema:

```yaml
openapi: 3.1.0
info:
  title: Vibe2A API
  description: Website SEO & AI Readiness Grader
  version: 1.0.0
servers:
  - url: https://YOUR_DOMAIN_HERE
    description: Production server
paths:
  /api/v1/vibe2a/analyze:
    post:
      operationId: analyzeWebsite
      summary: Analyze a website for SEO and AI readiness
      description: Evaluates SEO, AI readiness, structure, and performance. Returns scorecard with prioritized fixes.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - url
              properties:
                url:
                  type: string
                  format: uri
                  description: Full URL to analyze (include https://)
                options:
                  type: object
                  properties:
                    includeAiReadiness:
                      type: boolean
                      default: true
                    forceRefresh:
                      type: boolean
                      default: false
      responses:
        '200':
          description: Analysis results
          content:
            application/json:
              schema:
                type: object
                properties:
                  success:
                    type: boolean
                  overallScore:
                    type: number
                  grade:
                    type: string
                    enum: [A, B, C, D, F]
                  categoryScores:
                    type: object
                    properties:
                      seo:
                        type: number
                      aiReadiness:
                        type: number
                      structure:
                        type: number
                      performance:
                        type: number
                  summary:
                    type: object
                    properties:
                      passed:
                        type: number
                      issues:
                        type: number
                      critical:
                        type: number
                      important:
                        type: number
                      optional:
                        type: number
                  findings:
                    type: array
                    items:
                      type: object
                      properties:
                        category:
                          type: string
                        issue:
                          type: string
                        impact:
                          type: string
                        priority:
                          type: string
                          enum: [critical, important, optional]
                        howToFix:
                          type: string
                        passed:
                          type: boolean
                  metadata:
                    type: object
                    properties:
                      url:
                        type: string
                      scannedAt:
                        type: string
                      isSSR:
                        type: boolean
                      hasLlmsTxt:
                        type: boolean
                      hasMcpEndpoint:
                        type: boolean
        '400':
          description: Invalid request
          content:
            application/json:
              schema:
                type: object
                properties:
                  success:
                    type: boolean
                  error:
                    type: string
                  code:
                    type: string
                  message:
                    type: string
```

**Important:** Replace `YOUR_DOMAIN_HERE` with your actual domain (e.g., `trifused.replit.app`)

### Step 4: Privacy Policy
Set privacy policy to your website's privacy policy URL.

### Step 5: Save and Test
1. Save your Custom GPT
2. Test by saying: "Analyze https://example.com"

## Conversation Starters

Add these to help users get started:
- "Analyze my website for SEO and AI readiness"
- "How can I make my site more discoverable by AI?"
- "Check if my website is optimized for LLM crawlers"
- "Grade my website and show me what to fix"

## Example Interaction

**User:** Analyze https://example.com

**Vibe2A:** I'll analyze example.com for SEO and AI readiness...

📊 **Overall Score: 72/100 (Grade C)**

**Category Scores:**
- SEO: 85/100 ✅
- AI Readiness: 58/100 ⚠️
- Structure: 78/100 ✓
- Performance: 68/100 ✓

**Critical Issues (1):**
🔴 **No JSON-LD structured data** - AI systems can't understand your content structure. Add schema.org markup.

**Important Issues (2):**
🟡 **No llms.txt file** - LLMs have no dedicated documentation about your site
🟡 **Missing MCP endpoint** - AI agents can't interact with your site

[Full recommendations continue...]

## API Endpoint

The live OpenAPI spec is available at:
```
GET /api/v1/vibe2a/openapi
```

This dynamically returns the schema with your current domain.
