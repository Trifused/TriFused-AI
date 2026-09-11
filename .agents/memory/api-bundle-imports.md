---
name: API bundle imports
description: Avoid unresolved relative runtime imports in the bundled API server.
---

Core modules used by API routes should be statically imported rather than loaded with relative dynamic imports.

**Why:** The API build can leave a relative dynamic import unresolved in the output bundle. At runtime, Node then looks for the source module beside the bundled `dist` entrypoint and fails with `ERR_MODULE_NOT_FOUND`.

**How to apply:** When adding route dependencies that are part of the API source tree, use static imports unless the build configuration explicitly emits the dynamically imported chunk and a build/runtime check proves that path works.