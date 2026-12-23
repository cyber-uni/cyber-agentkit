---
"cyber-agentkit": patch
---

Reference commands no longer write outside the repository through a symlink. `reference create`, `customize`, `delete`, and `defaults` refuse with the code `link-refused` when a link would take the change out of the repository or into a `.git` or `node_modules` folder, or when the link loops or names nothing, and `--dry-run` answers the same. `reference migrate` shows such a file as a `manual` row and changes the rest. Links that stay inside the repository still work, and links you make in your own `~/.agents/references` are still followed. It also no longer lets one data file overwrite another when two older names are renamed to the same new name.
