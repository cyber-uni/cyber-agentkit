---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - resolve-edges.test.ts
---

# Resolve edges: against the file's own ids and, through a lookup, other files

## Intent

Resolves the edges of a model, without reading a file: another file is seen only through a lookup the caller passes.
It answers a new model and leaves the given one as it was.

- E1 (induced, instruction-model#R4, R22): an edge to a section of the file itself resolves when its address (an id, an
  id path, or a trailing part of one; section-address E1) names exactly one section, and otherwise is unresolved as `missing-section`, with an `unresolved-edge` problem.
- E2 (induced, instruction-model#R6): an edge `path#id` into another file resolves against the ids of that file's
  model, found by the lookup.
- E3 (induced, instruction-model#R4): an edge to a file the lookup does not know is `missing-file`; to a section of a
  file that did not opt in, `not-opted-in`; to a file alone, resolved when the file is there.
- E4 (induced, instruction-model#R6): without a lookup, an edge to another file stays `unchecked`.
- E5 (induced, instruction-model#R4): resolving again replaces the earlier `unresolved-edge` problems and keeps the
  other problems.
- E6 (induced, instruction-model#R4): an edge whose target is a URL stays `unchecked`, with or without a lookup and
  with no problem; a resolved edge carries no `reason`, not even an empty one.
- E7 (induced, instruction-model#R14): a `ref:` edge is never looked up by path. Without a lookup by name it stays
  `unchecked`; with one it resolves against the reference's model, and is `missing-reference` when the lookup does not
  know the name, `not-opted-in` for a section of one that did not opt in, and `missing-section` for an id it does not declare.
- E8 (induced, instruction-model#R22, R23, UC3.4): an address that matches more than one section is unresolved as
  `ambiguous` with an `unresolved-edge` problem whose message lists the full id path of each match; an address that
  matches none is `missing-section`.
- E9 (induced, instruction-model#R23, R6, R14): the same answer holds for `path#address` and `ref:<name>#address`,
  against the other file's or the reference's model.
- E10 (induced, instruction-model#R21, R23): an id-less section is skipped in the path an address matches, and
  resolving again keeps the `ambiguous` reason and its message.
- E11 (induced, instruction-model#R25): every edge of a file whose ids were unique resolves as it did before ids were
  scoped.
