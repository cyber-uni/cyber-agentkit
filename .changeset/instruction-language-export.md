---
"cyber-agentkit": minor
---

Add the `cyber-agentkit/instruction-language` subpath. It exports `parseInstructionFile`, the instruction model types, and the check and edge helpers they use, so a bundler that only needs the parser can leave out the rest of the package.
