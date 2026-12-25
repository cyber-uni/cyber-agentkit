---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.history: ../../prose-update/history/README.md
  ail.imports.section-history-command: ../../../../src/section-history/section-history.command.ts
  ail.imports.instruction-check: ../../instruction-check/README.md
  ail.imports.instruction-enhance: ../README.md
  ail.imports.check-history: ../../../../src/section-history/check-history.spec.md
  ail.imports.section-history-commands: ../../../../src/section-history/section-history-commands.spec.md
  ail.imports.glossary: ../../glossary.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# history — a plugin retires a section's wording, and a check requires an entry whenever a section's wording changes

Part of [instruction-enhance](../README.md); its terms (K1 to K5) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### **UC1** (induced) — Retire a section's wording (A1.1)

<!-- ail sdd.from: section-history-command -->

- **Trigger:** a plugin author changes a plugin section's wording.
- **Entry points:** library call, primary: `retire` of [prose-update](../../prose-update/history/README.md), unchanged; command, which retires a section's current wording.
- **Inputs:** the section's history, the outgoing wording, a date, and a reason.
- **Success:** the section's history, kept under its history key, holds the outgoing wording at the top and every other entry unchanged.
- **Extensions:**
  - **UC1.1** (induced) The outgoing wording equals the newest retired one: nothing is added.
    <!-- ail sdd.from: history#UC3.2 -->
  - **UC1.2** (approved) The id was renamed: the history of the old key is not read for the new one, and the new one starts empty.
    <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
    <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
  - **UC1.3** (induced) The section had no history: retiring writes one, holding the outgoing wording.
    <!-- ail sdd.from: section-history-command -->

### **UC2** (induced) — Require a history entry when a section's wording changes (A1.2)

<!-- ail sdd.from: section-history-command, check-history -->

- **Trigger:** a CI job or an author checks a change against a baseline.
- **Entry points:** command, primary, for CI.
- **Inputs:** the plugin's sections and histories now, and the baseline.
- **Success:** each plugin section whose wording changed since the baseline has a new history entry that holds its wording at the baseline, and the check passes; otherwise it fails and names each section that has none.
- **Extensions:**
  - **UC2.1** (assumed) A section with no counterpart in the baseline, a new one: nothing is required.
    <!-- ail -->
  - **UC2.2** (assumed) A section removed since the baseline: nothing is required.
    <!-- ail -->
  - **UC2.3** (induced) The baseline cannot be read: the check fails and says why, told apart from a missing entry.
    <!-- ail sdd.from: instruction-check#UC1.3 -->
  - **UC2.4** (induced) The baseline holds no plugin manifest, or a manifest that declares no sections folder, or declares a folder the baseline does not hold: it holds no sections, so every section counts as new and nothing is required.
    <!-- ail sdd.from: UC2.1, section-history-command; sdd.why: a baseline with no sections folder declared failed as unreadable, so the first pull request to declare one could not pass; sdd.decided-by: cyber-agentkit#689 -->
  - **UC2.5** (induced) A section's front matter names a destination that is neither the global agent instructions file nor the repository: the check fails and names the value, told apart from a missing entry.
    <!-- ail sdd.from: instruction-enhance#R42, instruction-enhance#K6, check-history#E17 -->

## Criteria

**History** (UC1)

- **R3** (approved) Each plugin section has one history, kept beside the plugin's section text and keyed by its history key. (UC1)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **R4** (approved) A renamed id starts a new history; the old one is neither read nor moved for it. (UC1.2)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **R5** (induced) Retiring a wording is `retire` of `prose-update`, unchanged, so the entry keeps `prose-update`'s history text shape. (UC1)
  <!-- ail sdd.from: history#R12 -->
- **R30** (induced) Retiring the wording of a section that has no history writes a history for it, holding that wording. (UC1.3)
  <!-- ail sdd.from: UC1.3, section-history-command -->
- **R24** (approved) Retiring is also offered on a command that takes a section and a reason, retires the section's current wording into its history, and leaves the section's text for the author to edit. (UC1)
  <!-- ail from: cyber-agentkit#689 {Q2, O4} -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 {Q2, O4} -->
- **R40** (approved) Retiring a wording, on the command of R24, refuses a section whose history holds an entry that does not parse, says so, and writes no file. (UC1)
  <!-- ail from: cyber-agentkit#689 Q11 -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 Q11 -->

**Check** (UC2)

