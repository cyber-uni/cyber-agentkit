---
tests:
  - asset-catalog.test.ts
metadata:
  ail: "1.0"
  ail.implements.asset: ../../.agents/spec/asset/README.md
---

# The names the asset folders hold

## Intent

Lists the names a caller can load, one row each.

## Criteria

- **E1** (induced) a row is listed for each bare name that finds a file, and for the full file name of each other file that a full file name loads; a file its bare name gives has no row of its own.
  <!-- ail sdd.from: asset#R86 -->
- **E2** (induced) for an ambiguous bare name, the file of each option has no row of its own.
  <!-- ail sdd.from: asset#R86 -->
- **E3** (induced) no selection file is listed.
  <!-- ail sdd.from: asset#{R86, R89} -->
- **E4** (induced) an empty option of an ambiguous bare name does not cover its full file name, which is listed.
  <!-- ail sdd.from: asset#{R86, R100} -->
- **E5** (induced) the row of an ambiguous name with no option carries the reason, and one with options does not.
  <!-- ail sdd.from: asset#R100 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a row is listed for each bare name that finds a file, and for the full file name of each other file that a full file name loads; a file its bare name gives has no row of its own"| O1([done])
  D -->|"E2: for an ambiguous bare name, the file of each option has no row of its own"| O2([done])
  D -->|"E3: no selection file is listed"| O3([done])
  D -->|"E4: an empty option does not cover a full file name"| O4([done])
  D -->|"E5: a row with no option carries the reason"| O5([done])
```
