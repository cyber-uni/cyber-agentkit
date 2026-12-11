---
"cyber-agentkit": patch
---

A `skill test` stub now keeps the replaced skill's other front-matter fields, such as `metadata` and `user-invocable`, so a lookup by what a skill declares finds the stub as it finds the real skill. Only the body is replaced; `name` and `description` are unchanged. Fields that change how a skill runs (`allowed-tools`, `hooks`, `context`, `agent`, `model`) are still left out.
