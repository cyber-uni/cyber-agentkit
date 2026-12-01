---
'cyber-agentkit': patch
---

`skill test` on `claude plugin eval` keeps an outcome case's setup script extension when it copies the script into
the case folder, so a setup such as a compiled `.mjs` module with a `#!/usr/bin/env node` hashbang runs instead of
failing with `ERR_UNKNOWN_FILE_EXTENSION`.
