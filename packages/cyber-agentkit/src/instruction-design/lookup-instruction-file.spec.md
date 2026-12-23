---
implements:
  - ../../.agents/spec/instruction-format/README.md
  - ../../.agents/spec/instruction-model/README.md
tests:
  - lookup-instruction-file.test.ts
imports:
  instruction-format: ../../.agents/spec/instruction-format/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
metadata:
  ail: "1.0"
---

# Reading the other file an edge names

## Intent

Gives `instruction check` and `instruction format` the model of the other file an edge names, so an edge into a file
resolves the same way in both, and tells them nothing when the path is a folder or cannot be read, so the edge is
reported unresolved.

- **E1** (induced) a path to a file gives that file's model, parsed as `instruction check` parses
  it; a folder, a missing path, or a file that cannot be read gives nothing.
  <!-- ail sdd.from: instruction-format#R17, instruction-model#R63 -->
