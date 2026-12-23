---
implements:
  asset: ../../.agents/spec/asset/README.md
tests:
  - asset-resolve.command.test.ts
metadata:
  ail: "1.0"
---

# What `asset load` prints for a binary file

## Intent

The command over a resolved asset. Covers what it prints when the file that answers is binary.

## Criteria

- **E1** (induced) in text, one binary name prints its path on stdout, says on stderr that the file is binary, and exits 0.
  <!-- ail sdd.from: asset#R85 -->
- **E2** (induced) with several names, the block of a binary one carries the path in an attribute.
  <!-- ail sdd.from: asset#R85 -->
- **E3** (induced) structured output gives the `path` of a binary file and no `content`.
  <!-- ail sdd.from: asset#R85 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: in text, one binary name prints its path on stdout, says on stderr that the file is binary, and exits 0"| O1([done])
  D -->|"E2: with several names, the block of a binary one carries the path in an attribute"| O2([done])
  D -->|"E3: structured output gives the path of a binary file and no content"| O3([done])
```
