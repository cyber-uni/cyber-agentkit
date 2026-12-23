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
- **E4** (induced) a project destination whose real location is outside the repository root, a dangling link and a linked parent folder included, is refused with `path-invalid`, and nothing is written.
  <!-- ail sdd.from: asset#R80, src/assets/copy-asset.ts -->
- **E5** (induced) a destination that E4 does not refuse, on a dangling link in either scope, is refused with `exists`: nothing is written through it.
  <!-- ail sdd.from: asset#R80, src/assets/copy-asset.ts -->
- **E6** (induced) in the user scope, a linked folder on the way to the destination is followed wherever it leads.
  <!-- ail sdd.from: asset#R80, src/assets/copy-asset.ts -->
- **E7** (induced) a project destination that a link leads into a `.git` or `node_modules` folder is refused with `path-invalid`, and nothing is written.
  <!-- ail sdd.from: asset#R80, src/assets/copy-asset.ts -->
- **E8** (induced) in the home folder, links under the project `assets/` folder are followed.
  <!-- ail sdd.from: asset#R99, src/assets/copy-asset.ts -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: the bytes of the source's file are copied to a file of the same name"| O1([done])
  D -->|"E2: a full file name is refused when the folder holds a file of that name, and a bare name when it holds a file the bare name finds"| O2([done])
  D -->|"E3: the managed tier is refused as a source with the cause managed-copy-refused"| O3([done])
  D -->|"E4: a project destination leads out of the repository through a link"| O4([refused])
  D -->|"E5: the destination is on a dangling link"| O5([refused])
  D -->|"E6: a user destination is in a linked folder"| O6([the linked file is written])
  D -->|"E7: a link leads a project destination into .git or node_modules"| PE7([refused])
  D -->|"E8: the root is the home folder"| PE8([the link is followed])
```
