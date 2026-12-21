---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-identifier — an Identifier is the label form AIL reads as a declared id

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). The list-item and heading slices ([labels](../labels/README.md), [heading-labels](../heading-labels/README.md)) use this form; they do not redefine it.

## What

- **G1** (directed) An Identifier is first-class AIL syntax: one to three capital ASCII letters, a number, and optional dotted numbers, the same form SDD reads as a statement id, so AIL and SDD share one recognizer.
  <!-- ail sdd.from: #753 "Label form"; sdd.decided-by: SDD LABEL in sdd2 0.6.0 -->

Today the design Grammar names `name` for annotation ids and still calls a bold id ordinary SDD text. SDD's `LABEL` is `[A-Z]{1,3}\d+(?:\.\d+)*`. Without one AIL production, each tool keeps its own copy of the form.

## Non-goals

- **N1** (directed) Where an Identifier declares an entry. That is [labels](../labels/README.md) and [heading-labels](../heading-labels/README.md).
  <!-- ail sdd.from: #753 slice boundary -->
- **N2** (directed) Criteria as a language construct. AIL still does not define criteria ([#731](https://github.com/cyber-uni/cyber-agentkit/issues/731)); an Identifier may still be the entry id of a list item SDD treats as a criterion.
  <!-- ail sdd.from: #731 N1 of instruction-model -->
- **N3** (induced) Changing how a file opts in.
  <!-- ail sdd.from: instruction-model R33 -->
- **N4** (induced) Hyphenated annotation ids such as `impl-notes`. Those stay `name` in the Grammar, not Identifiers.
  <!-- ail sdd.from: design Grammar name -->

## Key terms

- **K1** (proposed) **Identifier**: one to three capital ASCII letters, a number, and optional dotted numbers, such as `R5`, `UC3.2`, `E07`, `Q454`, `C1`. No letter prefix is fixed by the language. Same form as [labels](../labels/README.md) K2.
  <!-- ail sdd.from: #753; SDD LABEL -->
- **K2** (induced) **follower**: the end of the line, a space, `.`, `:`, `)`, `|`, or an em dash, after a bold Identifier.
  <!-- ail sdd.from: labels K1 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that reads an opted-in instruction file | Tell an Identifier from other text by one form |
| A2 | A2 instruction file author (never invokes) | Write an id SDD and AIL both recognize |

## Use cases

### **UC1** (directed) — An author writes an Identifier (A2)

- **Trigger:** an author writes a label such as `UC7.1` or `R5`.
- **Entry points:** the author writes the file; a tool reads the Identifier (UC2).
- **Inputs:** the token.
- **Success:** the token is an Identifier when it matches K1, and is not when it does not.
- **Extensions:**
  - **UC1.1** (induced) `impl-notes`, `note1`, `ABCD1`, `7.1`, and `UC.` are not Identifiers.

### **UC2** (induced) — A tool recognizes an Identifier (A1)

- **Trigger:** a tool asks whether a token is an Identifier.
- **Entry points:** library call, primary (the parser of [instruction-model](../README.md)).
- **Inputs:** the token.
- **Success:** the answer is yes only for K1.
- **Extensions:** none, recognition is a boolean on the token.

## Criteria

**Form** (UC1, UC2)

- **R1** (directed) An Identifier is K1: `[A-Z]{1,3}` then a number then optional `.` and numbers. `R5`, `UC3.2`, `E07`, `Q454`, and `C1` are Identifiers. (UC1, UC2)
  <!-- ail sdd.from: #753; SDD LABEL -->
- **R2** (induced) A token that is not K1 is not an Identifier, including `impl-notes`, `note1`, `ABCD1`, `7.1`, and `UC.`. (UC1.1, UC2)
  <!-- ail sdd.from: labels R5 -->
- **R3** (induced) The design Grammar names this production `identifier` and does not call a bold Identifier ordinary text. (UC2)
  <!-- ail sdd.from: docs/agent-instruction-language.md Grammar -->

## Open questions

- **Q1** (proposed) Should a hyphenated annotation id such as `impl-notes` ever be an Identifier? Recommendation: no; keep `name` for annotation ids and Identifier for the SDD label form.
- **Q2** (proposed) Issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753) said a label is unique in its file; [instruction-model](../README.md) R56 scopes entry ids by address prefix. Recommendation: keep R56 until a later slice; this spec does not change uniqueness.

## References

- Issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753): the label form. Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [labels](../labels/README.md) and [heading-labels](../heading-labels/README.md): where an Identifier declares.
- SDD 0.6.0 `LABEL` in `src/spec/reference.ts`.
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
