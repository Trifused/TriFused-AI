---
name: Security upgrade compatibility
description: Why dependency remediation needs behavioral checks at the consuming parent's module boundary.
---

Test dependency overrides through the package that consumes them, not just by
importing the upgraded package directly.

**Why:** A patched URI decoder changed from CommonJS to ESM while the OAuth
client's query parser still expected a callable CommonJS export. The vulnerability
scan, typecheck, build, and server startup all passed, but parsing an OAuth
callback failed. Only a parent-level parsing check exposed the incompatibility.

**How to apply:** For security upgrades, exercise a representative operation
through each affected parent's real import path. For authentication dependencies,
include encoded callback parameters and malformed input. Keep a compatibility
patch until the parent supports the patched dependency natively.
