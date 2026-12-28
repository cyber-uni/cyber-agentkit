---
metadata:
  ail: "0.1"
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-seal

A tool that writes statements for an owner learns whether one was edited since it was sealed.
<!-- ail sdd.from: https://github.com/cyber-uni/cyber-agentkit/issues/931 -->

The terms of the parent project spec, [instruction-model — an opted-in agent instruction file is read into a model of its sections, ids, and dependency edges](../README.md), hold here.

## What

Today a seal records the text a settled section covers, so a later edit of it is seen. A single statement cannot be sealed, and neither can one that is not settled. A tool that writes statements for an owner therefore cannot tell its own words from words someone edited by hand. Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md), [D14](../../../../../../docs/agent-instruction-language.md#d14-a-statement-says-how-settled-it-is).

With this capability a statement can be sealed in any state, and the check reports one whose state or words changed since. What a seal claims follows the statement's state: only on a settled one does it say the owner confirmed the text.

## Key terms

- **K1** (assumed) **statement**: a list item or paragraph of an opted-in file that declares a bold ID ([D15](../../../../../../docs/agent-instruction-language.md#d15-every-id-is-visible)). The [model](../README.md) holds it as an entry.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **K2** (assumed) **settled state**: the state approved, decided, or accepted.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **K3** (assumed) **seal**: the value of the key `seal`, a fingerprint of the text it covers when written. It is broken when that text no longer gives the same fingerprint.
  <!-- ail sdd.from: cyber-agentkit#931 -->

## Non-goals

- **N1** (assumed) Proving who wrote a seal. A seal tells that text changed; anyone can write a new one.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **N2** (assumed) Sealing where a statement came from or what it links to: `from`, `depends`, and another tool's keys change for reasons that leave the text the same.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **N3** (assumed) Changing what a section's seal covers, or which sections can be sealed.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **N4** (accepted) Renewing a seal when `rename` rewrites a mention inside the words it covers: this capability leaves `rename` as it is, and [cyber-agentkit#933](https://github.com/cyber-uni/cyber-agentkit/issues/933) covers it.
  <!-- ail from: Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: cyber-agentkit#931, cyber-agentkit#933; sdd.decided-by: Council 2026-12-26 -->

## Actors

- **A1** (assumed) A tool that writes statements for an owner, such as SDD: tell its own words from the owner's.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **A2** (assumed) The owner of the statements (never invokes): not be said to have confirmed text they did not.
  <!-- ail sdd.from: cyber-agentkit#931 -->

## Use cases

### **UC1** (assumed) — Seal a statement (A1)

<!-- ail sdd.from: cyber-agentkit#931 -->

- Trigger (assumed) a tool or an author has written a statement and asks to seal it.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Entry points (assumed) library call `sealInstructionStatement`, primary; `instruction seal`.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Inputs (assumed) the file text, its path, the statement's address, and optionally where its state came from.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Success (assumed) the statement carries a seal of the state and words it has now.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Extensions:
  - **UC1.1** (assumed) The file does not opt in, or the address names nothing or more than one thing: nothing is written.
    <!-- ail sdd.from: cyber-agentkit#931 -->
  - **UC1.2** (assumed) The address names a section whose state is not settled, or that has none: it is not sealed.
    <!-- ail sdd.from: cyber-agentkit#931 -->
  - **UC1.3** (assumed) What it names holds `seal` more than once, or holds `from` more than once and the caller gives a `from`: nothing is written.
    <!-- ail sdd.from: cyber-agentkit#931 -->

### **UC2** (assumed) — Learn that a sealed statement changed (A1, A2)

<!-- ail sdd.from: cyber-agentkit#931 -->

- Trigger (assumed) a tool, an author, or a CI job checks a file or reads its model.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Entry points (assumed) library call, primary; `instruction check` ([instruction-check](../../instruction-check/README.md) UC1).
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Inputs (assumed) the file.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Success (assumed) a statement whose state or words changed since it was sealed is told apart from one that did not, and no answer claims a confirmation the owner did not give.
  <!-- ail sdd.from: cyber-agentkit#931 -->
- Extensions (assumed) extensions: none, a file that does not opt in is instruction-model UC1.1.
  <!-- ail sdd.from: cyber-agentkit#931 -->

## Criteria

- **R1** (assumed) A statement can be sealed whatever its state, one with no state included, with the key `seal` that a section uses. (UC1)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R2** (assumed) For a statement that carries a seal, the [model](../README.md) holds the seal and the fingerprint of the text it covers now; for any other entry it holds no fingerprint. Where the seal is written is held as [source-ranges](../source-ranges/spec.md) R2 says. (UC1, UC2)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R3** (assumed) A statement's fingerprint covers its own state word and its words: all of its text that R4 does not leave out, punctuation, Markdown marks, and the lines of a nested part with no bold ID included. So changing, adding, or removing any of these breaks its seal; line breaks are as R10 says. (UC2)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R4** (assumed) A statement's fingerprint does not cover its bold ID, its list marker, comments on lines of their own (one that holds `from` included), blank lines (those inside a fenced code block too, as R11 says), the spacing within or at the ends of a line, where its lines break as R10 says, or a nested entry with its own bold ID, so changing only these keeps its seal; renaming or moving the statement keeps it when its words are not rewritten. A comment written within one of its lines is part of its words and is covered, as in a section's seal. (UC2)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R5** (assumed) Sealing a statement shows the text the seal covers and the seal it would take and writes nothing, until the caller confirms the write; the write adds or renews the seal, sets `from` when the caller gives it, and leaves all other text as written. The library call returns the new text and writes no file. (UC1)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R6** (assumed) Nothing is sealed or written when the file does not opt in, when the address names nothing or more than one thing, when it names a section that is not settled, when `seal` is held more than once, when `from` is held more than once and the caller gives a `from`, or when the given `from` cannot be recorded, such as a blank one, and the answer tells these apart. Sealing with no `from` given does not look at a repeated `from`. (UC1.1, UC1.2, UC1.3)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R7** (assumed) On a statement in a settled state, a seal says the owner confirmed the text, and sealing it asks for that confirmation. On any other state, or none, a seal records only the text as last written: no message or output says the owner confirmed it, or asks for the owner's confirmation. (UC1, UC2)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R8** (assumed) A section is sealed only when its state is settled, and its seal covers its heading's title and its text with no bold ID, without state marks and hidden comments, as [D14](../../../../../../docs/agent-instruction-language.md#d14-a-statement-says-how-settled-it-is) says. (UC1.2)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R9** (accepted) An unsettled statement's seal uses the same key `seal` as a section's, and is read by the statement's state. (UC1, UC2)
  <!-- ail from: Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: cyber-agentkit#931; sdd.decided-by: Council 2026-12-26 -->
- **R10** (accepted) Changing only where a statement's lines break keeps its seal, except inside a fenced code block, where changing them breaks it. (UC2)
  <!-- ail from: Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: cyber-agentkit#931; sdd.decided-by: Council 2026-12-26 -->
- **R11** (decided) A blank line inside a fenced code block in a statement is not covered by its seal: adding or removing one keeps the seal. (UC2)
  <!-- ail from: Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: cyber-agentkit#931; sdd.decided-by: Council 2026-12-26 -->

## Open questions

None open.

## References

- Issue [#931](https://github.com/cyber-uni/cyber-agentkit/issues/931). Epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [instruction-check](../../instruction-check/README.md): what the check reports of a seal.
- Research: skipped, the capability extends the seal that design decision D14 already holds to one more kind of text.
