---
"cyber-agentkit": minor
---

Judge each plugin section of an `AGENTS.md` against its plugin's history. `judgeSections()` and `judgeInstructionFile()` return, for every section a plugin declares, one of six verdicts: `current` (the current wording, possibly with sentences the owner added), `outdated` (a retired wording, unchanged), `edited` (a retired wording the owner changed, with any collision), `owner's own` (shares no sentence with any wording the plugin shipped), `can't tell`, or `missing`. A section with no history is judged against its current wording. A section is found by its id, so a reworded heading keeps its verdict. A file that does not opt in, a plugin section held twice or where a plugin section is not accepted, a history with entries that do not parse, and a section file that is no well-formed section are reported apart from the verdicts. `cyber-agentkit instruction judge <file> [--root <plugin root>]...` prints the same result as data and changes no file.
