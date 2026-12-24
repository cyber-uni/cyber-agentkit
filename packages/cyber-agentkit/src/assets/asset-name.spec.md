---
tests:
  - asset-name.test.ts
metadata:
  ail: "1.0"
  ail.implements.asset: ../../.agents/spec/asset/README.md
---

# What an asset name is

## Intent

Reads an asset name and says which kinds it can be, without reading a file, and tells a text file's format from a binary file.

## Criteria

- **E1** (induced) a file name after an optional `<plugin>/` that ends in a bare-name extension is a full file name.
  <!-- ail sdd.from: asset#{R81, R90} -->
- **E2** (induced) another file name that holds a `.` is a full file name only when a file of that name is held, and carries why it is no bare name when it is none.
  <!-- ail sdd.from: asset#{R83, R90} -->
- **E3** (induced) a name with no `.`, or one ending `.select`, is never a full file name.
  <!-- ail sdd.from: asset#{R89, R92} -->
- **E4** (induced) a name with any other character, a deeper folder, or `..` as a part is invalid.
  <!-- ail sdd.from: asset#R90 -->
- **E5** (induced) a text file with an extension of no format of its own has the format `txt`, and a file that holds a zero byte is binary.
  <!-- ail sdd.from: asset#{R81, R85} -->
- **E6** (induced) `parseFullAssetName` takes a name as a full file name only: for one the loader takes as a full file name it answers a name that only the file of exactly that name answers, with no bare name to fall back to, and it answers nothing for any other name.
  <!-- ail sdd.from: 11d0b4a32 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a file name after an optional plugin/ that ends in a bare-name extension is a full file name"| O1([done])
  D -->|"E2: another file name that holds a . is a full file name only when a file of that name is held, and carries why it is no bare name when it is none"| O2([done])
  D -->|"E3: a name with no ., or one ending .select, is never a full file name"| O3([done])
  D -->|"E4: a name with any other character, a deeper folder, or .. as a part is invalid"| O4([done])
  D -->|"E5: a text file with an extension of no format of its own has the format txt, and a file that holds a zero byte is binary"| O5([done])
  D -->|"E6: a name is asked for as a full one"| O6([only the file of that name, or nothing])
```
