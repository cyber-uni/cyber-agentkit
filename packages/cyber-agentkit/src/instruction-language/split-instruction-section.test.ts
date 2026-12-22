import { expect, it } from 'vitest'
import { parseInstructionFile } from './parse-instruction-file.js'
import { splitInstructionSection } from './split-instruction-section.js'

const skill = 'skills/example/SKILL.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail id: setup -->

Install the package.

### Configure
Write the config.

## Notes
<!-- ail id: notes; depends: #setup -->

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
	expect(model?.sections.find((section) => section.id === 'configure')?.idPath).toBe('configure')
	expect(split.text).toContain('## Configure')
	expect(split.text).toContain('<!-- ail id: configure -->')
	expect(split.text).toContain('Install the package.')
	expect(split.text).toContain('Write the config.')
	expect(split.text).toContain('setup stays in prose.')
	expect(split.text).toContain('#setup in a fence')
	expect(split.text).toContain('<!-- ail id: notes; depends: #configure -->')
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
	expect(
		splitInstructionSection(optedIn, skill, 'setup', {
			at: 'Configure',
			nextId: 'notes',
			edges: { notes: 'notes' },
		}),
	).toEqual({ status: 'duplicate-id' })
})

it('R10: an edge that named a declaration in the second part follows its new id path', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail id: setup -->

### Stay
<!-- ail id: stay -->

### Configure

#### Extra
<!-- ail id: extra -->

## Notes
<!-- ail id: notes; depends: #setup/extra, #setup/stay -->
`
	const split = splitInstructionSection(nested, skill, 'setup', {
		at: 'Configure',
		nextId: 'configure',
		edges: {},
	})
	expect(split?.status).toBe('rewritten')
	if (split?.status !== 'rewritten') return
	const model = parseInstructionFile(split.text, skill)
	expect(model?.sections.find((section) => section.id === 'extra')?.idPath).toBe('configure/extra')
	expect(model?.sections.find((section) => section.id === 'stay')?.idPath).toBe('setup/stay')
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
