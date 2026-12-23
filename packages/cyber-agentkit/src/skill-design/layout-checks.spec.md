---
implements:
  - ../../.agents/spec/instruction-model/imports/spec.md
tests:
  - layout-checks.test.ts
imports:
  imports: ../../.agents/spec/instruction-model/imports/spec.md
metadata:
  ail: "1.0"
---

# Layout checks: the paths a skill's short keys name

## Intent

SHP-8 fails a skill that ships when its text links or names a file outside its folder. A declaration of a short key
names a file too, but nothing reads that file until a use of the key is followed, so it counts only in the files a run
of the skill loads.

- **E1** (induced) SHP-8 fails a short key declared for a path that leaves the skill's folder, or an absolute one, in `SKILL.md` and in each Markdown file it leads to: one that a loaded file links, names as a path, names in a dependency or a mention, or loads by name from the skill's own defaults. It says so in the words it uses for any other path outside.
  <!-- ail sdd.from: imports#R17 -->
- **E2** (induced) SHP-8 says nothing of such a declaration in a file no loaded file leads to, and a declaration by itself leads to no file.
  <!-- ail sdd.from: imports#{R17, R12} -->
- **E3** (induced) SHP-8 gives a dependency or a mention written with a short key the result it gives the same one with the target written out, also in a file no run loads.
  <!-- ail sdd.from: imports#{R1, R17} -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a file of a skill declares a path outside the skill folder] --> D{what holds}
  D -->|"E1: a run loads the file"| O1([SHP-8 fails])
  D -->|"E2: no run loads the file"| O2([SHP-8 passes])
  D -->|"E3: a dependency or a mention uses a key"| O3([the result of the target written out])
```
