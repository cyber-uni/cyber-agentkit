---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - history-key.test.ts
imports:
  instruction-enhance: ../../.agents/spec/instruction-enhance/README.md
  history: ../../.agents/spec/instruction-enhance/history/README.md
metadata:
  ail: "1.0"
---

# The history key of a plugin section

## Intent

Names the history of a plugin section: its plugin's name and its id path. It is pure, and small so that the judgment
of a present section can share it.

- **E1** (induced) the key is the plugin's name, a colon, and the id path, such as
  `plugin:commits/refs`.
  <!-- ail sdd.from: instruction-enhance#K2, history#R3 -->
- **E2** (induced) the same id path under two plugins gives two keys, and a plugin with the
  same name as an owner's section never shares its history.
  <!-- ail sdd.from: instruction-enhance#K2, instruction-enhance#K1 -->
- **E3** (induced) a renamed id gives a different key, so the new key shares nothing with the old one.
  <!-- ail sdd.from: history#R4, history#UC1.2 -->
- **E4** (induced) `isSectionIdPath` is the one id-path rule `retire` and the reader share: `/`-joined
  segments, none empty, `.` or `..`, none holding whitespace, `\` or `:`.
  <!-- ail sdd.from: instruction-enhance#R39 -->
