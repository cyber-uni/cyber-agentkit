---
description: What an implementation of the Verification aspect of /skill must contain - how a skill's eval cases and rubrics are written, run, and saved.
tags: [skill-design, aspect, verification, evals]
interface:
  cardinality: one
  version: 1
  sections:
    - {heading: Draft, required: true, holds: How create writes the eval cases and one rubric per criterion.}
    - {heading: Cases, required: true, holds: Where the eval cases and rubrics live and their format.}
    - {heading: Run, required: true, holds: How test runs the cases - runs per case, threshold:, sandbox:, baseline - and the command that does it.:}
    - {heading: Criteria, required: true, holds: The aspect's own checks on a skill's eval cases, each with an ID and how it is decided.:}
    - {heading: Fix, holds: How to repair each failed check.}
    - {heading: Enhance, holds: What to look for when suggesting better cases or rubrics.}
notice: "One tier of the reference `skill-design.aspects.verification.interface`. Another tier may override it: resolve it with the `reference` skill (`reference load skill-design.aspects.verification.interface`), and read this file only when that cannot run."
---

## Receives

The skill's Intent, its Criteria with their IDs, its Trigger description, and the near misses Trigger listed.

## Produces

Trigger cases (requests that should and should not fire the skill), outcome cases (sample inputs to run the skill on),
and one rubric per Criteria ID. In `test`, it runs them and writes the result in the shape the `test` command of
`/skill` defines, which `fix`, `enhance`, and the next `test` read. A rubric that needs a judge is graded by a
default judge unless the author names another; when the author runs without a judge, that criterion is reported as not
tested.

## Check format

As in `skill-design.aspects.criteria.interface`: `- **<ID>** [script|read|run] <statement>`, optionally with a
severity (`[read, warning]`), with `<ID>` `VER-<n>`.
