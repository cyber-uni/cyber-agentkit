---
spec-type: behavioral
status: ready
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-labels — a list item in an opted-in instruction file declares its entry id through a bold leading label

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md), overridden here by the SDD decision of 2026-12-20 on issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753), which is slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654) (parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654)).

## What

- **G1** (directed) A list item of an opted-in file declares its entry id only through a bold leading label, so `- **E65** (induced) text` declares `E65`. The list item's annotation no longer carries the id.
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->

Today a list item gets its id from its annotation, `<!-- ail id: E65 -->`, so the label in the text is not read. SDD reads the leading label itself and waits for AIL to read it, so the two recognizers can become one.

## Key terms

- **K1** (approved) **bold leading label**: the text that opens a list item, wrapped in `**`, whose inside is a label (K2) and is followed by the end of the line, a space, `.`, `:`, `)`, `|`, or an em dash.
  <!-- ail from: cyber-agentkit#753 -->
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **K2** (assumed) **label**: one to three capital ASCII letters, a number, and optional dotted numbers, such as `R5`, `UC3.2`, `E07`, `Q454`. No letter prefix is fixed by the language.
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->

## Non-goals

- **N1** (directed) Headings, table rows, paragraphs, and fenced code. Headings take the same form in the next slice; table rows never declare an id ([D15](../../../../../../docs/agent-instruction-language.md#d15-every-id-is-visible)).
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **N2** (directed) Issue [#755](https://github.com/cyber-uni/cyber-agentkit/issues/755) is not specified here.
  <!-- ail -->
- **N3** (assumed) Changing how a file opts in. The opt-in is the one instruction-model states.
  <!-- ail -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that reads an opted-in instruction file (the model reader) | Get each list item's entry id from its bold leading label |
| A2 | A2 instruction file author (never invokes) | Write a list item whose id is its bold leading label, without a separate `id` in the annotation |

## Use cases

### **UC1** (directed) — A list item declares its id by its bold label (A2)
<!-- ail -->

- **Trigger:** an author writes a list item in an opted-in file, such as `- **E65** (induced) text`.
- **Entry points:** an author writes the file; the reader reads it (UC2).
- **Inputs:** the file.
- **Success:** the item's id is the label, and its annotation holds no `id`.
- **Extensions:**
  - **UC1.1** (directed) A bare label, `- E65 text`, does not declare an id.
    <!-- ail sdd.decided-by: cyber-agentkit#753 -->
  - **UC1.2** (directed) A backticked label, `` - `E65` text ``, does not declare an id.
    <!-- ail sdd.decided-by: cyber-agentkit#753 -->
  - **UC1.3** (assumed) A bold label followed by a comma or semicolon, such as `- **E25**, cited here`, does not declare an id, so a citation is not an entry.
    <!-- ail sdd.decided-by: cyber-agentkit#753 -->

### **UC2** (assumed) — The reader gives a list item its id from its label (A1)
<!-- ail -->

- **Trigger:** a tool asks for the model of an opted-in file.
- **Entry points:** library call, primary (the model of [instruction-model](../README.md)).
- **Inputs:** the file.
- **Success:** each list item with a declaring label is an entry with that id, its address, and its edges, as the model already holds entries.
- **Extensions:**
  - **UC2.1** (assumed) A list item with no declaring label has no id, and its annotation keeps its other keys.
    <!-- ail -->

### **UC3** (assumed) — A file that does not opt in stays as it is (A1)
<!-- ail -->

- **Trigger:** a tool reads a file that does not opt in.
- **Entry points:** library call.
- **Inputs:** the file.
- **Success:** no model is returned, and a bold label is plain text, as instruction-model UC1.1 says.
- **Extensions:** none, R8 holds for every file that does not opt in.

## Criteria

**Declaration** (UC1, UC2)

- **R1** (directed) In an opted-in file, a list item declares its entry id only through its bold leading label (K1), and `- **E65** (induced) text` declares `E65`. (UC1, UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **R2** (directed) A list item's annotation does not declare its id: an `id` key there does not give the entry an id, and the id comes from the label alone. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **R3** (directed) A bare label and a backticked label at the start of a list item do not declare an id. (UC1.1, UC1.2)
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **R4** (assumed) A bold label followed by a comma or semicolon does not declare an id. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **R5** (assumed) Only a label of the form K2 declares an id: a bold text of any other form, such as `**Note**`, declares nothing. (UC1, UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#753 -->
- **R6** (induced) An entry from a bold label takes the address, the duplicate rule, `depends` and the edges of the existing entry model unchanged. Two labels that would get the same address are reported as a duplicate, as instruction-model R56 says; the same label under different section ids is not one. (UC2)
  <!-- ail sdd.from: instruction-model#R44, instruction-model#R56, instruction-model#R49, instruction-model#R48; sdd.decided-by: Council 2026-12-22 {Q17, O19} -->
- **R7** (accepted) Headings, table rows, and fenced code keep their current rules in this slice, and a paragraph takes its id as [instruction-model](../README.md) R44 says. (UC2)
  <!-- ail from: Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: N1; sdd.decided-by: cyber-agentkit#753, Council 2026-12-26 -->

**Opt-in** (UC3)

- **R8** (directed) The opt-in is unchanged: `metadata.ail` in front matter, or `<!-- ail 0.1 -->` before the first heading of a file without front matter. A file that does not opt in gets no model, so its bold labels are plain text. (UC3)
  <!-- ail sdd.from: instruction-model#R33; sdd.decided-by: Council 2026-12-28 -->

## Open questions

None.

## References

- Issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753): the label form, the 2026-12-20 SDD decision, and the slice boundary. Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [instruction-model](../README.md): the model, entries (K12), addresses (K13), and the opt-in (K2, R33) that this overrides in part.
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): the design's grammar.
