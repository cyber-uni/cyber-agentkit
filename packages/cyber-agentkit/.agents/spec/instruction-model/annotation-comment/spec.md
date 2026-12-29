---
metadata:
  ail: "0.1"
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# annotation-comment

A tool reads and safely writes an annotation comment with the library's own exports.
<!-- ail sdd.from: cyber-agentkit#903 -->

The terms of the parent project spec, [instruction-model — an opted-in agent instruction file is read into a model of its sections, ids, and dependency edges](../README.md), hold here.

## What

A tool that works with annotation comments needs to read one, write one, know which states are settled or need a source, and count positions as the model does. Without exports for these, it keeps copies of its own. Here the library exports them.

## Key terms

- **K1** (assumed) **annotation comment**: the HTML comment that parent K3 calls an annotation. It is tagged when its text starts with the language's tag.
  <!-- ail sdd.from: cyber-agentkit#903 -->

## Actors

- **A1** (assumed) **tool**: a program that reads or writes annotation comments, or points into a file the model was read from.
  <!-- ail sdd.from: cyber-agentkit#903 -->

## Use cases

### **UC1** — Read and write an annotation comment (A1)

<!-- ail sdd.from: cyber-agentkit#903 -->

(assumed)

- Trigger (assumed) a tool holds one annotation comment, or has one to write.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Entry points (assumed) library call, primary.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Inputs (assumed) the comment as a string, or a version and keys with their values, or the text of a file. No file is read from disk.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Success (assumed) using the library's exports alone, the tool reads the comment with positions, writes a comment that reads back the same, names the settled and sourced states, and gets the text the model counts from.
  <!-- ail sdd.from: cyber-agentkit#903 -->
- Extensions (assumed) none, the criteria say what the tool gets for a string that is not one tagged comment and for input that cannot be written.
  <!-- ail sdd.from: cyber-agentkit#903 -->

## Criteria

- **R1** (assumed) The library exports a function `readAnnotationComment(comment)` that reads one annotation comment given as a string and needs no file. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R2** (assumed) `readAnnotationComment` answers the version when one is written, each key with its values, the positions of the key with its value, of the value, and of each item, and each part it could not read with its position. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R3** (assumed) `readAnnotationComment` still answers for a tagged comment that holds nothing, or only parts it could not read. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R4** (assumed) `readAnnotationComment` answers nothing for a string that is not one tagged comment. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R5** (assumed) Positions `readAnnotationComment` answers are counted from the start of the string given, as UTF-16 offsets with lines numbered from 1 and split at `\n`, in the same shape as the model's source ranges of a key. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R6** (assumed) The library exports a function `writeAnnotationComment({version?, keys})` that writes the keys and their values in the order given. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R7** (assumed) `writeAnnotationComment` answers the comment only when reading it back gives the same version, keys, and values. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R8** (assumed) When `writeAnnotationComment` writes no comment it says why: an invalid version, an invalid key, an invalid value, or input that carries unread parts. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R9** (assumed) `writeAnnotationComment` refuses a value that holds `-->`, `--!>`, or a line break. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R10** (assumed) The library exports `settledStates` and `sourcedStates`. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->
- **R11** (assumed) The library exports a function `normalizeInstructionText(text)` that answers the text every position in the model counts from: no byte order mark, and every line break as `\n`. (UC1)
  <!-- ail sdd.from: cyber-agentkit#903; sdd.serves: UC1 -->

## Open questions

None yet.

## References

- Issue [#903](https://github.com/cyber-uni/cyber-agentkit/issues/903), part 1 "Export the grammar pieces a tool needs". The Council has approved none of the statements here.
- Parent: [instruction-model](../README.md). The source ranges of the model are [source-ranges](../source-ranges/spec.md).
- Research: skipped, the change exports what the parent already reads, with the What and the actors of the parent unchanged.
