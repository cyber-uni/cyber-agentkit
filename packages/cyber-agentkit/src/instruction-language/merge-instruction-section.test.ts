import { expect, it } from 'vitest'
import { mergeInstructionSection } from './merge-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = 'skills/example/SKILL.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail id: setup -->

Install the package.

## Configure
<!-- ail id: configure -->

Write the config.

configure stays in prose.

\`\`\`
#configure in a fence
\`\`\`

## Notes
<!-- ail id: notes; depends: #configure -->
`

it('R4: a file that does not opt in is not rewritten', () => {
	expect(mergeInstructionSection('# Title\n', skill, 'setup', 'configure')).toEqual({ status: 'not-opted-in' })
})

it('R1, R2, R3, R8: merging two siblings keeps the first id and remaps depends edges only', () => {
	const merged = mergeInstructionSection(optedIn, skill, 'setup', 'configure')
	expect(merged?.status).toBe('rewritten')
	if (merged?.status !== 'rewritten') return
	const model = parseInstructionFile(merged.text, skill)
	expect(model?.sections.find((section) => section.id === 'setup')?.idPath).toBe('setup')
	expect(model?.sections.find((section) => section.heading === 'Configure')?.id).toBeUndefined()
	expect(merged.text).toContain('### Configure')
	expect(merged.text).toContain('Install the package.')
	expect(merged.text).toContain('Write the config.')
	expect(merged.text).toContain('configure stays in prose.')
	expect(merged.text).toContain('#configure in a fence')
	expect(merged.text).toContain('<!-- ail id: notes; depends: #setup -->')
	expect(merged.text.indexOf('## Setup')).toBeLessThan(merged.text.indexOf('### Configure'))
})

it('R5: an address that names nothing is not rewritten', () => {
	expect(mergeInstructionSection(optedIn, skill, 'setup', 'missing')).toEqual({ status: 'not-found' })
})

it('R6: two sections that do not share a parent are not rewritten', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail id: setup -->

### Inner
<!-- ail id: inner -->

## Configure
<!-- ail id: configure -->
`
	expect(mergeInstructionSection(nested, skill, 'setup', 'inner')).toEqual({ status: 'invalid-merge' })
})

it('R7: merging a section with itself is not rewritten', () => {
	expect(mergeInstructionSection(optedIn, skill, 'setup', 'setup')).toEqual({ status: 'invalid-merge' })
})
