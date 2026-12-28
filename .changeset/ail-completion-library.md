---
'cyber-agentkit': minor
---

`cyber-agentkit/instruction-language` exports `completeInstructionText`, which answers what to suggest at an offset in one file that opts in to AIL: ids after `[#` and after `#` in `depends`, keys in an `ail` comment and in front matter, and states after a bold ID. An editor's language server can build completion on it.
