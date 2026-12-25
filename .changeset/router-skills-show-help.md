---
'cyber-agentkit': patch
---

`/dogfood`, `/reference`, `/instruction`, and `/asset` now show their help when called with no arguments, and each takes
a `help` command. A request in words still goes to the command that fits it. A bare `/dogfood` no longer runs `status`,
and a bare `/reference` no longer lists the references; ask it to list them.
The docs now say that showing help on a bare call is optional for a router skill: its author chooses what that call does.
