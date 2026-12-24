import { expect, it } from 'vitest'
import { deleteInstructionId, deleteInstructionIdAcross } from './delete-instruction-id.js'

const skill = 'skills/example/AGENTS.md'
const notes = 'skills/example/references/notes.md'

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
`

const other = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail depends: ../AGENTS.md#notes -->

notes is named in prose.

\`\`\`
# ../AGENTS.md#notes in a fence
\`\`\`
`

it('R7: with no other file named, the rewrite is the same-file delete', () => {
	const same = deleteInstructionId(optedIn, skill, 'E1')
	const across = deleteInstructionIdAcross(optedIn, skill, 'E1')
	expect(across?.status).toBe('rewritten')
	if (across?.status !== 'rewritten' || same?.status !== 'rewritten') return
	expect(across.text).toBe(same.text)
	expect(deleteInstructionIdAcross(optedIn, skill, 'E1', [])).toEqual(across)
})

it('R1, R2: deleting removes the declaration and leaves named other files unchanged', () => {
	const lookalike = `<!-- ail 1.0 -->
# Notes

notes is named in prose.

\`\`\`
# ../AGENTS.md#notes
\`\`\`
`
	const deleted = deleteInstructionIdAcross(optedIn, skill, 'E1', [{ text: lookalike, path: notes }])
	expect(deleted?.status).toBe('rewritten')
	if (deleted?.status !== 'rewritten') return
	expect(deleted.text).toContain('-  (induced) one.')
	expect(deleted.text).not.toContain('- **E1** (induced) one.')
	expect(deleted.text).toContain('notes stays in prose.')
	expect(lookalike).toContain('notes is named in prose.')
})

it('R3, R4, R10: the same-file refusals still hold', () => {
	expect(deleteInstructionIdAcross('# Title\n', skill, 'notes', [{ text: other, path: notes }])).toEqual({
		status: 'not-opted-in',
	})
	expect(deleteInstructionIdAcross(optedIn, skill, 'missing', [{ text: other, path: notes }])).toEqual({
		status: 'not-found',
	})
	const text = `<!-- ail 1.0 -->
# Example

## A

### Shared

## B

### Shared
`
	expect(deleteInstructionIdAcross(text, skill, 'shared', [{ text: other, path: notes }])).toEqual({
		status: 'ambiguous',
		paths: ['example/a/shared', 'example/b/shared'],
	})
})

it('R5: a same-file depends edge that still names the declaration rewrites nothing', () => {
	const held = optedIn.replace('## Setup\n', '## Setup\n<!-- ail depends: #notes -->\n')
	expect(deleteInstructionIdAcross(held, skill, 'notes', [{ text: other, path: notes }])).toEqual({
		status: 'has-dependents',
		dependents: [
			{ target: '#notes', line: 16 },
			{ target: '../AGENTS.md#notes', line: 5, file: notes },
		],
	})
})

it('R6: a depends edge of a named other file that still names the declaration rewrites nothing', () => {
	expect(deleteInstructionIdAcross(optedIn, skill, 'notes', [{ text: other, path: notes }])).toEqual({
		status: 'has-dependents',
		dependents: [{ target: '../AGENTS.md#notes', line: 5, file: notes }],
	})
})

it('R8: a named other file that does not opt in adds no dependent', () => {
	const plain = '# Notes\n\nSee ../AGENTS.md#notes.\n'
	const deleted = deleteInstructionIdAcross(optedIn, skill, 'notes', [{ text: plain, path: notes }])
	expect(deleted?.status).toBe('rewritten')
	if (deleted?.status !== 'rewritten') return
	expect(deleted.text).not.toContain('<!-- ail plugin: p:notes -->')
})

it('R9: a whole-file depends edge is not a dependent of a section', () => {
	const whole = `<!-- ail 1.0; depends: ../AGENTS.md -->
# Notes
`
	const deleted = deleteInstructionIdAcross(optedIn, skill, 'notes', [{ text: whole, path: notes }])
	expect(deleted?.status).toBe('rewritten')
})

it('R11: look-alike text in a named other file is not a dependent', () => {
	const lookalike = `<!-- ail 1.0 -->
# Notes

notes is named in prose.

\`\`\`
# ../AGENTS.md#notes
\`\`\`
`
	const deleted = deleteInstructionIdAcross(optedIn, skill, 'notes', [{ text: lookalike, path: notes }])
	expect(deleted?.status).toBe('rewritten')
})
