---
name: Stripe API contracts
description: Why Stripe mutations must be checked against the installed SDK and its active API version.
---

Validate Stripe resource shapes and method signatures against the installed SDK and its active API version before relying on the API server typecheck.

**Why:** The API server intentionally runs TypeScript with `noCheck`, so a Stripe API-version change can compile and bundle while using obsolete request fields or incorrect argument positions.

**How to apply:** For new Stripe endpoints, inspect the installed SDK's generated definitions or current API docs, and add a focused contract test for multi-step mutations and cleanup calls.