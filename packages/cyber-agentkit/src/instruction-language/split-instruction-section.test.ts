import { expect, it } from 'vitest'
import { parseInstructionFile } from './parse-instruction-file.js'
import { splitInstructionSection } from './split-instruction-section.js'

const skill = 'skills/example/SKILL.md'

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

it('R4: a file that does not opt in is not rewritten', () => {
	expect(
		splitInstructionSection('# Title\n', skill, 'setup', {
			at: 'Configure',
			nextId: 'configure',
			edges: {},
		}),
	).toEqual({ status: 'not-opted-in' })
})

it('R1, R2, R3, R9: splitting a section keeps the original id and remaps chosen edges only', () => {
	const split = splitInstructionSection(optedIn, skill, 'setup', {
		at: 'Configure',
		nextId: 'configure',
		edges: { notes: 'configure' },
	})
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	const model = parseInstructionFile(split.text, skill)
	expect(model?.sections.find((section) => section.id === 'setup')?.heading).toBe('Setup')
	expect(model?.sections.find((section) => section.id === 'configure')?.idPath).toBe('example/configure')
	expect(split.text).toContain('## Configure')
	// its own heading names the second part, so nothing is written on it
	expect(split.text).toContain('## Configure\nWrite the config.')
	expect(split.text).toContain('Install the package.')
	expect(split.text).toContain('Write the config.')
	expect(split.text).toContain('setup stays in prose.')
	expect(split.text).toContain('#setup in a fence')
	expect(split.text).toContain('<!-- ail depends: #configure -->')
})

it('R5: an address that names nothing is not rewritten', () => {
	expect(
		splitInstructionSection(optedIn, skill, 'missing', {
			at: 'Configure',
			nextId: 'configure',
			edges: { notes: 'configure' },
		}),
	).toEqual({ status: 'not-found' })
})

it('R6: a split point outside the section is not rewritten', () => {
	expect(
		splitInstructionSection(optedIn, skill, 'setup', {
			at: 'Notes',
			nextId: 'configure',
			edges: { notes: 'configure' },
		}),
	).toEqual({ status: 'invalid-split-point' })
})

it('R7: a new id that would duplicate a sibling is not rewritten', () => {
	// the second part takes its id from its heading, which a sibling of the first part already has
	const clash = optedIn.replace('### Configure', '### Notes')
	expect(
		splitInstructionSection(clash, skill, 'setup', {
			at: 'setup/notes',
			nextId: 'notes',
			edges: { notes: 'setup' },
		}),
	).toEqual({ status: 'duplicate-id' })
	// and an id that the split heading does not have, and that is no bold ID, names nothing
	expect(
		splitInstructionSection(optedIn, skill, 'setup', {
			at: 'Configure',
			nextId: 'notes',
			edges: { notes: 'setup' },
		}),
	).toEqual({ status: 'invalid-id' })
})

it('R10: an edge that named a declaration in the second part follows its new id path', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## Setup

### Stay

### Configure

#### Extra

## Notes
<!-- ail depends: #setup/configure/extra, #setup/stay -->
`
	const split = splitInstructionSection(nested, skill, 'setup', {
		at: 'Configure',
		nextId: 'configure',
		edges: {},
	})
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	const model = parseInstructionFile(split.text, skill)
	expect(model?.sections.find((section) => section.id === 'extra')?.idPath).toBe('example/configure/extra')
	expect(model?.sections.find((section) => section.id === 'stay')?.idPath).toBe('example/setup/stay')
	expect(split.text).toContain('depends: #configure/extra, #setup/stay')
})

it('R8: an edge with no chosen part is not rewritten', () => {
	expect(
		splitInstructionSection(optedIn, skill, 'setup', {
			at: 'Configure',
			nextId: 'configure',
			edges: {},
		}),
	).toMatchObject({ status: 'missing-edge' })
})
