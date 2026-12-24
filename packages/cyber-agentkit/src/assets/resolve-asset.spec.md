---
tests:
  - resolve-asset.test.ts
metadata:
  ail: "1.0"
  ail.implements.asset: ../../.agents/spec/asset/README.md
---

# Which file answers an asset name

## Intent

Decides whether a name is a full file name or a bare one, the only place that does, and answers it from the highest tier that holds it. Every by-name call reads its decision from here.

## Criteria

- **E1** (induced) a full file name is answered by the file of exactly that name from the highest tier that holds one, whatever its extension, an empty file included.
  <!-- ail sdd.from: asset#{R81, R94} -->
- **E2** (induced) a name that can be either is a full file name when a file of exactly that name is in any folder read, or, qualified, in that plugin's folder; otherwise it is a bare name.
  <!-- ail sdd.from: asset#{R83, R84} -->
- **E3** (induced) a bare name finds only a file with a bare-name extension, within one folder the first in their order.
  <!-- ail sdd.from: asset#{R82, R92} -->
- **E4** (induced) a selection decides only the name it was made for.
  <!-- ail sdd.from: asset#{R88, R89} -->
- **E5** (induced) a binary file is found with the format `binary`, its absolute path, and no content, through `loadAsset` too.
  <!-- ail sdd.from: asset#R85 -->
- **E6** (induced) a name that is no bare name and no held file is invalid.
  <!-- ail sdd.from: asset#R90 -->
- **E7** (induced) a bare name passes over an empty file for one in a lower tier.
  <!-- ail sdd.from: asset#R92 -->
- **E8** (induced) a file another of its folder answers before is warned as ignored for the bare name, under the code `file-ignored`.
  <!-- ail sdd.from: asset#R92 -->
- **E9** (induced) for `<plugin>/<name>` a project file answers over the plugin's, and the name is missing when the plugin does not hold it, even with a project file.
  <!-- ail sdd.from: asset#R95 -->
- **E10** (induced) a selection ignored for naming a plugin without the asset hides a lower one, and one with unreadable text does not.
  <!-- ail sdd.from: asset#R79 -->
- **E11** (induced) a plugin's empty file counts as held for ambiguity.
  <!-- ail sdd.from: asset#R92 -->
- **E12** (induced) a selection that names an empty file still holds for a bare name, and is warned `selection-empty`.
  <!-- ail sdd.from: asset#R101 -->
- **E13** (induced) a text file that answers and is not valid UTF-8 is warned `not-utf8`; a binary one is not.
  <!-- ail sdd.from: asset#R102 -->
- **E14** (induced) the `default-in-tier` warning says that a default asset is a file in the skill’s own `assets/` folder.
  <!-- ail sdd.from: asset#R104 -->
- **E15** (induced) an `ambiguous` bare name offers no option whose file is empty, and suggests no `select` when every one is.
  <!-- ail sdd.from: asset#R100 -->
- **E16** (induced) `assetTargetFile` answers the file that the resolver answers a full file name with, and nothing when the name is missing, ambiguous, or no full file name.
  <!-- ail sdd.from: 11d0b4a32 -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: a full file name is answered by the file of exactly that name from the highest tier that holds one, whatever its extension, an empty file included"| O1([done])
  D -->|"E2: a name that can be either is a full file name when a file of exactly that name is in any folder read, or, qualified, in that plugin's folder; otherwise it is a bare name"| O2([done])
  D -->|"E3: a bare name finds only a file with a bare-name extension, within one folder the first in their order"| O3([done])
  D -->|"E4: a selection decides only the name it was made for"| O4([done])
  D -->|"E5: a binary file is found with the format binary, its absolute path, and no content, through loadAsset too"| O5([done])
  D -->|"E6: a name that is no bare name and no held file is invalid"| O6([done])
  D -->|"E7: a bare name passes over an empty file for one in a lower tier"| O7([done])
  D -->|"E8: a second file of a folder is ignored for the bare name only"| O8([done])
  D -->|"E9: a qualified name is missing unless its plugin holds it"| O9([done])
  D -->|"E10: an ignored selection hides a lower one only when its text reads as a name"| O10([done])
  D -->|"E11: an empty plugin file counts as held"| O11([done])
  D -->|"E12: a selection naming an empty file is warned for a bare name"| O12([done])
  D -->|"E13: a text file that is not valid UTF-8 is warned"| O13([done])
  D -->|"E14: the default-in-tier warning names the skill own assets folder"| O14([done])
  D -->|"E15: an ambiguous answer offers no empty option"| O15([done])
  D -->|"E16: the file of a full file name is asked for"| O16([the answering file, or nothing])
```
