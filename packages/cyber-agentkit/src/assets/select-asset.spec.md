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
- **E5** (induced) a selection file on a dangling link whose target has no parent folder is refused with `path-invalid`, naming the link.
  <!-- ail sdd.from: asset#R79, src/assets/select-asset.ts -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a full file name is selected among the plugins and the skill that hold a file of exactly that name, in name.select; an option that holds none is refused"| O1([done])
  D -->|"E2: a project selection file leads out of the repository through a link"| O2([refused])
  D -->|"E3: a user selection file is on a link"| O3([the link is followed])
  D -->|"E4: a link leads a project selection into .git or node_modules"| PE4([refused])
  D -->|"E5: the selection file is on a dangling link with no parent folder"| PE5([refused])
```
