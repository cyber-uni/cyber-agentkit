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
- **E2** (induced) a project selection file whose real location is outside the repository root, a dangling link and a linked parent folder included, is refused with `path-invalid`: nothing is written or removed.
  <!-- ail sdd.from: asset#R79, src/assets/select-asset.ts -->
- **E3** (induced) in the user scope, a link is followed wherever it leads.
  <!-- ail sdd.from: asset#R79, src/assets/select-asset.ts -->
- **E4** (induced) a project selection that a link leads into a `.git` or `node_modules` folder is refused with `path-invalid`: nothing is written or removed.
  <!-- ail sdd.from: asset#R79, src/assets/select-asset.ts -->
- **E5** (induced) writing a selection whose folder does not exist because a link leads there is refused with `path-invalid`, naming the link.
  <!-- ail sdd.from: asset#R79, src/assets/select-asset.ts -->
- **E6** (induced) a selection that reaches the `.git` or `node_modules` of the repository is refused when that folder is itself a link.
  <!-- ail sdd.from: asset#R97, src/assets/select-asset.ts -->
- **E7** (induced) a selection link inside the git repository is followed from a nested workspace root.
  <!-- ail sdd.from: asset#K11, src/assets/select-asset.ts -->
- **E8** (induced) in the home folder, links under the project `assets/` folder are followed.
  <!-- ail sdd.from: asset#R99, src/assets/select-asset.ts -->
- **E9** (induced) the root's own links are followed before the repository is looked for.
  <!-- ail sdd.from: asset#K11, src/assets/select-asset.ts -->
- **E10** (induced) clearing removes a selection link that dangles.
  <!-- ail sdd.from: asset#R79, src/assets/select-asset.ts -->
- **E11** (induced) a selection that a link takes to a place inside `node_modules` at any depth is refused.
  <!-- ail sdd.from: asset#R97, src/assets/select-asset.ts -->
- **E12** (induced) a project `assets/` folder that is a link to a folder that does not exist is refused, naming the link.
  <!-- ail sdd.from: asset#R98, src/assets/select-asset.ts -->
- **E13** (induced) for a bare name, an option whose file is empty is refused, saying so, and is not listed; a full file name keeps it.
  <!-- ail sdd.from: asset#R100 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a full file name is selected among the plugins and the skill that hold a file of exactly that name, in name.select; an option that holds none is refused"| O1([done])
  D -->|"E2: a project selection file leads out of the repository through a link"| O2([refused])
  D -->|"E3: a user selection file is on a link"| O3([the link is followed])
  D -->|"E4: a link leads a project selection into .git or node_modules"| PE4([refused])
  D -->|"E5: writing a selection whose folder does not exist because a link leads there is refused with path-invalid, naming the link"| PE5([refused])
  D -->|"E6: the selection reaches a linked .git or node_modules"| PE6([refused])
  D -->|"E7: a nested workspace root"| PE7([the link is followed])
  D -->|"E8: the root is the home folder"| PE8([the link is followed])
  D -->|"E9: the root is a link"| PE9([the repository of its target])
  D -->|"E10: clear a dangling selection link"| PE10([the link is removed])
  D -->|"E11: a link takes the selection inside a nested node_modules"| PE11([refused])
  D -->|"E12: the project folder is a link to a folder that does not exist"| PE12([refused])
  D -->|"E13: a bare name refuses an option whose file is empty and lists no such option"| O13([done])
```
