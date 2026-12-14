// Fixtures for the instruction language: each example of the design document's slice 1, and the negative cases.

/** The design's frontmatter opt-in example (Opt-in), with the section examples of Section identifiers and Dependency edges. */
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

/** The design's comment-form opt-in example, for a file without frontmatter. */
export const agentsFile = `<!-- instruction-lang: 1.0 -->
# AGENTS.md
`

/** The design's Section identifiers example. */
export const sectionWithId = `<!-- instruction-lang: 1.0 -->
# Title

## Implementation notes
<!-- id: impl-notes -->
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
