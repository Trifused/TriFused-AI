# Threat Model

## Project Overview

TriFused is a production full-stack TypeScript application with an Express backend, React frontend, PostgreSQL database, object storage, Stripe billing, Replit OIDC authentication, local email/password and magic-link authentication, website grading/scanning features, media sharing, managed file transfer, and MCP-style health-check endpoints. The application serves both anonymous public users and authenticated portal users, with a superuser-admin role for internal operations.

## Production Scope and Assumptions

### Production scope map
- **Production server surfaces**: `server/index.ts`, `server/routes.ts`, `server/replitAuth.ts`, `server/localAuth.ts`, `server/apiService.ts`, `server/mcpService.ts`, `server/objectStorage.ts`, `server/storage.ts`, Stripe/webhook handlers, schedulers, and public API endpoints.
- **Production client surfaces**: public pages under `client/src/pages/`, portal pages under `client/src/pages/portal/`, and any client flow that triggers production API routes.
- **Shared code**: `shared/schema.ts`, `db.ts`, and server/client types that shape security-sensitive data.
- **Out of scope / dev-only unless production reachability is shown**: test files, `public/testseo/*`, local scripts, Vite development behavior, mock or sandbox-only paths.
- **Important scoping note**: operator-only log exposure is out of scope unless the application itself exposes those logs or log-derived secrets back to end users.

### Assumptions
- In production, `NODE_ENV` is `production`.
- TLS between users and the application is provided by the platform.
- The mockup sandbox is never deployed to production.
- Findings should focus on vulnerabilities that matter in production.

## Assets

- **User accounts and sessions**: Replit OIDC sessions, local-auth sessions, magic-link flows, and impersonation state. Compromise allows account takeover or admin misuse.
- **Administrative capabilities**: superuser actions, impersonation, user management, Stripe admin actions, reporting controls, and rate-limit overrides.
- **API credentials and quota-bearing secrets**: user API keys, session cookies, password-reset and verification tokens, magic-link tokens, Stripe/customer identifiers.
- **Customer and lead data**: email addresses, names, phone numbers, contact submissions, chat leads, booking data, analytics, and onboarding metadata.
- **Website scan data**: graded URLs, findings, report share tokens, PDFs, historical scan records, and raw scan metadata such as submitter email, IP address, user agent, and host/network enrichment fields.
- **Stored files and media**: private media items, shared media, public media, MFT uploads, and signed object-storage URLs.
- **Application secrets and third-party credentials**: session secret, Stripe keys, OpenAI keys, Google integration credentials, database connection strings.

## Trust Boundaries

- **Browser to API**: every request from public users, portal users, and admins crosses an untrusted boundary. The server must authenticate, authorize, validate input, and rate limit as appropriate.
- **API to PostgreSQL**: the backend can read and mutate all application data. Any injection or broken authorization at the API layer exposes the database.
- **API to object storage**: the backend generates signed upload/download URLs and manages ACLs. Authorization errors here expose private files.
- **API to external websites and services**: grader, MCP health checks, image proxying, SEO/security analysis, email delivery, Stripe, and other integrations all cross a boundary where user-controlled input can become outbound requests.
- **Public vs authenticated vs superuser**: many routes expose different data and capabilities based on role. These boundaries must be enforced server-side on every request.
- **Owner/shared/public data boundary**: media, reports, scans, API keys, and customer resources may be private, shared to selected users, or intentionally public. The server must distinguish these states explicitly.

## Threat Categories

### Spoofing

The application supports multiple auth modes: Replit OIDC, local email/password, and magic links. The system must ensure that only valid sessions can reach protected endpoints, that admin privileges are derived from trusted identity data, and that impersonation cannot be abused outside authorized superuser workflows.

### Tampering

Authenticated and anonymous users can submit rich inputs including URLs, report events, media metadata, booking requests, and billing-related actions. Server-side validation must prevent users from changing resources they do not own, altering approval state without authorization, or manipulating billing/quota state through client-controlled fields.

### Information Disclosure

The app stores PII, private media, report data, billing metadata, and API keys. Responses, share links, signed storage URLs, and portal history endpoints must not expose private resources to unauthorized users. Public report features may use bearer-style share tokens, but those tokens should only grant the public report view they were created for and must not unlock raw internal scan records or act as proof of ownership.

### Denial of Service

Public endpoints trigger expensive work: remote website fetching, grading, security checks, AI-assisted analysis, and email flows. The system must constrain anonymous and authenticated abuse with rate limits, timeouts, caching, and bounded resource usage, especially on login and public scanning endpoints.

### Elevation of Privilege

The most important privilege boundaries are public→authenticated, authenticated→superuser, and unrelated user→resource owner. All admin actions, media/file access, API-key actions, impersonation, and shared-resource lookups must enforce ownership or role checks server-side. External fetch features must also prevent SSRF from turning a public user into an internal-network caller.

## Scan Anchors

Use these anchors to focus future scans and avoid rescanning obviously dev-only areas:

- **Auth, sessions, redirect handling, impersonation**: `server/replitAuth.ts`, `server/localAuth.ts`, auth/admin sections in `server/routes.ts`.
- **Public fetch and SSRF surfaces**: `/api/proxy-image`, `/api/grade`, `/mcp/v1`, `/mcp/v1/health`, `/api/v1/vibe2a/analyze`, `server/mcpService.ts`, `server/reconService.ts`, `server/securityScanner.ts`, `server/aiReadinessService.ts`, `server/seoCardService.ts`. For hostname-based diagnostics, verify that DNS validation is bound to the actual socket destination rather than a later re-resolution.
- **Website grading, share tokens, and portal scan history**: `/api/grade`, `/api/grade/:id`, `/api/grade/:id/pdf`, `/api/report/:shareToken`, `/api/v1/score`, `/api/user/websites`, `/api/user/scans`, `/api/user/assets`, `server/storage.ts`, `shared/schema.ts`. Treat share-token URLs as intentionally public capability links for a specific report only. Do not accept them as proof of website ownership or account entitlement, and review both cache paths and portal endpoints that return raw `website_grades` rows because those rows contain fields that the public report intentionally strips.
- **Object storage, media, and file transfer**: `server/objectStorage.ts`, media/MFT routes in `server/routes.ts`, media/share methods in `server/storage.ts`. Pay special attention to private-versus-public media metadata, signed URL issuance, upload-complete flows, and shared use of `PRIVATE_OBJECT_DIR` across otherwise separate features.
- **API keys, billing, and quota-bearing flows**: `server/apiService.ts`, API-key routes, Stripe checkout/linking routes, webhook handlers, report/share-token routes.
- **Sensitive logging / response handling**: request logging middleware in `server/index.ts` and any endpoint returning secrets or signed URLs; only report when the exposure is user-reachable rather than operator-only.
