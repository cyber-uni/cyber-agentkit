---
'cyber-agentkit': minor
---

`instruction delete --with-text` removes a whole entry, or a section with everything under it, along with the comments that belong to it. Before, deleting an entry's id left the line without it. The command prints the text and writes nothing until `--yes` is given. It is refused while anything outside the removed text still names an id in it, and lists every such use. The library adds `deleteInstructionText` and `deleteInstructionTextAcross`. `delete` without the option behaves as before.
