import { expect, it } from 'vitest'
import { mergeInstructionSection, mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = 'skills/example/SKILL.md'
const notes = 'skills/example/references/notes.md'

const optedIn = `<!-- ail 0.1 -->
# Example

## Setup

Install the package.

## Configure

Write the config.

### Extra

configure stays in prose.

\`\`\`
#configure in a fence
\`\`\`

## Notes
<!-- ail depends: #configure -->
`

const other = `<!-- ail 0.1 -->
# Notes

## Verdict
<!-- ail depends: ../SKILL.md#configure, ../SKILL.md#configure/extra -->

configure is named in prose.

\`\`\`
# ../SKILL.md#configure in a fence
\`\`\`
`

it('R9: with no other file named, the rewrite is the same-file merge', () => {
	const same = mergeInstructionSection(optedIn, skill, 'setup', 'configure')
	const across = mergeInstructionSectionAcross(optedIn, skill, 'setup', 'configure')
	expect(across?.status).toBe('rewritten')
	if (across?.status !== 'rewritten' || same?.status !== 'rewritten') return
	expect(across.text).toBe(same.text)
	expect(across.others).toEqual([])
	expect(mergeInstructionSectionAcross(optedIn, skill, 'setup', 'configure', [])).toEqual(across)
})

it('R1, R2, R3, R4: merging remaps the depends edges in named files', () => {
	const merged = mergeInstructionSectionAcross(optedIn, skill, 'setup', 'configure', [{ text: other, path: notes }])
	expect(merged?.status).toBe('rewritten')
	if (merged?.status !== 'rewritten') return
	const model = parseInstructionFile(merged.text, skill)
	expect(model?.sections.find((section) => section.id === 'setup')?.idPath).toBe('example/setup')
	// the merged section keeps its heading, under the one that stays
	expect(model?.sections.find((section) => section.heading === 'Configure')?.idPath).toBe('example/setup/configure')
	expect(model?.sections.find((section) => section.id === 'extra')?.idPath).toBe('example/setup/configure/extra')
	expect(merged.text).toContain('### Configure')
	expect(merged.text).toContain('<!-- ail depends: #setup -->')
	expect(merged.text).toContain('configure stays in prose.')
	expect(merged.others).toHaveLength(1)
	expect(merged.others[0]?.path).toBe(notes)
	expect(merged.others[0]?.text).toContain('depends: ../SKILL.md#setup, ../SKILL.md#setup/configure/extra')
	expect(merged.others[0]?.text).toContain('configure is named in prose.')
	expect(merged.others[0]?.text).toContain('# ../SKILL.md#configure in a fence')
	expect(merged.others[0]?.text).toBe(
		other.replace(
			'../SKILL.md#configure, ../SKILL.md#configure/extra',
			'../SKILL.md#setup, ../SKILL.md#setup/configure/extra',
		),
	)
})

it('R5: a file that does not opt in is not rewritten', () => {
	expect(
		mergeInstructionSectionAcross('# Title\n', skill, 'setup', 'configure', [{ text: other, path: notes }]),
	).toEqual({ status: 'not-opted-in' })
})

it('R6, R7, R8, R12: a refused merge rewrites no named file', () => {
	const others = [{ text: other, path: notes }]
	expect(mergeInstructionSectionAcross(optedIn, skill, 'setup', 'missing', others)).toEqual({ status: 'not-found' })
	expect(mergeInstructionSectionAcross(optedIn, skill, 'setup', 'setup', others)).toEqual({ status: 'invalid-merge' })
	const nested = `<!-- ail 0.1 -->
# Example

## Setup

### Inner

## Configure
`
	expect(mergeInstructionSectionAcross(nested, skill, 'setup', 'inner', others)).toEqual({ status: 'invalid-merge' })
})

it('R10: a named other file that does not opt in is left as written', () => {
	const plain = '# Notes\n\nSee ../SKILL.md#configure.\n'
	const merged = mergeInstructionSectionAcross(optedIn, skill, 'setup', 'configure', [{ text: plain, path: notes }])
	expect(merged?.status).toBe('rewritten')
	if (merged?.status !== 'rewritten') return
	expect(merged.text).toContain('### Configure')
	expect(merged.others).toEqual([])
})

it('R11: a whole-file depends edge is left as written', () => {
	const whole = `<!-- ail 0.1; depends: ../SKILL.md -->
# Notes
`
	const merged = mergeInstructionSectionAcross(optedIn, skill, 'setup', 'configure', [{ text: whole, path: notes }])
	expect(merged?.status).toBe('rewritten')
	if (merged?.status !== 'rewritten') return
	expect(merged.others).toEqual([])
})

it('R13: look-alike text in a named other file stays as written', () => {
	const lookalike = `<!-- ail 0.1 -->
# Notes

configure is named in prose.

\`\`\`
# ../SKILL.md#configure
\`\`\`
`
	const merged = mergeInstructionSectionAcross(optedIn, skill, 'setup', 'configure', [{ text: lookalike, path: notes }])
	expect(merged?.status).toBe('rewritten')
	if (merged?.status !== 'rewritten') return
	expect(merged.others).toEqual([])
	expect(lookalike).toContain('configure is named in prose.')
})
