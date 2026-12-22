---
spec-type: behavioral
status: ready
metadata:
  ail: "1.0"
---

# instruction-labels — a list item in an opted-in instruction file declares its entry id through a bold leading label

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md), overridden here by the SDD decision of 2026-12-20 on issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753), which is slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654) (parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654)).

## What

- **G1** (directed) A list item of an opted-in file declares its entry id only through a bold leading label, so `- **E65** (induced) text` declares `E65`. The list item's annotation no longer carries the id.
  <!-- ail sdd.from: #753 "AIL is waiting to read leading labels"; sdd.decided-by: SDD decision 2026-12-20 on #753 -->

Today a list item gets its id from its annotation, `<!-- ail id: E65 -->`, so the label in the text is not read. SDD reads the leading label itself and waits for AIL to read it, so the two recognizers can become one.

## Non-goals

- **N1** (directed) Headings, table rows, paragraphs, and fenced code. Headings take the same form in the next slice; table rows wait on [cyber-sdd#307](https://github.com/cyberuni/cyber-sdd/issues/307).
  <!-- ail sdd.from: #753 slice boundary -->
- **N2** (directed) Issue [#755](https://github.com/cyber-uni/cyber-agentkit/issues/755) is not specified here.
  <!-- ail sdd.from: the brief for this slice -->
- **N3** (induced) Changing how a file opts in. The opt-in is the one instruction-model states.
  <!-- ail sdd.from: the instruction-model opt-in rule -->

## Key terms

- **K1** (approved) **bold leading label**: the text that opens a list item, wrapped in `**`, whose inside is a label (K2) and is followed by the end of the line, a space, `.`, `:`, `)`, `|`, or an em dash.
  <!-- ail sdd.decided-by: SDD decision 2026-12-20 on #753 -->
- **K2** (proposed) **label**: one to three capital ASCII letters, a number, and optional dotted numbers, such as `R5`, `UC3.2`, `E07`, `Q454`. No letter prefix is fixed by the language.
  <!-- ail sdd.from: #753 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that reads an opted-in instruction file (the model reader) | Get each list item's entry id from its bold leading label |
| A2 | A2 instruction file author (never invokes) | Write a list item whose id is its bold leading label, without a separate `id` in the annotation |

## Use cases

### **UC1** (directed) — A list item declares its id by its bold label (A2)

- **Trigger:** an author writes a list item in an opted-in file, such as `- **E65** (induced) text`.
- **Entry points:** an author writes the file; the reader reads it (UC2).
- **Inputs:** the file.
- **Success:** the item's id is the label, and its annotation holds no `id`.
- **Extensions:**
  - **UC1.1** (directed) A bare label, `- E65 text`, does not declare an id.
    <!-- ail sdd.from: #753 "Bare and backticked labels do not declare" -->
  - **UC1.2** (directed) A backticked label, `` - `E65` text ``, does not declare an id.
    <!-- ail sdd.from: #753 -->
  - **UC1.3** (proposed) A bold label followed by a comma or semicolon, such as `- **E25**, cited here`, does not declare an id, so a citation is not an entry.
    <!-- ail sdd.from: #753 -->

### **UC2** (induced) — The reader gives a list item its id from its label (A1)

- **Trigger:** a tool asks for the model of an opted-in file.
- **Entry points:** library call, primary (the model of [instruction-model](../README.md)).
- **Inputs:** the file.
- **Success:** each list item with a declaring label is an entry with that id, its address, and its edges, as the model already holds entries.
- **Extensions:**
  - **UC2.1** (induced) A list item with no declaring label has no id, and its annotation keeps its other keys.

### **UC3** (induced) — A file that does not opt in stays as it is (A1)

- **Trigger:** a tool reads a file that does not opt in.
- **Entry points:** library call.
- **Inputs:** the file.
- **Success:** no model is returned, and a bold label is plain text, as instruction-model UC1.1 says.

## Criteria

**Declaration** (UC1, UC2)

- **R1** (directed) In an opted-in file, a list item declares its entry id only through its bold leading label (K1), and `- **E65** (induced) text` declares `E65`. (UC1, UC2)
  <!-- ail sdd.decided-by: SDD decision 2026-12-20 on #753 "list item declares ID only through bold leading label" -->
- **R2** (directed) A list item's annotation does not declare its id: an `id` key there does not give the entry an id, and the id comes from the label alone. (UC1)
  <!-- ail sdd.decided-by: SDD decision 2026-12-20 on #753 "item's annotation no longer carries `id`" -->
- **R3** (directed) A bare label and a backticked label at the start of a list item do not declare an id. (UC1.1, UC1.2)
  <!-- ail sdd.decided-by: SDD decision 2026-12-20 on #753 "Bare and backticked labels do not declare" -->
- **R4** (proposed) A bold label followed by a comma or semicolon does not declare an id. (UC1.3)
  <!-- ail sdd.from: #753 -->
- **R5** (proposed) Only a label of the form K2 declares an id: a bold text of any other form, such as `**Note**`, declares nothing. (UC1, UC2)
  <!-- ail sdd.from: #753 -->
- **R6** (induced; duplicate sentence corrected to match R56, the Council 2026-12-22, Q17 O19: "I tend to agree with o19") An entry from a bold label takes the address, the duplicate rule, `depends` and the edges of the existing entry model unchanged. Two labels that would get the same address are reported as a duplicate, as instruction-model R56 says; the same label under different section ids is not one. (UC2)
  <!-- ail sdd.from: instruction-model R44, R56, R49, R48 -->
- **R7** (induced) Headings, table rows, paragraphs, and fenced code keep their current rules in this slice. (UC2)
  <!-- ail sdd.from: #753 slice boundary, N1 -->

**Opt-in** (UC3)

- **R8** (directed) The opt-in is unchanged: `metadata.ail` in front matter, or `<!-- ail 1.0 -->` before the first heading of a file without front matter. A file that does not opt in gets no model, so its bold labels are plain text. (UC3)
  <!-- ail sdd.from: instruction-model R33 -->

## Open questions

None.

## References

- Issue [#753](https://github.com/cyber-uni/cyber-agentkit/issues/753): the label form, the 2026-12-20 SDD decision, and the slice boundary. Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [instruction-model](../README.md): the model, entries (K12), addresses (K13), and the opt-in (K2, R33) that this overrides in part.
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): the design's grammar.
