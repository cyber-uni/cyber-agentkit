---
implements:
  asset: ../../.agents/spec/asset/README.md
tests:
  - select-asset.test.ts
metadata:
  ail: "1.0"
---

# Selecting what answers an asset name

## Intent

Writes and removes the selection file of a name.

## Criteria

- **E1** (induced) a full file name is selected among the plugins and the skill that hold a file of exactly that name, in `<name>.select`; an option that holds none is refused.
  <!-- ail sdd.from: asset#{R79, R88} -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a full file name is selected among the plugins and the skill that hold a file of exactly that name, in name.select; an option that holds none is refused"| O1([done])
```
