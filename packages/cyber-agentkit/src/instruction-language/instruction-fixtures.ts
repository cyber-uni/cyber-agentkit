// Fixtures for the instruction language: files that combine features, and the negative cases. The design document's
// own examples are read from the document by `design-examples.fixture.ts`, not copied here.

/** A skill with frontmatter opt-in and file-level `metadata.depends`, with sections that carry ids and edges. */
export const skillWithFrontmatter = `---
name: example-skill
description: ...
metadata:
  instruction-lang: "1.0"
  depends: references/shared.md
---
# Example

## Implementation notes
<!-- id: impl-notes; depends: references/api.md, #setup, src/client.ts -->

## Setup
<!-- id: setup -->
`

/** A reference file under a skill, opted in with the comment form, with file-level edges in the opt-in comment. */
export const referenceFile = `<!-- instruction-lang: 1.0; depends: ../SKILL.md#intent -->
# API reference

## Endpoints
<!-- id: endpoints -->
`

export const notOptedIn = `---
name: plain
description: ...
---
# Plain

## Section
<!-- id: not-read -->
`

export const nonAnnotationComment = `<!-- instruction-lang: 1.0 -->
# Title

## Notes
<!-- note to self, not an annotation -->
<!-- id: notes -->
`

export const unknownKey = `<!-- instruction-lang: 1.0 -->
# Title

## Notes
<!-- id: notes; owner: team-a, team-b -->
`

export const reservedSyntax = `<!-- instruction-lang: 1.0 -->
# Title

## Notes
<!-- id: notes; depends: "my file.md"; x-tool: on; vendor.key: 1 -->
`

export const duplicateId = `<!-- instruction-lang: 1.0 -->
# Title

## One
<!-- id: same -->

## Two
<!-- id: same -->
`

export const unresolvedEdge = `<!-- instruction-lang: 1.0 -->
# Title

## One
<!-- id: one; depends: #missing -->
`

export const fencedAnnotation = `<!-- instruction-lang: 1.0 -->
# Title

\`\`\`markdown
## Not a heading
<!-- id: not-read -->
\`\`\`
`

/** An always-loaded file with a plugin's sections: two plugins and the owner each keep a `delegation` section. */
export const namespacedAgents = `<!-- instruction-lang: 1.0 -->
# Agents

## Delegation
<!-- id: buddy-agent-harness:delegation -->

### Rules
<!-- id: rules -->

## Delegation
<!-- id: other-plugin:delegation -->

## Delegation
<!-- id: delegation -->
`
