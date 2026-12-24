import { expect, it } from 'vitest'
import { renameInstructionId } from './rename-instruction-id.js'

const skill = 'skills/example/SKILL.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes

notes stays in prose.

\`\`\`
notes in a fence
\`\`\`

- **E1** (induced) one.
  <!-- ail depends: #notes -->

## Other
<!-- ail depends: #notes -->

## Setup
`

it('R4: a file that does not opt in is not rewritten', () => {
	expect(renameInstructionId('# Title\n', skill, 'notes', 'impl-notes')).toEqual({ status: 'not-opted-in' })
})

it('R1, R2, R3, R7: renaming a section id updates the declaration and depends edges only', () => {
	const renamed = renameInstructionId(optedIn, skill, 'notes', 'Impl notes')
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.text).toContain('## Impl notes')
	expect(renamed.text).toContain('<!-- ail depends: #impl-notes -->')
	expect(renamed.text).toContain('notes stays in prose.')
	expect(renamed.text).toContain('notes in a fence')
	expect(renamed.text).not.toContain('## Notes')
	expect(renamed.text.split('#impl-notes').length - 1).toBe(2)
})

it('R1: renaming a bold leading Identifier updates that label', () => {
	const renamed = renameInstructionId(optedIn, skill, 'E1', 'E2')
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.text).toContain('- **E2** (induced) one.')
	expect(renamed.text).not.toContain('- **E1** (induced) one.')
})

it('R5: an address that names nothing is not rewritten', () => {
	expect(renameInstructionId(optedIn, skill, 'missing', 'other')).toEqual({ status: 'not-found' })
})

it('R6: an invalid or duplicate new id is not rewritten', () => {
	expect(renameInstructionId(optedIn, skill, 'notes', '123')).toEqual({ status: 'invalid-id' })
	expect(renameInstructionId(optedIn, skill, 'notes', 'setup')).toEqual({ status: 'duplicate-id' })
})
