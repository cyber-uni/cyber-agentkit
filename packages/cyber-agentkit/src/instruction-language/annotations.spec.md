---
implements:
  - ../../.agents/spec/instruction-model/README.md
  - ../../.agents/spec/instruction-format/README.md
tests:
  - annotations.test.ts
metadata:
  ail: "1.0"
---

# Annotations: the `key: value` keys of an HTML comment

## Intent

Reads one HTML comment as an annotation of the agent instruction language, or says it is not one. It is pure text in,
keys out (instruction-model#K16), and knows no placement: where the comment sits is for the file reader to decide. It
also writes annotations back as the one comment format writes, the single rendering format and every writer of an
annotation share.

- **E1** (induced) a tagged comment of `key: value` keys separated by `;`, each value a list of
  items separated by `,`, reads to its keys, with each item trimmed.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R2, .agents/spec/instruction-model/README.md K3 -->
- **E2** (induced) a comment that is not an annotation (a key that is not a name, a key with no
  value, no key at all) reads to nothing.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R8 -->
- **E3** (induced) a key that uses reserved syntax, a quoted item, is reported as such; its
  text is not changed. A dotted key and an `x-` key are no longer reserved.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R9, .agents/spec/instruction-model/README.md UC4.2 -->
- **E4** (induced) a comment is an annotation only when its text starts with the lowercase word
  `ail` and a space; one without the tag (`<!-- id: a -->`, `<!-- toc: false -->`, `<!-- AIL id: a -->`, the old
  `<!-- instruction-lang: 1.0 -->`) reads to nothing.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R41, .agents/spec/instruction-model/README.md K3 -->
- **E5** (induced) the first part of a tagged comment may be a bare version (`<!-- ail 1.0;
  depends: a.md -->`), read beside the keys; a bare version in any other part reads to nothing. Where a version counts
  is for the file reader to decide.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R51, .agents/spec/instruction-model/README.md K15 -->
- **E6** (induced) a key with a `.` is a prefixed key, another tool's, read like any other key;
  a bare key belongs to the language.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R50, .agents/spec/instruction-model/README.md K14 -->
- **E7** (induced) annotations are written as one `ail` comment: the
  version first when one has it, then `id`, then `depends`, then every other key in the order written, each value's
  items joined by `, ` and the keys by `; `.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R1, .agents/spec/instruction-format/README.md R10, .agents/spec/instruction-format/README.md R20, .agents/spec/instruction-enhance/amend/README.md R89, .agents/spec/instruction-enhance/amend/README.md R90 -->
