---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - instruction-model-schema.test.ts
imports:
  imports: ../../.agents/spec/instruction-model/imports/spec.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
metadata:
  ail: "1.0"
---

# The instruction model's JSON Schema

## Intent

The published description of the model. It is one definition with the reader: a model the reader returns validates, and
each object stays open to added properties.

- **E1** (induced) the schema validates the model of every fixture, including those with a duplicate
  id, an unresolved edge, an unknown key, and reserved syntax.
  <!-- ail sdd.from: instruction-model#R10 -->
- **E2** (induced) the schema rejects a value that is not a model, such as one with no sections.
  <!-- ail sdd.from: instruction-model#R10 -->
- **E3** (induced) each object of the schema leaves `additionalProperties` open, and a value that
  a later slice can extend (an edge's status and reason, a problem's code) is a plain string, with its known values in
  the description. The schema has no `$id`: it is published as the package export.
  <!-- ail sdd.from: instruction-model#R10 -->
- **E4** (induced) the schema validates the model the resolver returns, with and without a lookup,
  including edges that are `missing-file` or `not-opted-in`.
  <!-- ail sdd.from: instruction-model#R10 -->
- **E5** (induced) the schema validates the model of each example read from the design document.
  <!-- ail sdd.from: instruction-model#R13 -->
- **E6** (induced) the schema validates the model of a file with `ref:` edges, a reference edge
  with its `reference` name, and the model the resolver returns for them.
  <!-- ail sdd.from: instruction-model#R14 -->
- **E7** (induced) the schema describes a section's `idPath` and an edge's `ambiguous` reason
  and address, and still validates a model with no `idPath`.
  <!-- ail sdd.from: instruction-model#R21 -->
- **E8** (induced) the schema describes a section's `namespace` as an additional property and
  validates a model with namespaces and a model with none.
  <!-- ail sdd.from: instruction-model#R30 -->
- **E9** (induced) the schema describes an entry (`entries`: its kind, id, address, section, line, and range), an
  edge's and a key's `entry`, the `keys` of a model (instruction-model#R60), and the `unplaced-version` and
  `unplaced-annotation` problems; no property of an entry is required beyond its kind, line, and range, and a model with
  no `entries` validates; a model with entries validates. The rename of the published `entries` to `keys` is the one
  change a model valid before does not survive.
  <!-- ail sdd.from: instruction-model#R55 -->
- **E10** (induced) the schema describes a declaration of a short key, the `key`, `standsFor`, and `address` of an edge and a mention, the problems a short key brings, and the reasons a use of one does not resolve, and still validates a model with no declaration.
  <!-- ail sdd.from: imports#{R18, R19, R7} -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a model] --> D{what holds}
  D -->|"E10: it declares short keys, or none"| O10([valid])
```
