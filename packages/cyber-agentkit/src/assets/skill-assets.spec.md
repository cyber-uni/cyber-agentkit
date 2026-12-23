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

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: the real location is outside assets/, or the links loop"| O1([refused])
  D -->|"E2: a write, and assets/ leads out of the repository"| O2([refused])
  D -->|"E3: create at a path that holds a link"| O3([refused])
  D -->|"E4: update through a link that stays inside"| O4([the linked file is written])
```
