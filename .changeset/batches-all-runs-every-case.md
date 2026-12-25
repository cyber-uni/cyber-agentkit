---
'cyber-agentkit': patch
---

`skill test --batches all` now runs every selected case, in more batches, instead of sampling a lighter category down to the run limit. The report names the cases a test leaves out and the passing cases it leaves unsaved, each with why, and says what made it exit 1.
