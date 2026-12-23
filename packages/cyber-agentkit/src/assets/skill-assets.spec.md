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
- **E5** (induced) a write that links lead into a `.git` or `node_modules` folder below the repository, in any case of letters, is refused with `path-invalid`.
  <!-- ail sdd.from: asset#R2, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E6** (induced) a folder of either name that no link leads to, and a link that stays inside the repository and leads to neither, are written to.
  <!-- ail sdd.from: asset#R2, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E7** (induced) a path through a linked folder that stays inside `assets/` is shown, written, and deleted as any path, and `list` lists no file through it.
  <!-- ail sdd.from: asset#UC1.6, src/assets/skill-assets.ts -->
- **E8** (induced) once a link in the repository is followed, a location in a `.git` or `node_modules` folder at any depth, or at or below the repository's own two, is refused.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E9** (induced) that holds when `.git` or `node_modules` is itself a link to another folder.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E10** (induced) a link that goes by `node_modules` to a workspace folder is written through, and a worktree's git folder is refused as outside the repository.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E11** (induced) the repository is the nearest folder at or above the root that holds `.git`, above a nested workspace root.
  <!-- ail sdd.from: asset#K11, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E12** (induced) a `create` below a dangling link that stays in bounds is refused with `path-invalid`, naming the link.
  <!-- ail sdd.from: asset#R98, src/assets/skill-assets.ts -->
- **E13** (induced) a linked path that reaches a nested `node_modules` folder, or the `.git` folder of a submodule, is refused.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E14** (induced) a link that only leads to the repository does not count.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts, src/assets/project-location.ts -->
- **E15** (induced) a skill folder reached through a link is written like any other: a folder of either name below `assets/` that no link there leads to is written.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts -->
- **E16** (induced) what a link at `assets/` or below leads into a tool folder, and a skill folder led into one by a link, stay refused.
  <!-- ail sdd.from: asset#R97, src/assets/skill-assets.ts -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: the real location is outside assets/, or the links loop"| O1([refused])
  D -->|"E2: a write, and assets/ leads out of the repository"| O2([refused])
  D -->|"E3: create at a path that holds a link"| O3([refused])
  D -->|"E4: update through a link that stays inside"| O4([the linked file is written])
  D -->|"E5: a write that links lead into a .git or node_modules folder below the repository, in any case of letters, is refused with path-invalid"| PE5([refused])
  D -->|"E6: a folder of either name that no link leads to, or a link that leads to neither"| PE6([written])
  D -->|"E7: a path through a linked folder that stays inside"| PE7([served])
  D -->|"E8: once a link in the repository is followed, a location in a .git or node_modules folder at any depth, or at or below the repository's own two, is refused"| PE8([refused])
  D -->|"E9: .git or node_modules is itself a link"| PE9([refused])
  D -->|"E10: a link goes by node_modules to a workspace folder, or to the git folder of a worktree"| PE10([written or refused])
  D -->|"E11: a workspace root is nested below the git folder"| PE11([the git folder is the repository])
  D -->|"E12: create below a dangling link"| PE12([refused])
  D -->|"E13: a linked path reaches a nested tool folder"| PE13([refused])
  D -->|"E14: a link leads to the repository itself"| PE14([written])
  D -->|"E15: a link leads to the skill folder, and none at assets/ or below"| PE15([written])
  D -->|"E16: a link at assets/ or below, or of the skill folder, leads into a tool folder"| PE16([refused])
```
