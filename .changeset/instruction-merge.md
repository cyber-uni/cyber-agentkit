---
"cyber-agentkit": minor
---

Add `mergeInstructionSection` on `cyber-agentkit/instruction-language`. It merges two declared sections of the same parent, keeps the first id, and rewrites every same-file `depends` edge that named either section.
