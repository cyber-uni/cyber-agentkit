---
"cyber-agentkit": minor
---

`skill test` can stub a skill that the skill under test calls. An outcome case's `stubs` maps a skill name to a file holding its reply. Each run replaces that skill, in its own copy of the plugins, with a stub that does no work and gives that reply. A case can then check what was sent in the skill-call log without paying again for the called skill's work. The `skill` skill's eval guidance now says to test a skill that hands work to other skills this way, and to keep one or two cases on the real skills.
