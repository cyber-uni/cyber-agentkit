---
implements:
  - ../../.agents/spec/instruction-model/README.md
  - ../../.agents/spec/instruction-format/README.md
tests:
  - annotations.test.ts
imports:
  instruction-model: ../../.agents/spec/instruction-model/README.md
  instruction-format: ../../.agents/spec/instruction-format/README.md
  amend: ../../.agents/spec/instruction-enhance/amend/README.md
  imports: ../../.agents/spec/instruction-model/imports/spec.md
metadata:
  ail: "1.0"
---

# Annotations: the `key: value` keys of an HTML comment

## Intent

Reads one HTML comment as an annotation of the agent instruction language, or says it is not one. It is pure text in,
keys out (instruction-model#K16), and knows no placement: where the comment sits is for the file reader to decide. It
also writes annotations back as the one comment format writes, the single rendering format and every writer of an
annotation share.

- **E1** (induced) a tagged comment of `key: value` keys separated by `;`, each value a list of items separated by `,`, reads to its keys, with each item trimmed. A URL that `imports.<key>` or `implements.<key>` gives in a comment that carries a version is one item, its commas included.
  <!-- ail sdd.from: instruction-model#R2, instruction-model#K3, imports#R31 -->
- **E2** (induced) a comment that is not an annotation (a key that is not a name, a key with no
  value, no key at all) reads to nothing.
  <!-- ail sdd.from: instruction-model#R8 -->
- **E3** (induced) a key that uses reserved syntax, a quoted item, is reported as such; its
  text is not changed. A dotted key and an `x-` key are no longer reserved.
  <!-- ail sdd.from: instruction-model#R9, instruction-model#UC4.2 -->
- **E4** (induced) a comment is an annotation only when its text starts with the lowercase word
  `ail` and a space; one without the tag (`<!-- id: a -->`, `<!-- toc: false -->`, `<!-- AIL id: a -->`, the old
  `<!-- instruction-lang: 1.0 -->`) reads to nothing.
  <!-- ail sdd.from: instruction-model#R41, instruction-model#K3 -->
- **E5** (induced) the first part of a tagged comment may be a bare version (`<!-- ail 1.0;
  depends: a.md -->`), read beside the keys; a bare version in any other part reads to nothing. Where a version counts
  is for the file reader to decide.
  <!-- ail sdd.from: instruction-model#R51, instruction-model#K15 -->
- **E6** (induced) a key with a `.` is a prefixed key, another tool's, read like any other key;
  a bare key belongs to the language.
  <!-- ail sdd.from: instruction-model#R50, instruction-model#K14 -->
- **E7** (induced) annotations are written as one `ail` comment: the
  version first when one has it, then `id`, then `depends`, then every other key in the order written, each value's
  items joined by `, ` and the keys by `; `.
  <!-- ail sdd.from: instruction-format#R1, instruction-format#R10, instruction-format#R20, amend#R89, amend#R90 -->
