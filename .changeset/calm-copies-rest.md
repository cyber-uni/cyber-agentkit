---
"cyber-agentkit": patch
---

`skill check` no longer warns (SHP-25) that a skill repeats a sibling skill when the repeated text is a default copy that `reference defaults` wrote from a reference in the skill's plugin. A copy you edited, a `.default.md` file the plugin has no reference for, and text you write in a skill yourself still warn.
