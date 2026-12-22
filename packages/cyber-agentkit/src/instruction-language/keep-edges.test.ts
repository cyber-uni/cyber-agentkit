import { describe, expect, it } from 'vitest'
import { deleteInstructionId } from './delete-instruction-id.js'
import type { InstructionModel } from './instruction-model.js'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { renameInstructionId, renameInstructionIdAcross } from './rename-instruction-id.js'
import { resolveInstructionEdges } from './resolve-edges.js'
import { splitInstructionSectionAcross } from './split-instruction-section.js'

const home = `<!-- ail 1.0 -->
# Example

## API
<!-- ail id: api -->

### References
<!-- ail id: references -->

#### Detail
<!-- ail id: detail -->

- **R1** one

## User
<!-- ail id: user; depends: #api/references, #references/detail, #api/references/detail/R1, #R1 -->

## Other
<!-- ail id: other -->
`

const other = {
	path: 'other.md',
	text: `<!-- ail 1.0 -->
# Other

## Reader
<!-- ail id: reader; depends: home.md#api/references, home.md#references/detail/R1 -->
`,
}

type Rewrite = ReturnType<
	| typeof renameInstructionIdAcross
	| typeof moveInstructionSectionAcross
	| typeof mergeInstructionSectionAcross
	| typeof splitInstructionSectionAcross
>

/** The targets the edges of the home file and of the other file name after a rewrite, once every one of them resolves. */
function targets(rewrite: Rewrite): { home: string[]; other: string[] } | Rewrite {
	if (rewrite?.status !== 'rewritten') return rewrite
	const homeModel = parseInstructionFile(rewrite.text, 'home.md') as InstructionModel
	const otherText = rewrite.others[0]?.text ?? '<!-- ail 1.0 -->\n# Other\n'
	const otherModel = resolveInstructionEdges(parseInstructionFile(otherText, 'other.md') as InstructionModel, () => ({
		model: homeModel,
	}))
	for (const edge of [...homeModel.edges, ...otherModel.edges]) expect(edge).toMatchObject({ status: 'resolved' })
	return { home: homeModel.edges.map((edge) => edge.target), other: otherModel.edges.map((edge) => edge.target) }
}

describe('every edge still names its declaration', () => {
	it('after renaming a section the edges go through', () => {
		expect(targets(renameInstructionIdAcross(home, 'home.md', 'api', 'service', [other]))).toEqual({
			home: ['#service/references', '#references/detail', '#service/references/detail/R1', '#R1'],
			other: ['home.md#service/references', 'home.md#references/detail/R1'],
		})
	})

	it('after renaming a section in the middle of the path', () => {
		expect(targets(renameInstructionIdAcross(home, 'home.md', 'references', 'sources', [other]))).toEqual({
			home: ['#api/sources', '#sources/detail', '#api/sources/detail/R1', '#R1'],
			other: ['home.md#api/sources', 'home.md#sources/detail/R1'],
		})
	})

	it('after moving a section out of its parent', () => {
		expect(targets(moveInstructionSectionAcross(home, 'home.md', 'api/references', undefined, [other]))).toEqual({
			home: ['#references', '#references/detail', '#references/detail/R1', '#references/detail/R1'],
			other: ['home.md#references', 'home.md#references/detail/R1'],
		})
	})

	it('after moving a section to another parent', () => {
		expect(targets(moveInstructionSectionAcross(home, 'home.md', 'api/references', 'other', [other]))).toEqual({
			home: [
				'#other/references',
				'#other/references/detail',
				'#other/references/detail/R1',
				'#other/references/detail/R1',
			],
			other: ['home.md#other/references', 'home.md#other/references/detail/R1'],
		})
	})

	it('after merging the section they go through into another', () => {
		expect(targets(mergeInstructionSectionAcross(home, 'home.md', 'other', 'api', [other]))).toEqual({
			home: [
				'#other/references',
				'#other/references/detail',
				'#other/references/detail/R1',
				'#other/references/detail/R1',
			],
			other: ['home.md#other/references', 'home.md#other/references/detail/R1'],
		})
	})

	it('after splitting at a heading that already has the new id', () => {
		const choice = { at: 'references/detail', nextId: 'detail', edges: { user: 'api/references' } }
		const split = splitInstructionSectionAcross(home, 'home.md', 'api/references', choice, [
			{ ...other, edges: { reader: 'api/references' } },
		])
		expect(targets(split)).toEqual({
			home: ['#api/references', '#api/detail', '#api/detail/R1', '#api/detail/R1'],
			other: ['home.md#api/references', 'home.md#api/detail/R1'],
		})
	})
})

const twins = `<!-- ail 1.0 -->
# Example

## A
<!-- ail id: a -->

### Notes
<!-- ail id: notes -->

## B
<!-- ail id: b -->

### Notes
<!-- ail id: notes -->
`

it('changes the declaration the address names, not another with the same id', () => {
	const at = twins.lastIndexOf('id: notes')
	const renamed = renameInstructionId(twins, 'home.md', 'b/notes', 'log')
	expect(renamed).toEqual({ status: 'rewritten', text: `${twins.slice(0, at)}id: log -->\n` })
	const deleted = deleteInstructionId(twins, 'home.md', 'b/notes')
	expect(deleted?.status === 'rewritten' && deleted.text.slice(0, at - 9)).toBe(twins.slice(0, at - 9))
	expect(deleted?.status === 'rewritten' && deleted.text.slice(at - 9)).not.toContain('notes')
})

it('puts a section moved to the file root under no other section', () => {
	const moved = moveInstructionSectionAcross(home, 'home.md', 'api/references')
	if (moved?.status !== 'rewritten') throw new Error('not rewritten')
	const paths = parseInstructionFile(moved.text, 'home.md')?.sections.map((section) => section.idPath)
	expect(paths).toEqual([undefined, 'api', 'user', 'other', 'references', 'references/detail'])
	expect(moved.text).toContain('\n## References\n')
	expect(moved.text).toContain('\n### Detail\n')
})

it('splits at a heading of the file root that already has the new id', () => {
	const text = `<!-- ail 1.0 -->
# Example

## Setup
<!-- ail id: setup -->

### Configure
<!-- ail id: configure -->

## Notes
<!-- ail id: notes; depends: #setup/configure -->
`
	const choice = { at: 'configure', nextId: 'configure', edges: {} }
	const split = splitInstructionSectionAcross(text, 'home.md', 'setup', choice)
	expect(split).toMatchObject({ status: 'rewritten' })
	expect(targets(split)).toMatchObject({ home: ['#configure'] })
})

it('stops when an edge would then name more than one declaration', () => {
	const text = `${twins}\n## User\n<!-- ail id: user; depends: #a/notes -->\n`
	const moved = moveInstructionSectionAcross(text, 'home.md', 'a/notes')
	expect(moved).toEqual({ status: 'ambiguous', paths: ['b/notes', 'notes'] })
})

it('keeps the line endings and the byte order mark of each file', () => {
	const crlf = (text: string) => `\uFEFF${text.replace(/\n/g, '\r\n')}`
	const plain = renameInstructionIdAcross(home, 'home.md', 'api', 'service', [other])
	const renamed = renameInstructionIdAcross(crlf(home), 'home.md', 'api', 'service', [
		{ ...other, text: crlf(other.text) },
	])
	if (plain?.status !== 'rewritten' || renamed?.status !== 'rewritten') throw new Error('not rewritten')
	expect(renamed.text).toBe(crlf(plain.text))
	expect(renamed.others[0]?.text).toBe(crlf(plain.others[0]?.text as string))
})
