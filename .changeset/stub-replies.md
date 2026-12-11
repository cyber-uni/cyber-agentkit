---
"cyber-agentkit": minor
---

`skill test`: a case's stub can pick its reply by the call. Give the stub `replies`, a list of
`{ matches, with, nth, reply }` entries, plus a `reply` for a call that no entry answers. `matches` and `with`
read the call's arguments the way the skill checks do. The first entry that holds for a call gives the
reply. An entry with `nth` holds only for the nth call that fits it. A `reply-file` can stand in for any
`reply`. A stub given as a path behaves as before.
