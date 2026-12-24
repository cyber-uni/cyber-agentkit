import { describe, expect, it } from 'vitest'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSectionAcross } from './split-instruction-section.js'

const home = `<!-- ail 1.0 -->
# Example

## API
<!-- c -->

## References
<!-- c -->

intro

### Detail
<!-- c -->

more

### Extra

last
`

const skill = (depends: string) => `---
name: example
metadata:
  ail: "1.0"
  ail.depends: ${depends}
---
# Example skill

AGENTS.md#references stays in prose.
`

const forms = [
	['a plain string', (target: string) => `AGENTS.md#api, ${target}`, 'AGENTS.md#api'],
	['a quoted string', (target: string) => `"AGENTS.md#api, ${target}"`, '"AGENTS.md#api"'],
	['a flow list', (target: string) => `["AGENTS.md#api", '${target}']`, '["AGENTS.md#api"]'],
	['a block list', (target: string) => `\n    - AGENTS.md#api\n    - ${target}`, '\n    - AGENTS.md#api'],
] as const

type Rewrite = ReturnType<
	| typeof renameInstructionIdAcross
	| typeof moveInstructionSectionAcross
	| typeof mergeInstructionSectionAcross
	| typeof splitInstructionSectionAcross
>

const otherText = (rewrite: Rewrite) =>
	rewrite?.status === 'rewritten' ? rewrite.others.map((other) => other.text) : rewrite

describe.each(forms)('a depends edge written in front matter as %s', (_name, depends, api) => {
	const other = { path: 'SKILL.md', text: skill(depends('AGENTS.md#references')) }
	const pointingAt = (target: string) => [skill(depends(target))]

	it('follows a rename', () => {
		const renamed = renameInstructionIdAcross(home, 'AGENTS.md', 'references', 'sources', [other])
		expect(otherText(renamed)).toEqual(pointingAt('AGENTS.md#sources'))
	})

	it('follows a move', () => {
		const moved = moveInstructionSectionAcross(home, 'AGENTS.md', 'references', 'api', [other])
		expect(otherText(moved)).toEqual(pointingAt('AGENTS.md#api/references'))
	})

	it('is taken out by a merge into a section the list names already', () => {
		const merged = mergeInstructionSectionAcross(home, 'AGENTS.md', 'api', 'references', [other])
		expect(otherText(merged)).toEqual([skill(api)])
	})

	it('names the chosen part after a split', () => {
		const choice = { at: 'Extra', nextId: 'extra', edges: {} }
		const split = splitInstructionSectionAcross(home, 'AGENTS.md', 'references', choice, [
			{ ...other, edges: { 'line:5': 'extra' } },
		])
		expect(otherText(split)).toEqual(pointingAt('AGENTS.md#extra'))
	})
})

it('rewrites each of two front-matter items that name the same declaration', () => {
	const text = skill('AGENTS.md#references, AGENTS.md#references')
	const renamed = renameInstructionIdAcross(home, 'AGENTS.md', 'references', 'sources', [{ path: 'SKILL.md', text }])
	expect(otherText(renamed)).toEqual([skill('AGENTS.md#sources, AGENTS.md#sources')])
})

it('rewrites a same-file edge written in front matter', () => {
	const text = `${skill('"#notes"')}\n## Notes\n`
	const renamed = renameInstructionIdAcross(text, 'SKILL.md', 'notes', 'sources')
	expect(renamed?.status === 'rewritten' && renamed.text).toBe(`${skill('"#sources"')}\n## sources\n`)
})

it('stops at an edge whose written text differs from its target, naming the edge and its file', () => {
	const other = { path: 'SKILL.md', text: skill('"AGENTS.md\\u0023references"') }
	const unlocated = { status: 'unlocated-edge', path: 'SKILL.md', target: 'AGENTS.md#references' }
	const choice = { at: 'Extra', nextId: 'extra', edges: {} }
	const chosen = { ...other, edges: { 'line:5': 'extra' } }
	expect(renameInstructionIdAcross(home, 'AGENTS.md', 'references', 'sources', [other])).toEqual(unlocated)
	expect(moveInstructionSectionAcross(home, 'AGENTS.md', 'references', 'api', [other])).toEqual(unlocated)
	expect(mergeInstructionSectionAcross(home, 'AGENTS.md', 'api', 'references', [other])).toEqual(unlocated)
	expect(splitInstructionSectionAcross(home, 'AGENTS.md', 'references', choice, [chosen])).toEqual(unlocated)
})
