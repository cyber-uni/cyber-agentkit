---
"vscode-ail": patch
---

Update cross-spawn, which starts a harness or git for the install command, to 8. On Windows it now refuses a command
whose path holds `^` or `%`, and reports a missing program as Node does.
