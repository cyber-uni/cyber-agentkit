---
"cyber-agentkit": minor
---

`skill test` can stub a skill that the skill under test calls. An outcome case's `stubs` maps a skill name to a file holding its reply. Each run replaces that skill, in its own copy of the plugins, with a stub that does no work and gives that reply. A case can then check what was sent in the skill-call log without paying again for the called skill's work. `--backend plugin-eval` runs every case on one plugin copy, so it skips a case with stubs and reports it as not run (`stubs-unsupported`). The new `--sequential` flag runs those cases with one `claude plugin eval` call per set of stubs. On the default backend, `--sequential` runs one run at a time. The `skill` skill's eval guidance now says to test a skill that hands work to other skills this way, and to keep one or two cases on the real skills.
