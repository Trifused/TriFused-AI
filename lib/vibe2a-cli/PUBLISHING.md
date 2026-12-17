# Publishing vibe2a (npm + MCP Registry)

The MCP Registry listing is `com.vibe2a/vibe2a`. It lists both the npm
package (`npx vibe2a mcp`) and the remote server `https://vibe2a.com/api/mcp`.
The version must match in three places: `package.json`, `server.json` (twice)
and `src/version.ts` (verified by `pnpm --filter vibe2a run test`).

## 1. Publish the npm package

From `lib/vibe2a-cli`:

```bash
pnpm run build && pnpm pack
npm publish vibe2a-<version>.tgz --registry https://registry.npmjs.org/
rm -f vibe2a-<version>.tgz
```

The Registry checks that the published package's `mcpName` equals the
`name` in `server.json`, so the npm version must be live first.

## 2. Prove you own vibe2a.com (one time)

Generate a key pair outside the repository on your own machine (for example in
`~/.mcp/`). Keep the private key file private: never commit it or paste it
anywhere.

```bash
mkdir -p ~/.mcp && chmod 700 ~/.mcp
openssl genpkey -algorithm Ed25519 -out ~/.mcp/vibe2a-key.pem
chmod 600 ~/.mcp/vibe2a-key.pem
PUBLIC_KEY="$(openssl pkey -in ~/.mcp/vibe2a-key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "v=MCPv1; k=ed25519; p=${PUBLIC_KEY}"
```

Add the printed text as a TXT record on the apex `vibe2a.com` (not on a
subdomain like `_mcp.vibe2a.com`). Wait until it shows up:

```bash
dig +short TXT vibe2a.com
```

## 3. Publish to the MCP Registry

Install `mcp-publisher`:

```bash
curl -L "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_$(uname -s | tr '[:upper:]' '[:lower:]')_$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/').tar.gz" | tar xz mcp-publisher
```

Check `./mcp-publisher login dns --help` to confirm whether your version takes
`MCP_PRIVATE_KEY` or `--private-key`, then authenticate and publish from
`lib/vibe2a-cli`:

```bash
MCP_PRIVATE_KEY="$(openssl pkey -in ~/.mcp/vibe2a-key.pem -noout -text | sed -n '/priv:/,/pub:/p' | sed '1d;$d' | tr -d ' :\n')" \
  ./mcp-publisher login dns --domain vibe2a.com
```

```bash
./mcp-publisher publish
```

Check it is listed:

```bash
curl "https://registry.modelcontextprotocol.io/v0/servers?search=com.vibe2a"
```

## Later releases

Bump the version in all three places, run `pnpm --filter vibe2a run test`,
publish to npm, then run `mcp-publisher login dns ...` and
`mcp-publisher publish` again. The TXT record stays as long as you keep the
same key.
