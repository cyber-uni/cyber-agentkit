---
"cyber-agentkit": minor
---

`skill test` no longer marks every eval scope stale for an edit to the argument hint or to a shared section of `SKILL.md` that a scope never names. The argument hint now belongs to the trigger scope with the description, a shared section stales only the scopes whose own instructions name its heading (a scope that names none counts every section), and a skill added to the plugin still stales the trigger scope and is named as a new skill of the plugin.
