---
tests:
  - asset-resolve.command.test.ts
metadata:
  ail: "0.1"
  ail.implements.asset: ../../.agents/spec/asset/README.md
---

# What the by-name asset commands read and print

## Intent

The by-name commands over a resolved asset. Covers what `load` prints when the file that answers is binary, and the skill's own files in `names`.

## Criteria

- **E1** (derived) in text, one binary name prints its path on stdout, says on stderr that the file is binary, and exits 0.
  <!-- ail sdd.from: asset#R85 -->
- **E2** (derived) with several names, the block of a binary one carries the path in an attribute.
  <!-- ail sdd.from: asset#R85 -->
- **E3** (derived) structured output gives the `path` of a binary file and no `content`.
  <!-- ail sdd.from: asset#R85 -->
- **E4** (derived) `names` with `--default` lists the skill's own files too.
  <!-- ail sdd.from: asset#{R8, R86} -->
- **E5** (derived) structured output keeps the empty `content` of an empty file.
  <!-- ail sdd.from: asset#R94 -->
- **E6** (derived) the path in a block's attribute has `&`, `"`, and `<` escaped.
  <!-- ail sdd.from: asset#R85 -->
- **E7** (derived) `load` shows the `not-utf8` warning on stderr in text and among the warnings in structured output, and exits 0.
  <!-- ail sdd.from: asset#R102 -->
- **E8** (derived) an ambiguous name with no option says why in the structured output of `load`, in `where`, and in its `names` row; one with options adds nothing.
  <!-- ail sdd.from: asset#R100 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: in text, one binary name prints its path on stdout, says on stderr that the file is binary, and exits 0"| O1([done])
  D -->|"E2: with several names, the block of a binary one carries the path in an attribute"| O2([done])
  D -->|"E3: structured output gives the path of a binary file and no content"| O3([done])
  D -->|"E4: names with --default lists the skill own files too"| O4([done])
  D -->|"E5: structured output keeps the empty content of an empty file"| O5([done])
  D -->|"E6: the path in an attribute of a block is escaped"| O6([done])
  D -->|"E7: load shows the not-utf8 warning in text and structured output"| O7([done])
  D -->|"E8: load, where, and names say why no option is offered"| O8([done])
```
