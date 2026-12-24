---
spec-type: behavioral
metadata:
  ail: "1.0"
  ail.imports.history: ../../../../src/prose-update/history.ts
---

# history — the wordings a tool has retired are read from and added to a history text

Part of [prose-update](../README.md); its terms (K3 history, K1 to K2 wordings) and actors apply here.

## Use cases

### **UC3** (induced) — Read and extend the history (A1.1)

<!-- ail sdd.from: history -->

- **Trigger:** a skill passes a history text to read, or a wording author retires a wording.
- **Entry points:** Code: `parseHistory`, `retire`. Skill: `/prose-update` parses the history text it is given (R17).
- **Inputs:** the history text; for `retire`, also the outgoing wording, a date, and a reason.
- **Success:** the wordings parsed in order, newest first; or the history text returned with the outgoing wording added at
  the top and every other byte unchanged.
- **Extensions:**
  - **UC3.1** (assumed) A heading or fence does not parse: that entry is reported, the others are returned.
    <!-- ail -->
  - **UC3.2** (assumed) The outgoing wording equals the newest retired one: nothing is added.
    <!-- ail -->

## Criteria

**History** (UC3)

- **R11** (assumed) `parseHistory` takes text and returns each retired wording as text, date, reason, newest first. An entry that does
  not parse is returned in `invalid` with its position; the rest are returned.
  <!-- ail -->
- **R12** (assumed) `retire` takes the history text, the outgoing wording, a date and a reason, and returns the history text with the
  wording, the date text exactly as given, and the reason added at the top and every other byte unchanged. The wording equal to the newest retired one changes nothing.
  <!-- ail -->
- **R13** (assumed) `parseHistory(retire(h, w))` returns `w` first, exactly.
  <!-- ail -->
- **R27** (assumed) The history text starts from the `buddy-agent-harness` shape (a dated `Superseded` heading with a reason, then the
  wording in a Markdown fence); a change to it is a spec change.
  <!-- ail -->

## Open questions

None.
