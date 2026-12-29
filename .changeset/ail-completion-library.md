---
'cyber-agentkit': minor
---

`cyber-agentkit/instruction-language` exports `completeInstructionText`, which answers what to suggest at an offset in one file that opts in to AIL: ids after `[#` and after `#` in `depends`, keys in an `ail` comment and in front matter, states after a bold ID, and, when given a way to list a folder, files and folders where a path goes. An editor's language server can build completion on it.
