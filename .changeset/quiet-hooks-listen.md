---
'cyber-agentkit': patch
---

The notes of `instruction install --as hook` say what real sessions showed: `claude -p` runs a project hook in an
untrusted folder, `codex exec` skips an untrusted hook without saying so, and Copilot CLI does not run the hook again
after `/compact`.
