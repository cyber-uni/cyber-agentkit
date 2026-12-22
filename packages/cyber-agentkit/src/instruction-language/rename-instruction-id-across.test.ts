import { expect, it } from 'vitest'
import { renameInstructionId, renameInstructionIdAcross } from './rename-instruction-id.js'

const skill = 'skills/example/SKILL.md'
const notes = 'skills/example/references/notes.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail id: notes -->

notes stays in prose.

## Other
<!-- ail depends: #notes -->

## Setup
<!-- ail id: setup -->
`

const other = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail id: verdict; depends: ../SKILL.md#notes -->

notes is named in prose.

\`\`\`
# ../SKILL.md#notes in a fence
\`\`\`
`

it('R8: with no other file named, the rewrite is the same-file rename', () => {
	const same = renameInstructionId(optedIn, skill, 'notes', 'impl-notes')
	const across = renameInstructionIdAcross(optedIn, skill, 'notes', 'impl-notes')
	expect(across?.status).toBe('rewritten')
	if (across?.status !== 'rewritten' || same?.status !== 'rewritten') return
	expect(across.text).toBe(same.text)
	expect(across.others).toEqual([])
	expect(renameInstructionIdAcross(optedIn, skill, 'notes', 'impl-notes', [])).toEqual(across)
})

it('R1, R2, R3, R4: renaming updates the declaration and the depends edges in named files', () => {
	const renamed = renameInstructionIdAcross(optedIn, skill, 'notes', 'impl-notes', [{ text: other, path: notes }])
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.text).toContain('<!-- ail id: impl-notes -->')
	expect(renamed.text).toContain('<!-- ail depends: #impl-notes -->')
	expect(renamed.text).toContain('notes stays in prose.')
	expect(renamed.others).toHaveLength(1)
	expect(renamed.others[0]?.path).toBe(notes)
	expect(renamed.others[0]?.text).toContain('depends: ../SKILL.md#impl-notes')
	expect(renamed.others[0]?.text).toContain('notes is named in prose.')
	expect(renamed.others[0]?.text).toContain('# ../SKILL.md#notes in a fence')
	expect(renamed.others[0]?.text).not.toContain('depends: ../SKILL.md#notes')
})

it('R3: an address that used an id path keeps the rest of that path', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail id: setup -->

### Notes
<!-- ail id: notes -->
`
	const otherNested = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail depends: ../SKILL.md#setup/notes -->
`
	const renamed = renameInstructionIdAcross(nested, skill, 'notes', 'impl-notes', [{ text: otherNested, path: notes }])
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.others[0]?.text).toContain('depends: ../SKILL.md#setup/impl-notes')
})

it('R5, R6, R7, R11: the same-file refusals still hold and rewrite no named file', () => {
	expect(renameInstructionIdAcross('# Title\n', skill, 'notes', 'impl-notes', [{ text: other, path: notes }])).toEqual({
		status: 'not-opted-in',
	})
	expect(renameInstructionIdAcross(optedIn, skill, 'missing', 'other', [{ text: other, path: notes }])).toEqual({
		status: 'not-found',
	})
	expect(renameInstructionIdAcross(optedIn, skill, 'notes', 'Not An Id', [{ text: other, path: notes }])).toEqual({
		status: 'invalid-id',
	})
	expect(renameInstructionIdAcross(optedIn, skill, 'notes', 'setup', [{ text: other, path: notes }])).toEqual({
		status: 'duplicate-id',
	})
	const text = `<!-- ail 1.0 -->
# Example

## A
<!-- ail id: a -->

### Shared
<!-- ail id: shared -->

## B
<!-- ail id: b -->

### Shared
<!-- ail id: shared -->
`
	expect(renameInstructionIdAcross(text, skill, 'shared', 'common', [{ text: other, path: notes }])).toEqual({
		status: 'ambiguous',
		paths: ['a/shared', 'b/shared'],
	})
})

it('R9: a named other file that does not opt in is left as written', () => {
	const plain = '# Notes\n\nSee ../SKILL.md#notes.\n'
	const renamed = renameInstructionIdAcross(optedIn, skill, 'notes', 'impl-notes', [{ text: plain, path: notes }])
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.text).toContain('<!-- ail id: impl-notes -->')
	expect(renamed.others).toEqual([])
})

it('R10: a whole-file depends edge is left as written', () => {
	const whole = `<!-- ail 1.0; depends: ../SKILL.md -->
# Notes
`
	const renamed = renameInstructionIdAcross(optedIn, skill, 'notes', 'impl-notes', [{ text: whole, path: notes }])
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.others).toEqual([])
})

it('R12: look-alike text in a named other file stays as written', () => {
	const lookalike = `<!-- ail 1.0 -->
# Notes

notes is named in prose.

\`\`\`
# ../SKILL.md#notes
\`\`\`
`
	const renamed = renameInstructionIdAcross(optedIn, skill, 'notes', 'impl-notes', [{ text: lookalike, path: notes }])
	expect(renamed?.status).toBe('rewritten')
	if (renamed?.status !== 'rewritten') return
	expect(renamed.others).toEqual([])
	expect(lookalike).toContain('notes is named in prose.')
})
