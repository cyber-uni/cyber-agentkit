---
implements:
  asset: ../../.agents/spec/asset/README.md
tests:
  - asset.command.test.ts
metadata:
  ail: "1.0"
---

# Writing an asset by path

## Intent

The `create` and `update` commands. Covers what they take from a `--from` file, and one that cannot be read.

## Criteria

- **E1** (induced) a `--from` file that is missing or cannot be read is refused with the code `from-unreadable`, and nothing is written.
  <!-- ail sdd.from: asset#R6 -->
- **E2** (induced) the bytes of a `--from` file are written unchanged.
  <!-- ail sdd.from: asset#{UC1, R93} -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a --from file that is missing or cannot be read is refused with the code from-unreadable, and nothing is written"| O1([done])
  D -->|"E2: the bytes of a --from file are written unchanged"| O2([done])
```
