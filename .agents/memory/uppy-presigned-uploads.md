---
name: Uppy presigned uploads
description: Compatibility rule for connecting existing presigned PUT upload endpoints to Uppy 6.
---

Use Uppy 6's `signRequest` option to return an existing presigned PUT URL. Do not pass the removed `getUploadParameters` option.

**Why:** Uppy 6 validates its S3 configuration during component initialization and crashes the entire view unless `signRequest`, `getCredentials`, or a Companion endpoint is provided.

**How to apply:** For the existing single-part upload flow, keep multipart uploads disabled, call the app's upload-URL endpoint from `signRequest`, and return the resulting URL.