---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - history-key.test.ts
metadata:
  ail: "1.0"
---

# The history key of a plugin section

## Intent

Names the history of a plugin section: its plugin's name and its id path. It is pure, and small so that the judgment
of a present section can share it.

- **E1** (induced) the key is the plugin's name, a colon, and the id path, such as
  `plugin:commits/refs`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md K2, .agents/spec/instruction-enhance/history/README.md R3 -->
- **E2** (induced) the same id path under two plugins gives two keys, and a plugin with the
  same name as an owner's section never shares its history.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md K2, .agents/spec/instruction-enhance/README.md K1 -->
- **E3** (induced) a renamed id gives a different key, so the new key shares nothing with the old one.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R4, .agents/spec/instruction-enhance/history/README.md UC1.2 -->
- **E4** (induced) `isSectionIdPath` is the one id-path rule `retire` and the reader share: `/`-joined
  segments, none empty, `.` or `..`, none holding whitespace, `\` or `:`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R39 -->
