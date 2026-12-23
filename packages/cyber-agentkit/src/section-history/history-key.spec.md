---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - history-key.test.ts
---

# The history key of a plugin section

## Intent

Names the history of a plugin section: its plugin's name and its id path. It is pure, and small so that the judgment
of a present section can share it.

- E1 (induced, .agents/spec/instruction-enhance/README.md K2, .agents/spec/instruction-enhance/history/README.md R3): the key is the plugin's name, a colon, and the id path, such as
  `plugin:commits/refs`.
- E2 (induced, .agents/spec/instruction-enhance/README.md K2, .agents/spec/instruction-enhance/README.md K1): the same id path under two plugins gives two keys, and a plugin with the
  same name as an owner's section never shares its history.
- E3 (induced, .agents/spec/instruction-enhance/history/README.md R4, .agents/spec/instruction-enhance/history/README.md UC1.2): a renamed id gives a different key, so the new key shares nothing with the old one.
- E4 (induced, .agents/spec/instruction-enhance/README.md R39): `isSectionIdPath` is the one id-path rule `retire` and the reader share: `/`-joined
  segments, none empty, `.` or `..`, none holding whitespace, `\` or `:`.
