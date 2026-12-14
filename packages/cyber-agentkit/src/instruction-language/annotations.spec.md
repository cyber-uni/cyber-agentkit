---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - annotations.test.ts
---

# Annotations: the `key: value` entries of an HTML comment

## Intent

Reads one HTML comment as an annotation of the agent instruction language, or says it is not one. It is pure text in,
entries out, and knows no placement: where the comment sits is for the file reader to decide.

- E1 (induced, instruction-model#R2): a comment of `key: value` entries separated by `;`, each value a list of items
  separated by `,`, reads to its entries, with each item trimmed.
- E2 (induced, instruction-model#R8): a comment that is not an annotation (a key that is not a name, an entry with no
  value, no entry at all) reads to nothing.
- E3 (induced, instruction-model#R9): an entry that uses reserved syntax, a quoted item, a dotted key, or an `x-` key,
  is reported as such; its text is not changed.
