---
"cyber-agentkit": minor
---

A skill test stub's reply, or a `replies` entry, can carry the file changes the real skill would make: `patch` (a diff file, applied with `git apply`) or `files` (a folder copied over the run folder). They are applied when the reply is picked, before the caller reads it, so a caller that checks its callee's work with `git diff` or the tests finds the reply true.
