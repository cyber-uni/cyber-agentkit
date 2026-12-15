---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - declared-sections.test.ts
---

# A plugin's declared sections, read from its folder or from a git ref

## Intent

Finds a plugin's section texts and histories where its own manifest declares them, in the working folder or at a git
ref, and answers each section's text and history under its id path. It writes nothing.

- E1 (induced, instruction-enhance#R1, R23, K5): the plugin's root `plugin.json` declares one folder, relative to the
  plugin root, at `extensions["org.cyberuni.cyber-agentkit"].sections`; the sections are read from that folder, whatever
  it is named.
- E2 (induced, instruction-enhance#R23, K2): the namespace of the sections is the manifest's `name`.
- E3 (induced, history#R3): a section `<id>.md` has its history `<id>.history.md` beside it; an id path `a/b` is
  `a/b.md` and `a/b.history.md` in nested folders. A section with no history file has an empty history.
- E4 (induced, history#R3): a history file with no section text beside it is not a section.
- E5 (induced, history#R9): a manifest the plugin does not have fails `manifest-missing`; one with no declaration,
  `sections-undeclared`; a declared folder that is not a folder, `sections-folder-missing`; a folder outside the plugin
  root, `sections-outside-root`. None is a section with an entry missing.
- E6 (induced, history#R8, UC2.3): at a git ref, the manifest, the folder, the sections, and the histories are read as
  the ref holds them, so a moved folder is found where the ref declares it. A baseline that holds no manifest, a
  manifest with no sections declaration, or a declared folder it does not hold holds no sections: every section now counts
  as new and nothing is required (history#UC2.1, UC2.4, R28), so the first adoption of the declaration passes. A manifest
  the ref holds that does not parse, or a folder outside the root, is `baseline-unreadable` (E7).
- E7 (induced, history#R8, UC2.3): a ref git cannot resolve, a folder git cannot read, or a manifest the ref holds that does not parse fails `baseline-unreadable`
  with git's reason, apart from every problem of the sections.
- E8 (induced, history#R9): reading changes no file.
