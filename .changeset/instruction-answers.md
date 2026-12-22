---
"cyber-agentkit": minor
---

`traceInstructionId` and the functions that rename, delete, move, split, and merge a declaration answer `{ status: 'not-opted-in' }` for a file that did not opt in, as `findInstructionSection` does.

`instruction split` names each edge and mention that still needs a part, takes one by its line, as `--edge line:12=<part>`, and falls back to the section a list item sits in.

The syntax tree and `targetMembers` read a group such as `a.md#{R1, R3..R5}` as one target for each id.
