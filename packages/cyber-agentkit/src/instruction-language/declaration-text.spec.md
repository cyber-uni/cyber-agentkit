---
implements:
  - ../../.agents/spec/skill-design/test/README.md
tests:
  - declaration-text.test.ts
imports:
  test: ../../.agents/spec/skill-design/test/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
  imports: ../../.agents/spec/instruction-model/imports/spec.md
metadata:
  ail: "1.0"
---

# Declaration text: a file's text without the short keys it declares

## Intent

Finds where an opted-in file writes its declarations of short keys, and gives its text or its front matter without
them, so a reader of the text, such as the hashes of `skill test`, does not see an edit to them. It reads no file.

- **E1** (induced) each `ail.imports.<key>` and `ail.implements.<key>` pair of the front matter of a file that opts in there, and each `imports.<key>` and `implements.<key>` part of the opt-in comment of one that opts in there, is cut, whatever follows the first dot. What is left reads, with any run of whitespace as one space, as the file does without them, and the text after the line a cut ends on keeps its place. In a map written in braces one comma goes with each pair, and in a comment one `;` with each part, a `;` that ends the comment after the last declaration included.
  <!-- ail sdd.from: test#R253, instruction-model#K18 -->
- **E2** (induced) a text that declares nothing is answered as it is given, byte for byte: one that does not opt in, one with such a key on a section or in another comment, and one whose reference says what it implements in the reference system's own line.
  <!-- ail sdd.from: test#R256, imports#R10 -->
- **E3** (induced) front matter read already, such as the composed one of a reference, is answered without the declarations in its `metadata`, and with every other key.
  <!-- ail sdd.from: test#{R236, R254} -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a text to read without its declarations] --> D{what holds}
  D -->|"E1: it opts in and declares"| O1([the text without them])
  D -->|"E2: it declares nothing"| O2([the text as given])
  D -->|"E3: it is front matter read already"| O3([the front matter without them])
```
