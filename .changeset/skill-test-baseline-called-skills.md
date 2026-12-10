---
"cyber-agentkit": patch
---

`skill test` keys a case's baseline on only the other skills its runs called. Every skill's name and description stay in the key, since the harness lists them to every run, but another skill's body, references, scripts, and assets count only for a case whose recorded baseline runs called that skill. A change to a skill no recorded baseline called no longer reruns the baselines of every case in the plugin. Each run records the skills its Skill calls named, the result lists them per case under `baselineCalls`, and an expected entry records the hash of each called skill's folder under `hashes.baselineSkills`. When a called skill changes, `baseline rerun:` names it, as in `skill code changed`. A run that reads another skill's files without calling it is not caught, a known limit.
