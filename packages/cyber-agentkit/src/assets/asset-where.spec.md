---
tests:
  - asset-where.test.ts
metadata:
  ail: "1.0"
  ail.implements.asset: ../../.agents/spec/asset/README.md
---

# Where an override of an asset is written

## Intent

Gives the project and user paths an override or a selection of a name is written to.

## Criteria

- **E1** (induced) for a full file name, each place is the path of the file of exactly that name.
  <!-- ail sdd.from: asset#R87 -->
- **E2** (induced) for a bare name, each place leaves the extension open.
  <!-- ail sdd.from: asset#R82 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: for a full file name, each place is the path of the file of exactly that name"| O1([done])
  D -->|"E2: for a bare name, each place leaves the extension open"| O2([done])
```
