---
"cyber-agentkit": minor
---

Let an eval case replace commands with `stubs: { commands: [...] }`, so `skill test` runs a skill that ends in a system effect without the effect. Each run finds a stand-in for the command first on `PATH`, which records the call and does nothing. The new checks `command-called` and `command-not-called` decide a criterion from the recorded calls: the arguments, the count, and whether the call came after a file was written. The `plugin-eval` backend does not run such a case.
