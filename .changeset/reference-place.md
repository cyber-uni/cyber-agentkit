---
'cyber-agentkit': minor
---

`referencePlace` is exported: it tells which reference a Markdown file contributes to, and from which tier, by the folder it sits in. Pass it to `renameInstructionIdAcross` and the other functions that change several files, so that an override follows the file it is laid over, as the commands do.
