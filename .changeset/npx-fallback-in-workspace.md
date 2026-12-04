---
"cyber-agentkit": patch
---

The `reference` skill's `npx` fallback now runs `npx -y --prefix=<this skill's folder> cyber-agentkit@<version> reference`. Without `--prefix`, `npx` run from the root of a pnpm workspace where only a nested package depends on `cyber-agentkit` took that copy, looked for its command in the root's `node_modules/.bin`, and failed with `cyber-agentkit: not found`. The install page says how to run the command in such a workspace.
