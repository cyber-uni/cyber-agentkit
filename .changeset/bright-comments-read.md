---
'cyber-agentkit': minor
---

`cyber-agentkit/instruction-language` exports what a tool needs to read and write one annotation comment:
`readAnnotationComment` answers the version, each key and value, and where each is written, and
`writeAnnotationComment` writes a comment only when it reads back the same. It also exports `settledStates`,
`sourcedStates`, and `normalizeInstructionText`, which gives the text that every position counts from.
