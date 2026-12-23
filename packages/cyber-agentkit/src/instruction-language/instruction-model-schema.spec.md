---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - instruction-model-schema.test.ts
---

# The instruction model's JSON Schema

## Intent

The published description of the model. It is one definition with the reader: a model the reader returns validates, and
each object stays open to added properties.

- E1 (induced, .agents/spec/instruction-model/README.md R10): the schema validates the model of every fixture, including those with a duplicate
  id, an unresolved edge, an unknown key, and reserved syntax.
- E2 (induced, .agents/spec/instruction-model/README.md R10): the schema rejects a value that is not a model, such as one with no sections.
- E3 (induced, .agents/spec/instruction-model/README.md R10): each object of the schema leaves `additionalProperties` open, and a value that
  a later slice can extend (an edge's status and reason, a problem's code) is a plain string, with its known values in
  the description. The schema has no `$id`: it is published as the package export.
- E4 (induced, .agents/spec/instruction-model/README.md R10): the schema validates the model the resolver returns, with and without a lookup,
  including edges that are `missing-file` or `not-opted-in`.
- E5 (induced, .agents/spec/instruction-model/README.md R13): the schema validates the model of each example read from the design document.
- E6 (induced, .agents/spec/instruction-model/README.md R14): the schema validates the model of a file with `ref:` edges, a reference edge
  with its `reference` name, and the model the resolver returns for them.
- E7 (induced, .agents/spec/instruction-model/README.md R21): the schema describes a section's `idPath` and an edge's `ambiguous` reason
  and address, and still validates a model with no `idPath`.
- E8 (induced, .agents/spec/instruction-model/README.md R30): the schema describes a section's `namespace` as an additional property and
  validates a model with namespaces and a model with none.
- E9 (induced, .agents/spec/instruction-model/README.md R55): the schema describes an entry (`entries`: its kind, id, address, section, line, and range), an
  edge's and a key's `entry`, the `keys` of a model (instruction-model#R60), and the `unplaced-version` and
  `unplaced-annotation` problems; no property of an entry is required beyond its kind, line, and range, and a model with
  no `entries` validates; a model with entries validates. The rename of the published `entries` to `keys` is the one
  change a model valid before does not survive.
