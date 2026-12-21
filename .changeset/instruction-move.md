---
"cyber-agentkit": minor
---

Add `moveInstructionSection` on `cyber-agentkit/instruction-language`. It moves a declared section and the subsections under it under another parent of the same opted-in file, and rewrites every same-file `depends` edge that named a moved declaration.
