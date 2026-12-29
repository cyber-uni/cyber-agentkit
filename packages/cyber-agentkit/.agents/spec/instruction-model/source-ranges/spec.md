---
metadata:
  ail: "0.1"
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.instruction-model: ../README.md
  ail.imports.mentions: ../mentions/README.md
---

# source-ranges — the model says where its parts are written

A tool goes from what the model holds to the text of the file that wrote it, without searching the file again.

The terms of the parent project spec, [instruction-model — an opted-in agent instruction file is read into a model of its sections, ids, and dependency edges](../README.md), hold here.

## What

A tool that reads an opted-in file often has to point back into it: at one item of a key, or at the target of an edge. The model of the parent gives the line, so the tool searches that line again with a reader of its own. Here the model says where each of those parts is written, says whether a thing is an edge or a mention, and holds a tool's keys from the front matter. Changing the file from a source range is not part of this spec ([#905](https://github.com/cyber-uni/cyber-agentkit/issues/905)).

## Key terms

- **K1** (assumed) **source range**: where a part is written in a file: its first and last character offsets and lines, counted as R7 of this spec says. A reader finds the part by cutting the text of the file at the offsets.
  <!-- ail sdd.from: cyber-agentkit#903 -->

## Non-goals

- **N1** (assumed) Changing the file from a source range. Tools that change files are [#905](https://github.com/cyber-uni/cyber-agentkit/issues/905).
  <!-- ail sdd.from: cyber-agentkit#903 -->

## Use cases

### **UC1** — Find where the parts of a model are written (A1)

<!-- ail sdd.from: cyber-agentkit#903 -->

(assumed)

- Trigger (assumed) a tool that points into an opted-in file, such as one that reports on an edge or an item of a key, asks for the model of the file.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Entry points (assumed) library call, primary.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Inputs (assumed) the instruction file, and for a reference its composed front matter when the caller passes it.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Success (assumed) the tool goes from a key, its items, the target of an edge, or a mention to its text in the file without searching the file again, tells an edge from a mention, and reads or validates a model with the published schema as before.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Extensions (assumed) none, R6 says what the tool gets for a part that the text of the file does not write.
  <!-- ail sdd.from: cyber-agentkit#903 -->

## Criteria

- **R1** (assumed) For each key the model holds, it says where the key is written, where its value as a whole is, and where each of its items is, and the text at each source range is exactly that part as written: a free-text value that holds commas is whole in the source range of the value, and the source range of a value written over several lines covers all of them. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R2** (assumed) Where the model holds what the key `from`, `seal`, or `plugin` gives a section, what `from` gives an entry, or what `seal` gives a statement, it says where that key is written, where its value as a whole is, and where each item of the value is, and the text at each source range is exactly that part as written; when several comments give the same key, the source ranges are in the comment whose value the model holds. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903, cyber-agentkit#931; sdd.serves: UC1 -->
- **R3** (assumed) Each `depends` edge says where its target is written; for a member of a group, such as `a.md#{R1, R2}`, the source range is that of its own address, or of the range that takes it in. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R4** (assumed) Each edge and each mention says which it is in a field `kind`, with the value `edge` or `mention`. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R5** (assumed) The keys the model holds for the whole file include each `<tool>.<key>` key of the `metadata` map in the front matter, its value split into items by the rule the design's [Grammar](../../../../../../docs/agent-instruction-language.md#grammar) gives the value of an annotation key. A `metadata` key under the own name of the language (`ail`, or one that starts `ail.`), a `metadata` key with no dot, and a front matter key outside `metadata` are not among them. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R6** (assumed) A source range is absent only where the text of the file does not write the part, such as front matter given from outside the text, as the composed front matter of a reference is, or a front matter value whose YAML writing differs from what it reads to; the model holds the part all the same. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R7** (assumed) Every source range in the model counts over the text of the file with `\n` line breaks and no byte order mark: character offsets from 0 with the end exclusive, and lines numbered from 1. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R8** (assumed) Every field the model had before source ranges keeps its meaning, the published JSON Schema describes the source ranges and the field `kind`, and a model without them still validates. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->

## Open questions

- Q1: What does the model hold for a tool's `metadata` key in the front matter whose value is not a string, such as a number, a list, or a map? Options: (a) a list is one item for each string it holds, and any other value that is not a string is left out; (b) every value is kept as its text. Recommendation: (a), as the language already reads a list under `ail.depends`.
- Q2: R2 covers `seal` and `plugin` besides `from`, and R6 says when a source range is absent. The issue's words name neither. Options: keep both as written, or cut them. Recommendation: keep both.
- Q3: R4 names the field `kind` and its values, and R7 fixes how source ranges count. Is that an exception to V7, as parent G3 is for `keys` and `entries`? Options: (a) yes, a consumer of the published model breaks on either; (b) keep only the outcome here and leave the names and counting to the schema. Recommendation: (a).

## References

- Issue [#903](https://github.com/cyber-uni/cyber-agentkit/issues/903), part 2 "Say where things are in the model". The Council has approved none of the statements here.
- Parent: [instruction-model](../README.md). A mention is [mentions](../mentions/README.md) K1; an edge is parent K5; a key is parent K16.
- Research: skipped, the change adds to the model that the parent already reads, with the What and the actors of the parent unchanged.
