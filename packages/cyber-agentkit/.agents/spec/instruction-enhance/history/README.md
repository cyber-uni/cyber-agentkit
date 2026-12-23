---
spec-type: behavioral
status: draft
---

# history — a plugin retires a section's wording, and a check requires an entry whenever a section's wording changes

Part of [instruction-enhance](../README.md); its terms (K1 to K5) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### UC1 — Retire a section's wording (A1.1)

- **Trigger:** a plugin author changes a plugin section's wording.
- **Entry points:** library call, primary: `retire` of [prose-update](../../prose-update/history/README.md), unchanged; command, which retires a section's current wording.
- **Inputs:** the section's history, the outgoing wording, a date, and a reason.
- **Success:** the section's history, kept under its history key, holds the outgoing wording at the top and every other entry unchanged.
- **Extensions:**
  - UC1.1 (induced, .agents/spec/prose-update/history/README.md UC3.2) The outgoing wording equals the newest retired one: nothing is added.
  - UC1.2 (approved, the Council 2026-12-14, cyber-agentkit#505 answer 5) The id was renamed: the history of the old key is not read for the new one, and the new one starts empty.
  - UC1.3 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S6) The section had no history: retiring writes one, holding the outgoing wording.

### UC2 — Require a history entry when a section's wording changes (A1.2)

- **Trigger:** a CI job or an author checks a change against a baseline.
- **Entry points:** command, primary, for CI.
- **Inputs:** the plugin's sections and histories now, and the baseline.
- **Success:** each plugin section whose wording changed since the baseline has a new history entry that holds its wording at the baseline, and the check passes; otherwise it fails and names each section that has none.
- **Extensions:**
  - UC2.1 (assumed, nothing behind it) A section with no counterpart in the baseline, a new one: nothing is required.
  - UC2.2 (assumed, nothing behind it) A section removed since the baseline: nothing is required.
  - UC2.3 (induced, .agents/spec/instruction-check/README.md UC1.3) The baseline cannot be read: the check fails and says why, told apart from a missing entry.
  - UC2.4 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S4; UC2.1; revised 2026-12-14, cyber-agentkit#689 reconcile: a baseline with no sections folder declared failed as unreadable, so the first pull request to declare one could not pass) The baseline holds no plugin manifest, or a manifest that declares no sections folder, or declares a folder the baseline does not hold: it holds no sections, so every section counts as new and nothing is required.
  - UC2.5 (induced, .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6; `src/section-history/check-history.spec.md` E17) A section's front matter names a destination that is neither the global agent instructions file nor the repository: the check fails and names the value, told apart from a missing entry.

## Criteria

**History** (UC1)

