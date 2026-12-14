---
"cyber-agentkit": minor
---

Detect Grok Build as harness `grok`, distinct from Cursor. `detectHarness()` reports `grok` when `GROK_AGENT` is `1`, even if `CURSOR_AGENT=1` is also set. `installedHarnesses()` finds `grok` from a `grok` executable, and does not treat Grok's `cursor-agent` alias as Cursor.
