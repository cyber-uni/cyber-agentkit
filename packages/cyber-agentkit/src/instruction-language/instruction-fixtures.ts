// Fixtures for the instruction language: files that combine features, and the negative cases. The design document's
// own examples are read from the document by `design-examples.fixture.ts`, not copied here.

/** A skill with frontmatter opt-in and file-level `metadata.ail.depends`, with sections and their edges. */
export const skillWithFrontmatter = `---
name: example-skill
description: ...
metadata:
  ail: "1.0"
  ail.depends: references/shared.md
---
# Example

## Implementation notes
<!-- ail depends: references/api.md, #setup, src/client.ts -->

## Setup
`

/** A reference file under a skill, opted in with the comment form, with file-level edges in the opt-in comment. */
export const referenceFile = `<!-- ail 1.0; depends: ../SKILL.md#intent -->
# API reference

## Endpoints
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
<!-- ail sdd.note: kept -->
`

export const unknownKey = `<!-- ail 1.0 -->
# Title

## Notes
<!-- ail owner: team-a, team-b -->
`

export const reservedSyntax = `<!-- ail 1.0 -->
# Title

## Notes
<!-- ail depends: "my file.md"; x-tool: on; vendor.key: 1 -->
`

export const duplicateId = `<!-- ail 1.0 -->
# Title

## **S1** One

Text.

## **S1** Two
`

export const unresolvedEdge = `<!-- ail 1.0 -->
# Title

## One
<!-- ail depends: #missing -->
`

export const fencedAnnotation = `<!-- ail 1.0 -->
# Title

\`\`\`markdown
## Not a heading
<!-- ail depends: #not-read -->
\`\`\`
`

/** An always-loaded file with a plugin's sections: two plugins and the owner each keep a `delegation` section. */
export const namespacedAgents = `<!-- ail 1.0 -->
# Agents

## Delegation
<!-- ail plugin: buddy-agent-harness:delegation -->

### Rules

## Delegation
<!-- ail plugin: other-plugin:delegation -->

## Delegation
`

/** A file whose paragraphs and list items declare ids by a bold label and carry edges, and another tool's prefixed keys. */
export const entriesFile = `<!-- ail 1.0 -->
# Title

## Use cases
<!-- ail sdd.state: ready -->

**UC7.1** The first case.
<!-- ail depends: #use-cases/UC7.2, #gone -->

- **UC7.2** the second case
`
