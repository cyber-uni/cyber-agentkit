---
"cyber-agentkit": minor
---

Keep and require the retired wordings of a plugin's AGENTS.md sections. A plugin declares one folder in its own `plugin.json`, at `extensions["org.cyberuni.cyber-agentkit"].sections`; the folder holds each section's text `<id>.md` and its history `<id>.history.md`. `cyber-agentkit instruction history retire <id> --reason <text>` adds the section's current wording to its history as the newest entry (using the `prose-update` history shape) and leaves the section for you to edit. `cyber-agentkit instruction history check --base <git ref>` is for CI: it fails, naming each section, when a section's wording changed since the baseline and its history's newest entry is not its wording at the baseline; a new or removed section requires nothing, and a baseline git cannot read fails with its own code and writes no file.
