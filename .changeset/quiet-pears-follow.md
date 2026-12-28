---
"cyber-agentkit": patch
---

`instruction rename`, `move`, `split`, and `merge` now rewrite a plain `[#R2]` (or `depends: #R2`) in an override named with `--also`, when the override has no `R2` of its own, so it means the plugin's rule. `instruction trace` lists it, and `instruction delete` is refused while it stands.
