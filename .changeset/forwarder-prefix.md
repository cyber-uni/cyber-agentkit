---
"cyber-agentkit": patch
---

The `dependency`, `instruction`, `prose-update`, and `skill` skills' CLI forwarders now run their `npx` fallback as `npx -y --prefix=<the forwarder's folder> cyber-agentkit@<version>`. Without `--prefix`, `npx` run from the root of a pnpm workspace where only a nested package depends on `cyber-agentkit` took that copy, looked for its command in the root's `node_modules/.bin`, and failed with `cyber-agentkit: not found`.
