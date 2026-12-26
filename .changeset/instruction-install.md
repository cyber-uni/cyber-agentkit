---
"cyber-agentkit": minor
---

Add `cyber-agentkit instruction install`, which installs one instruction text, a Markdown file or one of its sections, either as a section of an instruction file (the default) or as a SessionStart hook on Claude Code, Codex, and GitHub Copilot CLI. Without `--as` it shows both and writes nothing. The hook adds nothing when a file the harness loads already carries the text, so installing both ways loads it once. This replaces `cyberplace hook register` for instruction hooks.
