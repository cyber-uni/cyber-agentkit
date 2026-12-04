---
"cyber-agentkit": patch
---

`skill accept`, `skill test`, and `skill attest` write a skill's expected results with `writeJsonFile`, and `harness add` and `harness remove` write a JSON declaration file with it, so each file follows the repository's formatter and passes its format check with no hand edit.
