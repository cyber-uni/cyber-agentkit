---
"cyber-agentkit": minor
---

Let a skill declare its effects outside its own files with `metadata.effects`, such as `system:power`. `skill check` then warns when an effect does not go through one script with an override or dry-run switch, and when an eval case neither stubs it nor is marked `effects: outside` or the new `effects: none`. It also warns when a script powers the machine off, publishes, or merges and the skill does not declare it. `skill test` refuses to run a skill that declares a `system:` effect without the sandbox. A skill that declares nothing is checked as before.
