---
name: IP reputation interpretation
description: DNSBL access errors, historical scores, and shared hosting reputation policy.
---

DNSBL answers must be interpreted using each provider's documented response codes. Spamhaus `127.255.255.254` means public-resolver access was rejected, not that the queried IP is listed.

**Why:** Counting any DNS answer as a listing falsely flagged unrelated sites, including Google. Conversely, treating all DNS failures as clean hid unavailable checks.

**How to apply:** Distinguish verified listings, negative answers, and unavailable checks; retain provider evidence. A web hosting IP listing is advisory and does not justify an automatic website-security penalty or an outgoing-email verdict. Keep historical scores intact and request a rescan instead of guessing how a clamped old penalty should be reversed.
