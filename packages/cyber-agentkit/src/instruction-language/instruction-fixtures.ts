// Fixtures for the instruction language: files that combine features, and the negative cases. The design document's
// own examples are read from the document by `design-examples.fixture.ts`, not copied here.

/** A skill with frontmatter opt-in and file-level `metadata.ail.depends`, with sections that carry ids and edges. */
export const skillWithFrontmatter = `---
name: example-skill
description: ...
metadata:
  ail: "1.0"
  ail.depends: references/shared.md
---
# Example

## Implementation notes
<!-- ail id: impl-notes; depends: references/api.md, #setup, src/client.ts -->

## Setup
<!-- ail id: setup -->
`

/** A reference file under a skill, opted in with the comment form, with file-level edges in the opt-in comment. */
export const referenceFile = `<!-- ail 1.0; depends: ../SKILL.md#intent -->
# API reference

## Endpoints
<!-- ail id: endpoints -->
`

export const notOptedIn = `---
name: plain
description: ...
---
# Plain

## Section
<!-- ail id: not-read -->
`

export const nonAnnotationComment = `<!-- ail 1.0 -->
# Title

## Notes
<!-- note to self, not an annotation -->
<!-- ail id: notes -->
`

export const unknownKey = `<!-- ail 1.0 -->
# Title

## Notes
<!-- ail id: notes; owner: team-a, team-b -->
`

export const reservedSyntax = `<!-- ail 1.0 -->
# Title

## Notes
<!-- ail id: notes; depends: "my file.md"; x-tool: on; vendor.key: 1 -->
`

export const duplicateId = `<!-- ail 1.0 -->
# Title

## One
<!-- ail id: same -->

## Two
<!-- ail id: same -->
`

export const unresolvedEdge = `<!-- ail 1.0 -->
# Title

## One
<!-- ail id: one; depends: #missing -->
`

export const fencedAnnotation = `<!-- ail 1.0 -->
# Title

\`\`\`markdown
## Not a heading
<!-- ail id: not-read -->
\`\`\`
`

/** An always-loaded file with a plugin's sections: two plugins and the owner each keep a `delegation` section. */
export const namespacedAgents = `<!-- ail 1.0 -->
# Agents

## Delegation
<!-- ail id: buddy-agent-harness:delegation -->

### Rules
<!-- ail id: rules -->

## Delegation
<!-- ail id: other-plugin:delegation -->

## Delegation
<!-- ail id: delegation -->
`

/** A file whose paragraphs and list items carry ids (a list item by its bold label) and edges, and another tool's prefixed keys. */
export const entriesFile = `<!-- ail 1.0 -->
# Title

## Use cases
<!-- ail id: use-cases; sdd.state: ready -->

The first case.
<!-- ail id: UC7.1; depends: #use-cases/UC7.2, #gone -->

- **UC7.2** the second case
`
