---
tests:
  - asset.command.test.ts
metadata:
  ail: "1.0"
  ail.implements.asset: ../../.agents/spec/asset/README.md
---

# Writing an asset by path

## Intent

The `create` and `update` commands. Covers what they take from a `--from` file, and one that cannot be read.

## Criteria

- **E1** (induced) a `--from` file that is missing or cannot be read is refused with the code `from-unreadable`, and nothing is written.
  <!-- ail sdd.from: asset#R6 -->
- **E2** (induced) the bytes of a `--from` file are written unchanged.
  <!-- ail sdd.from: asset#{UC1, R93} -->
- **E3** (induced) after `select`, the one file that answers is named: its plugin, `default`, or its tier.
  <!-- ail sdd.from: asset#R103 -->
- **E4** (induced) `select` gives the warnings of its result: in the result in JSON, on stderr otherwise.
  <!-- ail sdd.from: asset#R103 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a --from file that is missing or cannot be read is refused with the code from-unreadable, and nothing is written"| O1([done])
  D -->|"E2: the bytes of a --from file are written unchanged"| O2([done])
  D -->|"E3: select names the tier of a file that answers over the selection"| O3([done])
  D -->|"E4: select shows the warnings of its result"| O4([done])
```
