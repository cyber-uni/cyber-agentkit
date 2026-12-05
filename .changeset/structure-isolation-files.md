---
"cyber-agentkit": patch
---

`skill structure` scores a scope's isolation by its files, not its parts, and leaves out what every routed skill must have: the front matter, the shared text of `SKILL.md` and its `## Done when` section, and the root eval settings. A command laid out in its own instructions file now scores 1 instead of about 0.4, so the 0.5 line can be reached, and splitting a file into `##` sections no longer changes the score. Each scope reports the files it counts beside its parts.
