---
"cyber-agentkit": minor
---

A blueprint's solution is optional: `<id>.<system>` (for example `project-tracker.blueprints.github`) is a valid blueprint name that builds on `<system>.capabilities`, and `reference check` no longer fails it for naming no solution. `<id>.<system>.<solution>` works as before, for a system with more than one way to fulfill the interface. The system is always the first segment and has no dot, and a capability registry entry may list either form.
