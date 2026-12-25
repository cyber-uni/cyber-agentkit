---
tests:
  - resolve-edges.test.ts
  - asset-targets.test.ts
metadata:
  ail: "1.0"
  ail.implements.instruction-model: ../../.agents/spec/instruction-model/README.md
---

# Resolve edges: against the file's own ids and, through a lookup, other files

## Intent

Resolves the edges of a model, without reading a file: another file is seen only through a lookup the caller passes.
It answers a new model and leaves the given one as it was.

- **E1** (induced) an edge to a section of the file itself resolves when its address (an id, an
  id path, or a trailing part of one; section-address E1) names exactly one section, and otherwise is unresolved as `missing-section`, with an `unresolved-edge` problem.
  <!-- ail sdd.from: instruction-model#R4, instruction-model#R22 -->
- **E2** (induced) an edge `path#id` into another file resolves against the ids of that file's
  model, found by the lookup.
  <!-- ail sdd.from: instruction-model#R6 -->
- **E3** (induced) an edge to a file the lookup does not know is `missing-file`; to a section of a
  file that did not opt in, `not-opted-in`; to a file alone, resolved when the file is there.
  <!-- ail sdd.from: instruction-model#R4, instruction-model#R63 -->
- **E4** (induced) without a lookup, an edge to another file stays `unchecked`.
  <!-- ail sdd.from: instruction-model#R6 -->
- **E5** (induced) resolving again replaces the earlier `unresolved-edge` problems and keeps the
  other problems.
  <!-- ail sdd.from: instruction-model#R4 -->
- **E6** (induced) an edge whose target is a URL stays `unchecked`, with or without a lookup and
  with no problem; a resolved edge carries no `reason`, not even an empty one.
  <!-- ail sdd.from: instruction-model#R4 -->
- **E7** (induced) a `ref:` edge is never looked up by path. Without a lookup by name it stays `unchecked`; with one it resolves against the reference's model, and is `missing-reference` when the lookup does not know the name, `not-opted-in` for a section of one that did not opt in, and `missing-section` for an id it does not declare. An edge to an asset, written as `asset:<file name>` or through a short key, is `invalid-target` with an address or with a name that is no full file name, and the message says which; otherwise it stays `unchecked` without a lookup of assets, is resolved when that lookup finds the name, and is `missing-reference` when it does not. A mention with an address on an asset, written out or through a key, is `unresolved-mention` with the reason `invalid-target`; an asset in square brackets with no address is plain text.
  <!-- ail sdd.from: instruction-model#R14 -->
- **E8** (induced) an address that matches more than one section is unresolved as
  `ambiguous` with an `unresolved-edge` problem whose message lists the full id path of each match; an address that
  matches none is `missing-section`.
  <!-- ail sdd.from: instruction-model#R22, instruction-model#R23, instruction-model#UC3.4 -->
- **E9** (induced) the same answer holds for `path#address` and `ref:<name>#address`,
  against the other file's or the reference's model.
  <!-- ail sdd.from: instruction-model#R23, instruction-model#R6, instruction-model#R14 -->
- **E10** (induced) an id-less section is skipped in the path an address matches, and
  resolving again keeps the `ambiguous` reason and its message.
  <!-- ail sdd.from: instruction-model#R21, instruction-model#R23 -->
- **E11** (induced) every edge of a file whose ids were unique resolves as it did before ids were
  scoped.
  <!-- ail sdd.from: instruction-model#R30 -->
- **E12** (induced) an edge whose address leaves out a namespace is resolved when exactly
  one section matches and is unresolved as ambiguous, with each full id path, namespace included, when more than one
  does; the edge keeps the address as written in its `id`. An edge whose address equals one section's full id path
  resolves to that section when the other matches differ from it only by namespace, so an edge to `delegation` resolves
  to the owner's own `delegation`, and the same holds for an edge from another opted-in file (`AGENTS.md#delegation`)
  with a namespaced sibling present. The ambiguity message tells the author to add the namespace when the matches
  differ by namespace.
  <!-- ail sdd.from: instruction-model#R28, instruction-model#R26, instruction-model#R30 -->
- **E13** (induced) an address with a namespace is a valid address in any file: after `#`
  in a skill or core file, or after `ref:<name>#`, it is not an `invalid-target`, and it is `missing-section` when the
  file or reference it names has no such section, since only an always-loaded file declares a namespaced id. An edge
  `AGENTS.md#plugin:id` from such a file resolves against the namespaced ids of that `AGENTS.md`.
  <!-- ail sdd.from: instruction-model#R28, instruction-model#R29, instruction-model#R14 -->
- **E14** (induced) an edge, from a section or from an entry, names a section or an entry of its
  target by the same address (`#a/UC7.1`, a trailing part of it, or `path#address`): none is `missing-section`, more than
  one is `ambiguous`, and an entry's edge keeps its `entry`. A resolved edge to an entry is `resolved`.
  <!-- ail sdd.from: instruction-model#R48, instruction-model#UC9.3 -->
- **E15** (induced) a group with a range that ends in a bare number, such as `#{UC1..3}`, is `invalid-target` still,
  and the message says a range needs the full id on both ends and gives the group written in full, `#{UC1..UC3}`. No
  full form is given when the group written that way would still name nothing, such as for `#{UC3..1}`.
  <!-- ail sdd.from: instruction-model#R4 -->