- R3 (approved, the Council 2026-12-14, cyber-agentkit#505 comment "the wording history can be keyed by id"; answer 5: "One history file per full id path, beside the plugin's section text, like today's layout"; answer 6: "the history key becomes namespace plus id path") Each plugin section has one history, kept beside the plugin's section text and keyed by its history key. (UC1)
- R4 (approved, the Council 2026-12-14, cyber-agentkit#505 answer 5: "Renaming an id is not supported: it starts a new history.") A renamed id starts a new history; the old one is neither read nor moved for it. (UC1.2)
- R5 (induced, the Council's proposal "Retiring reuses `retire` unchanged"; .agents/spec/prose-update/history/README.md R12) Retiring a wording is `retire` of `prose-update`, unchanged, so the entry keeps `prose-update`'s history text shape. (UC1)
- R30 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S6; UC1.3) Retiring the wording of a section that has no history writes a history for it, holding that wording. (UC1.3)
- R24 (approved, the Council 2026-12-14, cyber-agentkit#689 Q2 O4: "`instruction history retire <id> --reason <text>`. Retire reads the section's current text, retires it into its history file, and writes the file. The author then edits the section.") Retiring is also offered on a command that takes a section and a reason, retires the section's current wording into its history, and leaves the section's text for the author to edit. (UC1)
- R40 (approved, the Council 2026-12-15, cyber-agentkit#689 Q11: "keep the defaults for Q10–Q13"; the default it approved: "`retire` refuses a history that holds an entry that does not parse, and writes nothing") Retiring a wording, on the command of R24, refuses a section whose history holds an entry that does not parse, says so, and writes no file. (UC1)

**Check** (UC2)

- R6 (approved, the Council 2026-12-14, cyber-agentkit#505 answer 3: "The check compares with a baseline, such as the base branch in CI, and fails when an id's wording changed with no new history entry.") The check compares the plugin's sections with a baseline and fails when a section's wording changed with no new history entry for it. (UC2)
- R7 (induced, R6; the Council 2026-12-14, cyber-agentkit#689 Q3 O6; revised 2026-12-14, cyber-agentkit#689 Q6, R37) The check passes when every changed section has a history whose newest entry meets R25, whether that entry was added since the baseline or before it, and when no section changed. (UC2)
- R25 (approved, the Council 2026-12-14, cyber-agentkit#689 Q3 O6: "the history's newest entry must equal the section's wording at the baseline, which is exactly what retiring it produces. It catches a retired entry that holds the wrong text.") When a section's wording changed since the baseline, the check passes it only if the history's newest entry equals the section's wording at the baseline; an entry holding other text does not pass it. (UC2)
- R8 (induced, UC2.3; .agents/spec/instruction-check/README.md R5; revised 2026-12-14, cyber-agentkit#689 reconcile) A baseline whose ref cannot be read, or whose manifest cannot be read (such as an unknown ref, or a manifest that does not parse), fails the check with a reason told apart from a missing entry; a baseline that holds no manifest, no sections declaration, or a declared folder it lacks is not unreadable (R28). (UC2.3)
- R26 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S2; revised 2026-12-14, cyber-agentkit#689 Q8 P3: a section's wording is its body only; G10; revised 2026-12-15, cyber-agentkit#689 Oracle H1, H6) A section's wording, for deciding that it changed and for R25's equality, is its body (R31) with the front matter and a leading byte-order mark and leading blank lines stripped, line endings read as LF (CRLF is LF), and trailing whitespace trimmed; a change of line-ending style, trailing whitespace alone, or of the front matter alone is no change. Both sides of R25's equality, the wording at the baseline and the history's newest entry, are taken as wording the same way, so blank lines or trailing whitespace inside an entry's fence do not make it differ. (UC2)
- R27 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S3) A section with no history has an empty history; a history with no section beside it is not a section, so the check requires nothing of it. (UC2)
- R28 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S4; UC2.4; revised 2026-12-14, cyber-agentkit#689 reconcile: a baseline whose manifest declared no sections folder failed as unreadable, so the pull request that first adds the declaration, or repairs a declared folder the baseline lacks, failed CI with no way to pass, against UC2.1) A baseline that holds no plugin manifest, whose manifest declares no sections folder, or that lacks the folder its manifest declares, holds no sections: the check counts every section as new, requires nothing, and passes; this is told apart from R8's unreadable baseline. (UC2.4)
- R41 (approved, the Council 2026-12-15, cyber-agentkit#689 Q12: "keep the defaults for Q10–Q13"; the default it approved: "a file without the marker at the baseline is not a section, so a change that adds markers counts every such section as new and requires nothing") A file that lacks the marker at the baseline is not a section there, so a change that adds markers to such files counts each of them as a new section and the check requires nothing of it; this is told apart from R8's unreadable baseline. (UC2.4)
- R62 (induced, R42, K6; `src/section-history/check-history.spec.md` E17; `src/section-history/section-history-commands.spec.md` E24) The check fails a section of the current tree whose destination is neither the global agent instructions file nor the repository, names the value, and tells it apart from a missing entry; a destination invalid only at the baseline does not fail it. (UC2.5)
- R37 (approved, the Council 2026-12-14, cyber-agentkit#689 Q6: "When a section's wording changed since the baseline, the check passes if the history's newest entry equals the wording at the baseline. This holds even when that entry was added before the baseline.") R25 decides the check: a changed section passes when its history's newest entry equals its wording at the baseline, even when that entry predates the baseline, and R6's "no new history entry" does not fail it. (UC2)
- R35 (approved, the Council 2026-12-15, cyber-agentkit#689 Q10: "keep the defaults for Q10–Q13"; the default it approved: "a lost marker fails the check (CI), not a warning"; was induced, R31; R9; G9) A history file whose section file lacks the marker fails the check, with a reason told apart from a missing entry, so a section that lost its marker is not silently dropped (R27); failing it changes no file. (UC2)
- R29 (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S5; R25) The check tells apart a changed section whose history has no new entry from a changed section whose new newest entry holds other text than its wording at the baseline. (UC2)
- R38 (approved, the Council 2026-12-15, cyber-agentkit#689 Q13: "keep the defaults for Q10–Q13"; the default it approved: "the check compares at the merge base of the current commit and the ref, not at the ref's tip"; was induced, R6; K4; cyber-agentkit#689 Oracle H2) The check compares with the baseline at the merge base of the current commit and the given ref, that is, where the branch left the ref; when they share no merge base, it compares with the ref itself. A section changed on the ref after the branch left it is not the branch's change. (UC2)
- R9 (induced, .agents/spec/glossary.md, "check": it examines and changes nothing) The check changes no file. (UC2)

## Open questions

None.
