---
implements:
  asset: ../../.agents/spec/asset/README.md
tests:
  - copy-asset.test.ts
metadata:
  ail: "1.0"
---

# Copying an asset into a tier folder

## Intent

Copies the file a source holds under a name into the project or user `assets/` folder.

## Criteria

- **E1** (induced) the bytes of the source's file are copied to a file of the same name.
  <!-- ail sdd.from: asset#R80 -->
- **E2** (induced) a full file name is refused when the folder holds a file of that name, and a bare name when it holds a file the bare name finds.
  <!-- ail sdd.from: asset#R80 -->
- **E3** (induced) the managed tier is refused as a source with the cause `managed-copy-refused`.
  <!-- ail sdd.from: asset#R80 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: the bytes of the source's file are copied to a file of the same name"| O1([done])
  D -->|"E2: a full file name is refused when the folder holds a file of that name, and a bare name when it holds a file the bare name finds"| O2([done])
  D -->|"E3: the managed tier is refused as a source with the cause managed-copy-refused"| O3([done])
```
