---
"cyber-agentkit": minor
---

Bundles shrink when you import only part of the library. The inlined `yaml` is now version 3 and sits in its own file, so a bundler drops it when nothing you import reads YAML: importing only `detectHarness`, `harnessIds`, and `skillsDirectories` bundles to about 7 KB instead of 120 KB.

`engines.node` is now `^22.12 || >=24`, the versions `yaml` 3 supports; Node 22 before 22.12 and Node 23 are no longer supported.
