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

- E1 (induced, .agents/spec/instruction-model/README.md R4, .agents/spec/instruction-model/README.md R22): an edge to a section of the file itself resolves when its address (an id, an
  id path, or a trailing part of one; section-address E1) names exactly one section, and otherwise is unresolved as `missing-section`, with an `unresolved-edge` problem.
- E2 (induced, .agents/spec/instruction-model/README.md R6): an edge `path#id` into another file resolves against the ids of that file's
  model, found by the lookup.
- E3 (induced, .agents/spec/instruction-model/README.md R4, .agents/spec/instruction-model/README.md R63): an edge to a file the lookup does not know is `missing-file`; to a section of a
  file that did not opt in, `not-opted-in`; to a file alone, resolved when the file is there.
- E4 (induced, .agents/spec/instruction-model/README.md R6): without a lookup, an edge to another file stays `unchecked`.
- E5 (induced, .agents/spec/instruction-model/README.md R4): resolving again replaces the earlier `unresolved-edge` problems and keeps the
  other problems.
- E6 (induced, .agents/spec/instruction-model/README.md R4): an edge whose target is a URL stays `unchecked`, with or without a lookup and
  with no problem; a resolved edge carries no `reason`, not even an empty one.
- E7 (induced, .agents/spec/instruction-model/README.md R14): a `ref:` edge is never looked up by path. Without a lookup by name it stays
  `unchecked`; with one it resolves against the reference's model, and is `missing-reference` when the lookup does not
  know the name, `not-opted-in` for a section of one that did not opt in, and `missing-section` for an id it does not declare.
- E8 (induced, .agents/spec/instruction-model/README.md R22, .agents/spec/instruction-model/README.md R23, .agents/spec/instruction-model/README.md UC3.4): an address that matches more than one section is unresolved as
  `ambiguous` with an `unresolved-edge` problem whose message lists the full id path of each match; an address that
  matches none is `missing-section`.
- E9 (induced, .agents/spec/instruction-model/README.md R23, .agents/spec/instruction-model/README.md R6, .agents/spec/instruction-model/README.md R14): the same answer holds for `path#address` and `ref:<name>#address`,
  against the other file's or the reference's model.
- E10 (induced, .agents/spec/instruction-model/README.md R21, .agents/spec/instruction-model/README.md R23): an id-less section is skipped in the path an address matches, and
  resolving again keeps the `ambiguous` reason and its message.
- E11 (induced, .agents/spec/instruction-model/README.md R30): every edge of a file whose ids were unique resolves as it did before ids were
  scoped.
- E12 (induced, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md R26, .agents/spec/instruction-model/README.md R30): an edge whose address leaves out a namespace is resolved when exactly
  one section matches and is unresolved as ambiguous, with each full id path, namespace included, when more than one
  does; the edge keeps the address as written in its `id`. An edge whose address equals one section's full id path
  resolves to that section when the other matches differ from it only by namespace, so an edge to `delegation` resolves
  to the owner's own `delegation`, and the same holds for an edge from another opted-in file (`AGENTS.md#delegation`)
  with a namespaced sibling present. The ambiguity message tells the author to add the namespace when the matches
  differ by namespace.
- E13 (induced, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md R29, .agents/spec/instruction-model/README.md R14): an address with a namespace is a valid address in any file: after `#`
  in a skill or core file, or after `ref:<name>#`, it is not an `invalid-target`, and it is `missing-section` when the
  file or reference it names has no such section, since only an always-loaded file declares a namespaced id. An edge
  `AGENTS.md#plugin:id` from such a file resolves against the namespaced ids of that `AGENTS.md`.
- E14 (induced, .agents/spec/instruction-model/README.md R48, .agents/spec/instruction-model/README.md UC9.3): an edge, from a section or from an entry, names a section or an entry of its
  target by the same address (`#a/UC7.1`, a trailing part of it, or `path#address`): none is `missing-section`, more than
  one is `ambiguous`, and an entry's edge keeps its `entry`. A resolved edge to an entry is `resolved`.
