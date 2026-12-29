---
name: instruction
description: By name only
argument-hint: "<anything the ail skill takes>"
---

# Instruction

This skill was renamed to `ail`. Its name stays until the next major release, so that a caller who uses it still
works.

1. Load the `ail` skill of `cyber-agentkit`.
2. Give it the request as given, with every argument, and follow it. A request with no arguments stays one with no
   arguments.
3. Say once that `instruction` is now `ail`.

## Done when

- **C1.** The request was carried out by the `ail` skill, and the reply said once that `instruction` is now `ail`.
