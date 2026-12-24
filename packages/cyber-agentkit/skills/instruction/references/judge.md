# Judge a plugin's sections

A plugin that ships `AGENTS.md` sections keeps each section's current wording and its retired wordings (see
[history](history.md)). `judge` reads an `AGENTS.md` that opts in and says, for each section a plugin declares, how the
file's copy stands against that history. It changes no file, so run it whenever the author asks whether plugin sections
are current, outdated, or edited, before offering to change any of them. Do not read the sections by hand to answer.

1. Take the file (an `AGENTS.md`, or the global instruction file) and the plugin root of each plugin whose sections to
   judge. Run `judge <file> --root <plugin root>`, repeating `--root` for more plugins. With no `--root`, the working
   folder is the one plugin root.
2. It prints one line per section, `<plugin>:<id>: <verdict>`, and exits 0 whenever judging ran. The exit code says
   nothing about the verdicts. A section is found by the plugin's claim, so a reworded heading keeps its verdict.
3. Report each section with its verdict and say what it means, then offer the next step in the table. Offer a step; do
   not take it unasked.

| Verdict | Meaning | Offer |
| --- | --- | --- |
| `current` | the file holds the plugin's current wording, possibly with sentences the owner added | nothing to do |
| `outdated` | the file holds a retired wording, unchanged | refresh it to the current wording with `instruction enhance` (or the plugin's own enhance skill, such as `buddy-agent-harness:enhance`), which writes only what the owner approves |
| `edited` | the file holds a retired wording the owner changed | `instruction enhance` merges the plugin's newer wording and keeps the owner's sentences; when the owner's change collides with the plugin's, the result carries the collision, so show it and let the owner decide |
| `owner's own` | the section shares no sentence with any wording the plugin shipped | leave it: it is the owner's, whatever its heading says |
| `can't tell` | the history is tied between wordings, or the section is empty | say which, and ask the owner; guess no verdict |
| `missing` | the plugin declares a section the file does not hold | `instruction enhance` offers it as an addition, unless the owner already covers it in their own words |

4. Report apart from the verdicts what `judge` lists apart: `not-opted-in` (the file has no instruction language, so no
   section is judged; say so and stop), a plugin section the file holds twice or where the model accepts none
   (`held-twice`, `not-accepted`; fix the file first, and call neither `missing`), a history with entries that do not
   parse (`invalid-history`; the section is still judged on the entries that parse), and a plugin section file that is no
   well-formed section (`not judged` with its code; the plugin author fixes it, as [history](history.md) says).
5. When the file or a plugin root cannot be read, `judge` prints `error: <code>: <message>` and exits 1; name the code
   and the path, and make no guess at verdicts.

## For a plugin author or a check

A check or `doctor` that needs the verdicts calls the library function `judgeInstructionFile({ file, roots })` of
`cyber-agentkit`, which returns the same data the command prints; `judgeSections()` takes text already read. Point the
author to those, and to `instruction judge --format json` to pipe the result, rather than parsing the text lines.
