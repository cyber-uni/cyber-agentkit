import { expect, it } from 'vitest'
import { deleteInstructionId } from './delete-instruction-id.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = 'skills/example/AGENTS.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail plugin: p:notes -->

notes stays in prose.

\`\`\`
notes in a fence
\`\`\`

- **E1** (induced) one.

## Setup
<!-- ail depends: #notes -->
`

it('R3: a file that does not opt in is not rewritten', () => {
	expect(deleteInstructionId('# Title\n', skill, 'notes')).toEqual({ status: 'not-opted-in' })
})

it('R1, R2, R6: deleting an entry id removes the declaration and leaves look-alikes', () => {
	const deleted = deleteInstructionId(optedIn, skill, 'E1')
	expect(deleted?.status).toBe('rewritten')
	if (deleted?.status !== 'rewritten') return
	expect(deleted.text).toContain('-  (induced) one.')
	expect(deleted.text).not.toContain('- **E1** (induced) one.')
	expect(deleted.text).toContain('notes stays in prose.')
	expect(deleted.text).toContain('notes in a fence')
	expect((parseInstructionFile(deleted.text, skill)?.entries ?? []).some((entry) => entry.id === 'E1')).toBe(false)
})

it("R1: deleting a plugin's claim removes a comment that held only that key", () => {
	const source = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail plugin: p:notes -->

Body.
`
	const deleted = deleteInstructionId(source, skill, 'notes')
	expect(deleted?.status).toBe('rewritten')
	if (deleted?.status !== 'rewritten') return
	expect(deleted.text).not.toContain('<!-- ail plugin: p:notes -->')
	expect(deleted.text).toContain('## Notes')
	expect(deleted.text).toContain('Body.')
	expect(parseInstructionFile(deleted.text, skill)?.sections.some((section) => section.namespace === 'p')).toBe(false)
})

it("R1: deleting a plugin's claim keeps the other keys of that comment", () => {
	const mixed = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail plugin: p:setup; sdd.state: induced -->
`
	const deleted = deleteInstructionId(mixed, skill, 'setup')
	expect(deleted?.status).toBe('rewritten')
	if (deleted?.status !== 'rewritten') return
	expect(deleted.text).toContain('<!-- ail sdd.state: induced -->')
	expect(deleted.text).not.toContain('plugin: p:setup')
})

it('R4: an address that names nothing is not rewritten', () => {
	expect(deleteInstructionId(optedIn, skill, 'missing')).toEqual({ status: 'not-found' })
})

it('R5: a same-file depends edge that still names the declaration leaves the file as it was', () => {
	expect(deleteInstructionId(optedIn, skill, 'notes')).toEqual({
		status: 'has-dependents',
		dependents: [{ target: '#notes', line: 16 }],
	})
})

it('R1: a section named by its heading anchor has no declaration to delete', () => {
	expect(deleteInstructionId(optedIn, skill, 'setup')).toEqual({ status: 'invalid-id' })
})
