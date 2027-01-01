---
'cyber-agentkit': minor
---

Add `cyber-agentkit exec <pkg>@<range>`, and `execPackage()` from `cyber-agentkit/exec`, to run a package's command from a copy this machine has installed. It looks in `node_modules`, in npm's global folder, and in the plugins of every harness, so a session can run a package that only another harness has as a plugin, with nothing on `PATH`. With no match it runs `npx`, or with `--local-only` exits 127 and downloads nothing.
