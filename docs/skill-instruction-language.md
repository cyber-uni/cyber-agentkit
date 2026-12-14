# Skill Instruction Language (opt-in dialect)

## Goal

Reduce the number of skill-test evaluations that become stale because of unrelated edits, while giving `skill check` stronger structural validation and `skill test` precise dependency information.

The language is an **optional overlay** on the existing Agent Skills Markdown format. Skills that do not opt in continue to work exactly as they do today.

## Design principles

- Stay fully compatible with the open Agent Skills specification (YAML frontmatter + Markdown body).
- Progressive disclosure and agent consumption remain unchanged.
- Declarative where machines need precision (sections, dependencies, criteria).
- Optional formality: skills can opt in for precise invalidation and checks; others keep current heuristics and receive warnings.
- Inspired by recent work (SPL, ACDL, Formal-LLM, FASTRIC) but adapted to the skill context and modern agent training.

## Opt-in

A skill opts in by declaring a version in frontmatter:

```yaml
---
name: example-skill
description: ...
skill-lang: "1.0"
---
```

## Recognized constructs

### Frontmatter

- `skill-lang`: version string (currently `"1.0"`).
- Optional top-level `depends` list (files or section references).
- Optional section inventory.

### Body sections

Stable `##` headings. Recognized kinds include:

- Intent / Purpose
- Commands / router
- Done when (with structured criteria)
- Optional `## Reads` or `## Depends on`

### Criteria

Structured criterion lists that `skill test` already grades:

```markdown
## Done when

- **C1.** The response restates the scope and asks for confirmation.
- **C2.** `topic.md` contains a `Status: assumed` marker when running headless.
```

### Per-section annotations

Optional short structured annotations (HTML comment or small YAML fence) that list what a section reads:

```markdown
## Implementation notes
<!-- reads: references/api.md, src/client.ts -->
```

## Intermediate model

A parser extracts an intermediate model (AST or JSON) containing:

- Declared sections and their stable IDs / headings
- Explicit dependency edges (file-level, section-level, criterion-level)
- Criterion list with IDs
- Opt-in version

The model is validated against a JSON Schema (and optionally a lightweight grammar for the structural parts).

## Integration

### `skill check`

When a skill opts in:

- Structural failures (missing required sections, invalid dependency declarations, duplicate criterion IDs, etc.) become new check IDs.
- Semantic warnings for common coupling issues (links that point outside the declared reads, term definitions that are not localized, etc.).

Skills that do not opt in continue to receive the existing checks plus optional warnings that encourage opting in.

### `skill test`

When a skill opts in, the declared dependency graph is used for input hashing:

- Only the sections and files that a given eval case actually depends on are included in the hash.
- Unrelated section edits no longer stale large numbers of cases.
- Reporting distinguishes "fresh by section" from whole-file freshness.

Fallback behavior remains for skills that do not opt in (current heading-name matching + whole-body inclusion for root scope).

## Compatibility and migration

- Non-opt-in skills are unaffected.
- Opt-in is per-skill and versioned.
- The intermediate model can be rendered or dumped so humans and agents can see exactly what a scope or case depends on.
- A future `EXPLAIN` for a skill can show the precise reads of any eval case.

## Next steps

1. Implement the parser and intermediate model.
2. Add JSON Schema validation.
3. Wire the model into `skill check` (new check IDs) and `skill test` (precise hashing).
4. Add a small set of example skills that demonstrate the dialect.
5. Measure the reduction in unnecessary staleness on the existing SDD v2 eval suite.

## References

- Structured Prompt Language (SPL) — arXiv:2602.21257
- Agentic Context Description Language (ACDL) — arXiv:2605.01920
- Formal-LLM — arXiv:2402.00798
- FASTRIC — arXiv:2512.18940
- Agent Skills specification
