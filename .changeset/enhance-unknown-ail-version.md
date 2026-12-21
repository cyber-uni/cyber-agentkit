---
"cyber-agentkit": patch
---

Treat a file whose `metadata.ail` is not `"1.0"` as not opted in when `instruction enhance` recognises plugin sections, so a null or unknown version stays blocked instead of being read as opted in.
