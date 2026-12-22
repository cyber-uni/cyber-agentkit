---
"cyber-agentkit": minor
---

Add `renameInstructionId` on `cyber-agentkit/instruction-language`. It renames a declared id in an opted-in file and rewrites every same-file `depends` edge that named it, leaving every other character as written.
