---
tests:
  - delete-instruction-text.test.ts
metadata:
  ail: "0.1"
  ail.implements.delete: ../../.agents/spec/instruction-model/delete/README.md
  ail.implements.delete-across-files: ../../.agents/spec/instruction-model/delete-across-files/README.md
---

# Delete with text: taking a whole entry or section out of a file

## Use cases

None yet.

## Decision graph

```mermaid
flowchart TD
  call -->|E1| o1[entry removed]
  call -->|E2| o2[section removed]
  call -->|E3| o3[refused with every use]
  call -->|E4| o4[inside uses ignored]
  call -->|E5| o5[named file untouched]
  call -->|E6| o6[nothing removed]
  call -->|E7| o7[one blank line]
  call -->|E8| o8[bytes kept]
  call -->|E9| o9[removed by place]
  call -->|E10| o10[refused to keep the text]
  call -->|E11| o11[lead-in comment kept]
  call -->|E12| o12[refused to keep a region whole]
  call -->|E13| o13[refused with every place of an override]
```

## Intent

Removes the whole entry or section an address names, or refuses and lists what still uses it. It reads no file and writes
none: the command does both.

- **E1** (induced) an entry goes whole, with what is nested in it and its comments, and the answer holds that text.
  <!-- ail sdd.from: delete#R11 -->
- **E2** (induced) a section, one named by its heading anchor too, goes with everything under it up to the next heading at its level or above.
  <!-- ail sdd.from: delete#R20 -->
- **E3** (induced) a `depends` edge, a mention, or a cited use outside the removed text that names a declaration in it, in the file or a named one, refuses the removal, and each one is listed.
  <!-- ail sdd.from: delete#R13 -->
- **E4** (induced) a use written inside the removed text does not count.
  <!-- ail sdd.from: delete#R14 -->
- **E5** (induced) a named file that does not opt in adds no use, and no named file is rewritten.
  <!-- ail sdd.from: delete-across-files#R21 -->
- **E6** (induced) a file that does not opt in, and an address that names nothing or more than one declaration, remove nothing.
  <!-- ail sdd.from: delete#R19 -->
- **E7** (induced) where two blank lines would meet, the ones that followed the removed text go; every other character stays.
  <!-- ail sdd.from: delete#R17 -->
- **E8** (induced) the byte order mark and the line breaks of the file stay, in the rewritten text and in the removed text.
  <!-- ail sdd.from: delete#R17 -->
- **E9** (induced) a declaration is in the removed text when it starts there, whatever its id path, and the last lines of a file with no final line break can be removed.
  <!-- ail sdd.from: delete#R15 -->
- **E10** (induced) nothing is removed when a Markdown block or link that stays would change kind or go, or a section or entry that stays would change its id, state, source, seal, edges, or keys.
  <!-- ail sdd.from: delete#R21 -->
- **E11** (induced) a comment that is no annotation and sits right above the next heading stays when the section before it goes.
  <!-- ail sdd.from: delete#R22 -->
- **E12** (induced) nothing is removed when the removal would take one comment of a region's begin and end pair and leave the other.
  <!-- ail sdd.from: delete#R23 -->
- **E13** (derived) a place where a named override of the file replaces or removes anything in the removed text refuses the removal and is listed, when the caller tells what reference each file answers.
  <!-- ail from: delete-across-files#{R24, R26} -->
  <!-- ail sdd.from: delete-across-files#{R24, R26} -->
