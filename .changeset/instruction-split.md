---
"cyber-agentkit": minor
---

Add `splitInstructionSection` on `cyber-agentkit/instruction-language`. It splits a declared section at a heading inside it and rewrites every same-file `depends` edge that named the original section to the part the caller chose.
