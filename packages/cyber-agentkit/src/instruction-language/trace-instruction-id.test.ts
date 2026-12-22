import { expect, it } from 'vitest'
import { traceInstructionId } from './trace-instruction-id.js'

const skill = 'skills/example/SKILL.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail id: notes -->

R4 is named in prose.

\`\`\`
# R4 in a fence
\`\`\`

- **E1** (induced) one.
  <!-- ail depends: #notes -->

## Other
<!-- ail depends: #notes -->
`

it('R3: a file that does not opt in yields no trace', () => {
	expect(traceInstructionId('# Title\n', skill, 'notes')).toEqual({ status: 'not-opted-in' })
})

it('R1, R2: a declared id yields its range and the depends edges that name it', () => {
	const trace = traceInstructionId(optedIn, skill, 'notes')
	expect(trace?.status).toBe('found')
	if (trace?.status !== 'found') return
	expect(trace.kind).toBe('section')
	expect(trace.id).toBe('notes')
	expect(trace.idPath).toBe('notes')
	expect(optedIn.slice(trace.range.start, trace.range.end)).toContain('## Notes')
	expect(trace.dependents.map((one) => one.target)).toEqual(['#notes', '#notes'])
	const entry = traceInstructionId(optedIn, skill, 'notes/E1')
	expect(entry?.status).toBe('found')
	if (entry?.status !== 'found') return
	expect(entry.kind).toBe('entry')
	expect(entry.id).toBe('E1')
	expect(entry.dependents).toEqual([])
})

it('R4: an address that names no declaration is not found', () => {
	expect(traceInstructionId(optedIn, skill, 'missing')).toEqual({ status: 'not-found' })
})

it('R5: an address that names more than one declaration is ambiguous', () => {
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
	expect(traceInstructionId(text, skill, 'shared')).toEqual({
		status: 'ambiguous',
		paths: ['a/shared', 'b/shared'],
	})
})

it('R6: look-alike text in prose or a fence is not a dependent', () => {
	const trace = traceInstructionId(optedIn, skill, 'notes')
	expect(trace?.status).toBe('found')
	if (trace?.status !== 'found') return
	expect(trace.dependents.every((one) => one.target === '#notes')).toBe(true)
	expect(traceInstructionId(optedIn, skill, 'R4')).toEqual({ status: 'not-found' })
})