- **R6** (approved) The check compares the plugin's sections with a baseline and fails when a section's wording changed with no new history entry for it. (UC2)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **R7** (induced) The check passes when every changed section has a history whose newest entry meets R25, whether that entry was added since the baseline or before it, and when no section changed. (UC2)
  <!-- ail sdd.from: R6, R37; sdd.decided-by: cyber-agentkit#689 {Q3, O6, Q6} -->
- **R25** (approved) When a section's wording changed since the baseline, the check passes it only if the history's newest entry equals the section's wording at the baseline; an entry holding other text does not pass it. (UC2)
  <!-- ail from: cyber-agentkit#689 {Q3, O6} -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 {Q3, O6} -->
- **R8** (induced) A baseline whose ref cannot be read, or whose manifest cannot be read (such as an unknown ref, or a manifest that does not parse), fails the check with a reason told apart from a missing entry; a baseline that holds no manifest, no sections declaration, or a declared folder it lacks is not unreadable (R28). (UC2.3)
  <!-- ail sdd.from: UC2.3, instruction-check#R5; sdd.decided-by: cyber-agentkit#689 -->
- **R26** (induced) A section's wording, for deciding that it changed and for R25's equality, is its body (R31) with the front matter and a leading byte-order mark and leading blank lines stripped, line endings read as LF (CRLF is LF), and trailing whitespace trimmed; a change of line-ending style, trailing whitespace alone, or of the front matter alone is no change. Both sides of R25's equality, the wording at the baseline and the history's newest entry, are taken as wording the same way, so blank lines or trailing whitespace inside an entry's fence do not make it differ. (UC2)
  <!-- ail sdd.from: section-history-command; sdd.why: a section's wording is its body only; sdd.decided-by: cyber-agentkit#689 {Q8, P3} -->
- **R27** (induced) A section with no history has an empty history; a history with no section beside it is not a section, so the check requires nothing of it. (UC2)
  <!-- ail sdd.from: section-history-command -->
- **R28** (induced) A baseline that holds no plugin manifest, whose manifest declares no sections folder, or that lacks the folder its manifest declares, holds no sections: the check counts every section as new, requires nothing, and passes; this is told apart from R8's unreadable baseline. (UC2.4)
  <!-- ail sdd.from: UC2.4, section-history-command; sdd.why: a baseline whose manifest declared no sections folder failed as unreadable, so the pull request that first adds the declaration, or repairs a declared folder the baseline lacks, failed CI with no way to pass, against UC2.1; sdd.decided-by: cyber-agentkit#689 -->
- **R41** (approved) A file that lacks the marker at the baseline is not a section there, so a change that adds markers to such files counts each of them as a new section and the check requires nothing of it; this is told apart from R8's unreadable baseline. (UC2.4)
  <!-- ail from: cyber-agentkit#689 Q12 -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 Q12 -->
- **R62** (induced) The check fails a section of the current tree whose destination is neither the global agent instructions file nor the repository, names the value, and tells it apart from a missing entry; a destination invalid only at the baseline does not fail it. (UC2.5)
  <!-- ail sdd.from: instruction-enhance#R42, instruction-enhance#K6, check-history#E17, section-history-commands#E24 -->
- **R37** (approved) R25 decides the check: a changed section passes when its history's newest entry equals its wording at the baseline, even when that entry predates the baseline, and R6's "no new history entry" does not fail it. (UC2)
  <!-- ail from: cyber-agentkit#689 Q6 -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 Q6 -->
- **R35** (approved) A history file whose section file lacks the marker fails the check, with a reason told apart from a missing entry, so a section that lost its marker is not silently dropped (R27); failing it changes no file. (UC2)
  <!-- ail from: cyber-agentkit#689 Q10 -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 Q10 -->
- **R29** (induced) The check tells apart a changed section whose history has no new entry from a changed section whose new newest entry holds other text than its wording at the baseline. (UC2)
  <!-- ail sdd.from: R25, section-history-command -->
- **R38** (approved) The check compares with the baseline at the merge base of the current commit and the given ref, that is, where the branch left the ref; when they share no merge base, it compares with the ref itself. A section changed on the ref after the branch left it is not the branch's change. (UC2)
  <!-- ail from: cyber-agentkit#689 Q13 -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 Q13 -->
- **R9** (induced) The check changes no file. (UC2)
  <!-- ail sdd.from: glossary; sdd.why: it examines and changes nothing -->

## Open questions

None.
