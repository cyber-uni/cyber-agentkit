import { expect, it } from 'vitest'
import { traceInstructionId, traceInstructionIdAcross } from './trace-instruction-id.js'

const skill = 'skills/example/SKILL.md'
const notes = 'skills/example/references/notes.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail id: notes -->

## Other
<!-- ail depends: #notes -->
`

const other = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail id: verdict; depends: ../SKILL.md#notes -->

R4 is named in prose.

\`\`\`
# ../SKILL.md#notes in a fence
\`\`\`
`

it('R7: with no other file named, the trace lists only the same-file dependents', () => {
	const same = traceInstructionId(optedIn, skill, 'notes')
	const across = traceInstructionIdAcross(optedIn, skill, 'notes')
	expect(across).toEqual(same)
	expect(traceInstructionIdAcross(optedIn, skill, 'notes', [])).toEqual(same)
})

it('R1, R2, R6: a named other file adds the depends edges that name the declaration', () => {
	const trace = traceInstructionIdAcross(optedIn, skill, 'notes', [{ text: other, path: notes }])
	expect(trace?.status).toBe('found')
	if (trace?.status !== 'found') return
	expect(trace.kind).toBe('section')
	expect(trace.id).toBe('notes')
	expect(trace.idPath).toBe('notes')
	expect(optedIn.slice(trace.range.start, trace.range.end)).toContain('## Notes')
	expect(trace.dependents).toEqual([
		{ target: '#notes', line: 8, section: 2 },
		{ target: '../SKILL.md#notes', line: 5, file: notes, section: 1 },
	])
})

it('R3, R4, R5: the same-file refusals still hold when other files are named', () => {
	expect(traceInstructionIdAcross('# Title\n', skill, 'notes', [{ text: other, path: notes }])).toEqual({
		status: 'not-opted-in',
	})
	expect(traceInstructionIdAcross(optedIn, skill, 'missing', [{ text: other, path: notes }])).toEqual({
		status: 'not-found',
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
	expect(traceInstructionIdAcross(text, skill, 'shared', [{ text: other, path: notes }])).toEqual({
		status: 'ambiguous',
		paths: ['a/shared', 'b/shared'],
	})
})

it('R8: a named other file that does not opt in adds no dependent', () => {
	const plain = '# Notes\n\nSee SKILL.md#notes.\n'
	const trace = traceInstructionIdAcross(optedIn, skill, 'notes', [{ text: plain, path: notes }])
	expect(trace?.status).toBe('found')
	if (trace?.status !== 'found') return
	expect(trace.dependents).toEqual([{ target: '#notes', line: 8, section: 2 }])
})

it('R9: a whole-file depends edge is not a dependent of a section id', () => {
	const whole = `<!-- ail 1.0; depends: ../SKILL.md -->
# Notes
`
	const trace = traceInstructionIdAcross(optedIn, skill, 'notes', [{ text: whole, path: notes }])
	expect(trace?.status).toBe('found')
	if (trace?.status !== 'found') return
	expect(trace.dependents).toEqual([{ target: '#notes', line: 8, section: 2 }])
})

it('R10: look-alike text in a named other file is not a dependent', () => {
	const lookalike = `<!-- ail 1.0 -->
# Notes

notes is named in prose.

\`\`\`
# ../SKILL.md#notes
\`\`\`
`
	const trace = traceInstructionIdAcross(optedIn, skill, 'notes', [{ text: lookalike, path: notes }])
	expect(trace?.status).toBe('found')
	if (trace?.status !== 'found') return
	expect(trace.dependents).toEqual([{ target: '#notes', line: 8, section: 2 }])
})
