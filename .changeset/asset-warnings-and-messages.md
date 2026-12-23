---
"cyber-agentkit": patch
---

Assets now say what really happened. When you give a name without its extension, an empty file is no longer offered: `asset select` refuses a plugin or `default` whose file is empty, an ambiguous name leaves it out of its options and says why when none is left, and `asset names` lists such a file under its full name. Loading such a name warns `selection-empty` if an earlier selection points at an empty file. Loading a text file that is not valid UTF-8 warns `not-utf8`, because some of its characters were replaced. After `asset select`, the message names the one file that answers, the command shows that answer's warnings, and with `--format json` it returns a structured result. The `default-in-tier` warning now says that a skill's default asset belongs in the skill's own `assets/` folder.
