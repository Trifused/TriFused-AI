# Archived application dependencies

This directory retains the pre-migration app and the promo artifact. It is an
isolated pnpm workspace, not part of the active app's package discovery.

Use `pnpm install --frozen-lockfile` from this directory if restoring the archived
app. The old npm lockfile was removed when the archived dependency tree was
patched; `pnpm-lock.yaml` is the canonical lockfile.

The query-string compatibility patch is shared with the active workspace in
`../patches/`. Keep that patch when copying or restoring this directory: the
patched URI decoder is ESM, while the OAuth client still consumes CommonJS.
