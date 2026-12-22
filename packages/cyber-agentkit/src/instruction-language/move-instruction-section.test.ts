import { expect, it } from 'vitest'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = 'skills/example/SKILL.md'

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

## Setup
<!-- ail id: setup; depends: #references -->
`

it('R4: a file that does not opt in is not rewritten', () => {
	expect(moveInstructionSection('# Title\n', skill, 'references', 'api')).toEqual({ status: 'not-opted-in' })
})

it('R1, R2, R3, R8: moving a section under another parent updates id path and depends edges only', () => {
	const moved = moveInstructionSection(optedIn, skill, 'references', 'api')
	expect(moved?.status).toBe('rewritten')
	if (moved?.status !== 'rewritten') return
	const model = parseInstructionFile(moved.text, skill)
	expect(model?.sections.find((section) => section.id === 'references')?.idPath).toBe('api/references')
	expect(moved.text).toContain('### References')
	expect(moved.text).toContain('references stays in prose.')
	expect(moved.text).toContain('#references in a fence')
	expect(moved.text).toContain('<!-- ail id: setup; depends: #api/references -->')
	expect(moved.text.indexOf('## API')).toBeLessThan(moved.text.indexOf('### References'))
	expect(moved.text.indexOf('### References')).toBeLessThan(moved.text.indexOf('## Setup'))
})

it('R5: an address that names nothing is not rewritten', () => {
	expect(moveInstructionSection(optedIn, skill, 'missing', 'api')).toEqual({ status: 'not-found' })
})

it('R6: a destination under the moved section is not rewritten', () => {
	const nested = `<!-- ail 1.0 -->
# Example

## API
<!-- ail id: api -->

### References
<!-- ail id: references -->
`
	expect(moveInstructionSection(nested, skill, 'api', 'references')).toEqual({ status: 'invalid-destination' })
})

it('R7: a move that would duplicate an id under the new parent is not rewritten', () => {
	const clash = `<!-- ail 1.0 -->
# Example

## Extra
<!-- ail id: extra -->

## API
<!-- ail id: api -->

### Extra
<!-- ail id: extra -->
`
	expect(moveInstructionSection(clash, skill, 'api/extra')).toEqual({ status: 'duplicate-id' })
})
