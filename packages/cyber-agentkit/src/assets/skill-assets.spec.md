---
implements:
  asset: ../../.agents/spec/asset/README.md
tests:
  - skill-assets.test.ts
metadata:
  ail: "1.0"
---

# Operating on one skill's assets by path

## Intent

Lists, shows, writes, and deletes the files of one skill's `assets/` folder, and keeps each of them inside it.

## Criteria

- **E1** (induced) a path whose real location, a dangling link's target included, is outside `assets/` is refused with `path-invalid` before anything is written; links that loop are refused too.
  <!-- ail sdd.from: asset#{R2, UC1.6}, src/assets/skill-assets.ts -->
- **E2** (induced) `create`, `update`, and `delete` are refused with `path-invalid` when the real location of `assets/` is outside the repository.
  <!-- ail sdd.from: asset#R2, src/assets/skill-assets.ts -->
- **E3** (induced) `create` at a path that holds a link, dangling or not, is refused and writes nothing through it.
  <!-- ail sdd.from: asset#R2, src/assets/skill-assets.ts -->
- **E4** (induced) `update` through a link that stays inside `assets/` writes to the file it links to.
  <!-- ail sdd.from: asset#UC1.6, src/assets/skill-assets.ts -->
- **E5** (induced) a write that a link leads into a `.git` or `node_modules` folder below the repository root, in any case of letters, is refused with `path-invalid`.
  <!-- ail sdd.from: asset#R2, src/assets/skill-assets.ts -->
- **E6** (induced) a folder of either name that no link leads to, and a link that stays inside the repository and leads to neither, are written to.
  <!-- ail sdd.from: asset#R2, src/assets/skill-assets.ts -->
- **E7** (induced) a path through a linked folder that stays inside `assets/` is shown, written, and deleted as any path, and `list` lists no file through it.
  <!-- ail sdd.from: asset#UC1.6, src/assets/skill-assets.ts -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: the real location is outside assets/, or the links loop"| O1([refused])
  D -->|"E2: a write, and assets/ leads out of the repository"| O2([refused])
  D -->|"E3: create at a path that holds a link"| O3([refused])
  D -->|"E4: update through a link that stays inside"| O4([the linked file is written])
  D -->|"E5: a link leads a write into .git or node_modules"| PE5([refused])
  D -->|"E6: a folder of either name that no link leads to, or a link that leads to neither"| PE6([written])
  D -->|"E7: a path through a linked folder that stays inside"| PE7([served])
```
