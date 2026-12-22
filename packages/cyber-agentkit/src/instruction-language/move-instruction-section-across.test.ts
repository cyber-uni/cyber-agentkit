import { expect, it } from 'vitest'
import { moveInstructionSection, moveInstructionSectionAcross } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = 'skills/example/SKILL.md'
const notes = 'skills/example/references/notes.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## API
<!-- ail id: api -->

## References
<!-- ail id: references -->

references stays in prose.

\`\`\`
#references in a fence
\`\`\`

- **E1** (induced) one.

## Setup
<!-- ail id: setup; depends: #references -->
`

const other = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail id: verdict; depends: ../SKILL.md#references -->

references is named in prose.

\`\`\`
# ../SKILL.md#references in a fence
\`\`\`
`

it('R9: with no other file named, the rewrite is the same-file move', () => {
	const same = moveInstructionSection(optedIn, skill, 'references', 'api')
	const across = moveInstructionSectionAcross(optedIn, skill, 'references', 'api')
	expect(across?.status).toBe('rewritten')
	if (across?.status !== 'rewritten' || same?.status !== 'rewritten') return
	expect(across.text).toBe(same.text)
	expect(across.others).toEqual([])
	expect(moveInstructionSectionAcross(optedIn, skill, 'references', 'api', [])).toEqual(across)
})

it('R1, R2, R3, R4: moving updates the section and the depends edges in named files', () => {
	const moved = moveInstructionSectionAcross(optedIn, skill, 'references', 'api', [{ text: other, path: notes }])
	expect(moved?.status).toBe('rewritten')
	if (moved?.status !== 'rewritten') return
	const model = parseInstructionFile(moved.text, skill)
	expect(model?.sections.find((section) => section.id === 'references')?.idPath).toBe('api/references')
	expect(moved.text).toContain('### References')
	expect(moved.text).toContain('references stays in prose.')
	expect(moved.text).toContain('<!-- ail id: setup; depends: #api/references -->')
	expect(moved.others).toHaveLength(1)
	expect(moved.others[0]?.path).toBe(notes)
	expect(moved.others[0]?.text).toContain('depends: ../SKILL.md#api/references')
	expect(moved.others[0]?.text).toContain('references is named in prose.')
	expect(moved.others[0]?.text).toContain('# ../SKILL.md#references in a fence')
	expect(moved.others[0]?.text).not.toContain('depends: ../SKILL.md#references')
})

it('R3: an edge that named a subsection or an entry of the moved text follows the new id path', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## API
<!-- ail id: api -->

## References
<!-- ail id: references -->

### Extra
<!-- ail id: extra -->

- **E1** (induced) one.
`
	const otherNested = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail depends: ../SKILL.md#references/extra, ../SKILL.md#references/extra/E1 -->
`
	const moved = moveInstructionSectionAcross(nested, skill, 'references', 'api', [{ text: otherNested, path: notes }])
	expect(moved?.status).toBe('rewritten')
	if (moved?.status !== 'rewritten') return
	expect(moved.others[0]?.text).toContain(
		'depends: ../SKILL.md#api/references/extra, ../SKILL.md#api/references/extra/E1',
	)
})

it('R5, R6, R7, R8, R12: the same-file refusals still hold and rewrite no named file', () => {
	expect(moveInstructionSectionAcross('# Title\n', skill, 'references', 'api', [{ text: other, path: notes }])).toEqual(
		{ status: 'not-opted-in' },
	)
	expect(moveInstructionSectionAcross(optedIn, skill, 'missing', 'api', [{ text: other, path: notes }])).toEqual({
		status: 'not-found',
	})
	const nested = `<!-- ail 1.0 -->
# Example

## API
<!-- ail id: api -->

### References
<!-- ail id: references -->
`
	expect(moveInstructionSectionAcross(nested, skill, 'api', 'references', [{ text: other, path: notes }])).toEqual({
		status: 'invalid-destination',
	})
	const clash = `<!-- ail 1.0 -->
# Example

## Extra
<!-- ail id: extra -->

## API
<!-- ail id: api -->

### Extra
<!-- ail id: extra -->
`
	expect(moveInstructionSectionAcross(clash, skill, 'api/extra', undefined, [{ text: other, path: notes }])).toEqual({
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
	expect(moveInstructionSectionAcross(text, skill, 'shared', 'a', [{ text: other, path: notes }])).toEqual({
		status: 'ambiguous',
		paths: ['a/shared', 'b/shared'],
	})
})

it('R10: a named other file that does not opt in is left as written', () => {
	const plain = '# Notes\n\nSee ../SKILL.md#references.\n'
	const moved = moveInstructionSectionAcross(optedIn, skill, 'references', 'api', [{ text: plain, path: notes }])
	expect(moved?.status).toBe('rewritten')
	if (moved?.status !== 'rewritten') return
	expect(moved.text).toContain('### References')
	expect(moved.others).toEqual([])
})

it('R11: a whole-file depends edge is left as written', () => {
	const whole = `<!-- ail 1.0; depends: ../SKILL.md -->
# Notes
`
	const moved = moveInstructionSectionAcross(optedIn, skill, 'references', 'api', [{ text: whole, path: notes }])
	expect(moved?.status).toBe('rewritten')
	if (moved?.status !== 'rewritten') return
	expect(moved.others).toEqual([])
})

it('R13: look-alike text in a named other file stays as written', () => {
	const lookalike = `<!-- ail 1.0 -->
# Notes

references is named in prose.

\`\`\`
# ../SKILL.md#references
\`\`\`
`
	const moved = moveInstructionSectionAcross(optedIn, skill, 'references', 'api', [{ text: lookalike, path: notes }])
	expect(moved?.status).toBe('rewritten')
	if (moved?.status !== 'rewritten') return
	expect(moved.others).toEqual([])
	expect(lookalike).toContain('references is named in prose.')
})
