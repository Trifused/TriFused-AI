---
name: Anonymous scan claiming
description: Product behavior for carrying anonymous Vibe2A grading results into user accounts.
---

An anonymous Vibe2A grading result should remain claimable through account creation and stay linked to the same user after later sign-ins; claiming must not require an email on the original grade.

**Why:** The user confirmed the anonymous scan → signup → saved website flow works as intended.

**How to apply:** Preserve the scan's claim token through authentication redirects and support anonymous grades when linking the result to an authenticated account.
