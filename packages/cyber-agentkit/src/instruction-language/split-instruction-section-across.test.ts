import { expect, it } from 'vitest'
import { parseInstructionFile } from './parse-instruction-file.js'
import { splitInstructionSection, splitInstructionSectionAcross } from './split-instruction-section.js'

const skill = 'skills/example/SKILL.md'
const notes = 'skills/example/references/notes.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Setup

Install the package.

### Configure
Write the config.

## Notes
<!-- ail depends: #setup -->

setup stays in prose.

\`\`\`
#setup in a fence
\`\`\`
`

const other = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail depends: ../SKILL.md#setup -->

setup is named in prose.

\`\`\`
# ../SKILL.md#setup in a fence
\`\`\`
`

const choice = {
	at: 'Configure',
	nextId: 'configure',
	edges: { notes: 'configure' },
}

it('R10: with no other file named, the rewrite is the same-file split', () => {
	const same = splitInstructionSection(optedIn, skill, 'setup', choice)
	const across = splitInstructionSectionAcross(optedIn, skill, 'setup', choice)
	expect(across?.status).toBe('rewritten')
	if (across?.status !== 'rewritten' || same?.status !== 'rewritten') return
	expect(across.text).toBe(same.text)
	expect(across.others).toEqual([])
	expect(splitInstructionSectionAcross(optedIn, skill, 'setup', choice, [])).toEqual(across)
})

it('R1, R2, R3, R4: splitting remaps the depends edges in named files', () => {
	const split = splitInstructionSectionAcross(optedIn, skill, 'setup', choice, [
		{ text: other, path: notes, edges: { verdict: 'configure' } },
	])
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	const model = parseInstructionFile(split.text, skill)
	expect(model?.sections.find((section) => section.id === 'setup')?.heading).toBe('Setup')
	expect(model?.sections.find((section) => section.id === 'configure')?.idPath).toBe('example/configure')
	expect(split.text).toContain('## Configure')
	// its own heading names the second part, so nothing is written on it
	expect(split.text).toContain('## Configure\nWrite the config.')
	expect(split.text).toContain('<!-- ail depends: #configure -->')
	expect(split.text).toContain('setup stays in prose.')
	expect(split.others).toHaveLength(1)
	expect(split.others[0]?.path).toBe(notes)
	expect(split.others[0]?.text).toContain('depends: ../SKILL.md#configure')
	expect(split.others[0]?.text).toContain('setup is named in prose.')
	expect(split.others[0]?.text).toContain('# ../SKILL.md#setup in a fence')
	expect(split.others[0]?.text).toBe(other.replace('depends: ../SKILL.md#setup', 'depends: ../SKILL.md#configure'))
})

it('R3: a rewritten other-file edge is the chosen part full id path', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## API

### Setup

Install the package.

#### Configure
Write the config.
`
	const otherNested = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail depends: ../SKILL.md#api/setup -->
`
	const split = splitInstructionSectionAcross(
		nested,
		skill,
		'api/setup',
		{ at: 'Configure', nextId: 'configure', edges: {} },
		[{ text: otherNested, path: notes, edges: { verdict: 'api/configure' } }],
	)
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	expect(split.others[0]?.text).toContain('depends: ../SKILL.md#api/configure')
})

it('R16: an other-file edge that named a declaration in the second part follows its new id path', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## Setup

### Configure

#### Extra
`
	const otherNested = `<!-- ail 1.0 -->
# Notes

## Verdict
<!-- ail depends: ../SKILL.md#setup/configure/extra -->
`
	const split = splitInstructionSectionAcross(
		nested,
		skill,
		'setup',
		{ at: 'Configure', nextId: 'configure', edges: {} },
		[{ text: otherNested, path: notes, edges: {} }],
	)
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	expect(split.others[0]?.text).toContain('depends: ../SKILL.md#configure/extra')
})

it('R5: a file that does not opt in is not rewritten', () => {
	expect(
		splitInstructionSectionAcross('# Title\n', skill, 'setup', choice, [
			{ text: other, path: notes, edges: { verdict: 'configure' } },
		]),
	).toEqual({ status: 'not-opted-in' })
})

it('R6, R7, R8, R13: a refused split rewrites no named file', () => {
	const others = [{ text: other, path: notes, edges: { verdict: 'configure' } }]
	expect(splitInstructionSectionAcross(optedIn, skill, 'missing', choice, others)).toEqual({ status: 'not-found' })
	expect(splitInstructionSectionAcross(optedIn, skill, 'setup', { ...choice, at: 'Notes' }, others)).toEqual({
		status: 'invalid-split-point',
	})
	const clash = optedIn.replace('### Configure', '### Notes')
	const named = { at: 'setup/notes', nextId: 'notes', edges: { notes: 'setup' } }
	expect(splitInstructionSectionAcross(clash, skill, 'setup', named, others)).toEqual({ status: 'duplicate-id' })
})

it('R9: an other-file edge with no chosen part rewrites no named file', () => {
	expect(
		splitInstructionSectionAcross(optedIn, skill, 'setup', choice, [{ text: other, path: notes, edges: {} }]),
	).toMatchObject({ status: 'missing-edge' })
})

it('R11: a named other file that does not opt in is left as written', () => {
	const plain = '# Notes\n\nSee ../SKILL.md#setup.\n'
	const split = splitInstructionSectionAcross(optedIn, skill, 'setup', choice, [
		{ text: plain, path: notes, edges: {} },
	])
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	expect(split.text).toContain('## Configure')
	expect(split.others).toEqual([])
})

it('R12: a whole-file depends edge is left as written', () => {
	const whole = `<!-- ail 1.0; depends: ../SKILL.md -->
# Notes
`
	const split = splitInstructionSectionAcross(optedIn, skill, 'setup', choice, [
		{ text: whole, path: notes, edges: {} },
	])
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	expect(split.others).toEqual([])
})

it('R14: look-alike text in a named other file stays as written', () => {
	const lookalike = `<!-- ail 1.0 -->
# Notes

setup is named in prose.

\`\`\`
# ../SKILL.md#setup
\`\`\`
`
	const split = splitInstructionSectionAcross(optedIn, skill, 'setup', choice, [
		{ text: lookalike, path: notes, edges: {} },
	])
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	expect(split.others).toEqual([])
	expect(lookalike).toContain('setup is named in prose.')
})
