---
name: Host-specific social metadata
description: Why a shared static frontend needs a runtime serving layer for per-domain crawler metadata.
---

When multiple custom domains share one frontend build but require different crawler metadata, use a runtime HTML-serving layer that selects metadata by hostname; a static deployment cannot vary one `index.html` by host.

**Why:** Client-side metadata does not help Facebook-style crawlers, and static rewrites return the same base document for every hostname. Route-only server helpers also have no effect if the web artifact owns the root path.

**How to apply:** Verify which artifact actually serves production HTML, preserve SPA fallback and static-asset behavior, and test direct plus forwarded host headers against the real production server path.

Product and other special routes may be owned by a different artifact than the frontend root. Apply the same hostname-based brand selection in every server that returns crawler HTML, and keep hydrated metadata plus visible preview components aligned with that server response.