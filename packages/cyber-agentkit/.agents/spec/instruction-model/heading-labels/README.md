---
spec-type: behavioral
status: ready
---

# instruction-heading-labels — a heading in an opted-in instruction file declares its entry id through a bold leading label

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md), overridden here by the SDD decision of 2026-12-20 on issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753), which is slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). The list-item slice is [labels](../labels/README.md) and uses the same label form (K1, K2).

## What

- G1 (directed, #753 2026-12-20 "same rule applies to headings at any level") A heading of any level in an opted-in file declares its entry id only through a bold leading label, so `### **UC18** (induced) — title` declares `UC18`.
- G2 (directed, #753 2026-12-20 "bare `### UC18` declares nothing") A bare label in a heading does not declare an id, so a heading that names a use case no longer declares its id a second time.

Today a heading's id is read from its text in a form the reader does not share with the list-item form, so the two recognizers differ. SDD reads the leading label itself and waits for AIL to read it, so the two recognizers can become one.

## Non-goals

- N1 (directed, #753 slice boundary) List items (the [labels](../labels/README.md) slice, already specified), table rows, paragraphs, and fenced code. Table rows wait on [cyber-sdd#307](https://github.com/cyberuni/cyber-sdd/issues/307).
- N2 (directed, the brief for this slice) Issue [#755](https://github.com/cyber-uni/cyber-agentkit/issues/755) is not specified here.
- N3 (directed, the brief for this slice) No implementation: `parseInstructionFile` is not changed by this spec.
- N4 (induced, the instruction-model opt-in rule) Changing how a file opts in. The opt-in is the one instruction-model states.

## Key terms

- K1 (approved, the SDD decision of 2026-12-20 on #753) **bold leading label**: the text that opens a heading's text, wrapped in `**`, whose inside is a label (K2) and is followed by the end of the heading, a space, `.`, `:`, `)`, `|`, or an em dash.
- K2 (proposed on #753, same as [labels](../labels/README.md) K2) **label**: one to three capital ASCII letters, a number, and optional dotted numbers, such as `R5`, `UC3.2`, `E07`, `UC18`. No letter prefix is fixed by the language.
- K3 (induced, the heading syntax in Markdown) **heading**: an ATX heading, one to six `#` characters followed by a space and its text. Setext headings are read the same way as ATX headings, with the text on the line above the underline.

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that reads an opted-in instruction file (the model reader) | Get each heading's entry id from its bold leading label |
| A2 | A2 instruction file author (never invokes) | Write a heading whose id is its bold leading label, without a bare label that declares nothing |

## Use cases

### UC1 — A heading declares its id by its bold label (A2)

- **Trigger:** an author writes a heading in an opted-in file, such as `### **UC18** (induced) — title`.
- **Entry points:** an author writes the file; the reader reads it (UC2).
- **Inputs:** the file.
- **Success:** the heading's id is the label.
- **Extensions:**
  - UC1.1 (directed, #753 "bare `### UC18` declares nothing") A bare label heading, `### UC18 — title`, does not declare an id.
  - UC1.2 (directed, #753 "Bare and backticked labels do not declare") A backticked label heading, `` ### `UC18` — title ``, does not declare an id.
  - UC1.3 (induced, UC1.1 and K1) A bold label followed by a comma or semicolon, such as `### **UC18**, cited here`, does not declare an id.

### UC2 — The reader gives a heading its id from its label (A1)

- **Trigger:** a tool asks for the model of an opted-in file.
- **Entry points:** library call, primary (the model of [instruction-model](../README.md)).
- **Inputs:** the file.
- **Success:** each heading with a declaring label is an entry with that id, its address, and its edges, as the model already holds entries.
- **Extensions:**
  - UC2.1 (induced, UC2) A heading with no declaring label has no id from its text.

### UC3 — A file that does not opt in stays as it is (A1)

- **Trigger:** a tool reads a file that does not opt in.
- **Entry points:** library call.
- **Inputs:** the file.
- **Success:** no model is returned, and a bold label in a heading is plain text, as instruction-model UC1.1 says.

## Criteria

**Declaration** (UC1, UC2)

- R1 (directed, #753 2026-12-20 "same rule applies to headings at any level") In an opted-in file, a heading of any level (one to six `#`) declares its entry id only through its bold leading label (K1), and `### **UC18** (induced) — title` declares `UC18`. (UC1, UC2)
- R2 (directed, #753 2026-12-20 "bare `### UC18` declares nothing") A bare label at the start of a heading's text, such as `### UC18`, does not declare an id. (UC1.1)
- R3 (directed, #753 2026-12-20 "Bare and backticked labels do not declare") A backticked label at the start of a heading's text does not declare an id. (UC1.2)
- R4 (induced, labels R4) A bold label followed by a comma or semicolon does not declare an id. (UC1.3)
- R5 (induced, labels R5) Only a label of the form K2 declares an id: a bold text of any other form, such as `### **Note**`, declares nothing. (UC1, UC2)
- R6 (induced, instruction-model R44, R56, R49, R48) An entry from a bold heading label takes the address, the duplicate rule, `depends` and the edges of the existing entry model unchanged. A label declared twice in a file is reported as a duplicate, as instruction-model R56 says. (UC2)
- R7 (induced, #753 slice boundary, N1) List items keep the rule of the [labels](../labels/README.md) slice, and table rows, paragraphs, and fenced code keep their current rules in this slice. (UC2)

**Opt-in** (UC3)

- R8 (directed, instruction-model R33) The opt-in is unchanged: `metadata.ail` in front matter, or `<!-- ail 1.0 -->` before the first heading of a file without front matter. A file that does not opt in gets no model, so its bold labels are plain text. (UC3)

## Open questions

None.

## References

- Issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753): the label form, the 2026-12-20 SDD decision (headings at any level), and the slice boundary. Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [labels](../labels/README.md): the list-item slice (#758), whose label form (K1, K2) this spec reuses.
- [instruction-model](../README.md): the model, entries (K12), addresses (K13), and the opt-in (K2, R33) that this overrides in part.
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): the design's grammar.
