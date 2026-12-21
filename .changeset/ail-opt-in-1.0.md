---
"cyber-agentkit": minor
---

Treat only the string `"1.0"` in `metadata.ail` as an AIL opt-in. Any other value (`"2.0"`, an unquoted YAML number, empty, `null`) is an `unknown-version` error, so callers can refuse the file instead of reading it as 1.0. Write `ail: "1.0"` (quoted).
