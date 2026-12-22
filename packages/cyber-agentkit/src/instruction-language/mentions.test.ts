import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { deleteInstructionId, deleteInstructionIdAcross } from './delete-instruction-id.js'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { parseInstructionTree } from './parse-instruction-tree.js'
import { renameInstructionIdAcross } from './rename-instruction-id.js'
import { resolveInstructionEdges } from './resolve-edges.js'
import { splitInstructionSection } from './split-instruction-section.js'
import { traceInstructionIdAcross } from './trace-instruction-id.js'

const opted = (body: string) => `<!-- ail 1.0 -->
# T

## Rules
<!-- ail id: rules -->

- **R1** one
- **R2** two

## Notes
<!-- ail id: notes -->

${body}
`
const mentions = (body: string) => parseInstructionFile(opted(body), 'spec.md')?.mentions
const targets = (body: string) => (mentions(body) ?? []).map((one) => one.target)

describe('where a mention is read', () => {
	it.each([
		['a paragraph', 'As [#R1] says, see [#rules/R2] and [other.md#R4].', ['#R1', '#rules/R2', 'other.md#R4']],
		['a list item, nested too', '- see [#R1]\n  - and [#R2]', ['#R1', '#R2']],
		['a table cell', '| Rule | Verdict |\n| --- | --- |\n| [#R1] | pass |', ['#R1']],
		['a quote', '> [#R1] holds', ['#R1']],
		['bold and italic text', '**[#R1]** and _see [#R2]_', ['#R1', '#R2']],
		['a group', 'See [#{R1, R2}] and [spec.md#{R1..R2}].', ['#R1', '#R2', 'spec.md#R1', 'spec.md#R2']],
		['a path with Markdown marks in it', '[_a_/b.md#R1]', ['_a_/b.md#R1']],
		['a reference', '[ref:api#R1]', ['ref:api#R1']],
	])('%s', (_, body, expected) => expect(targets(body)).toEqual(expected))

	it.each([
		['a fenced block', '```\n[#R1]\n```'],
		['inline code', 'write `[#R1]`'],
		['a heading', '### About [#R1]'],
		['a comment', 'Text <!-- [#R1] --> here\n\n<!-- [#R2] -->'],
		['a link', '[#R1](https://example.com/a) and [the rule](#R1)'],
		['an escaped bracket', 'write \\[#R1]'],
		['text that is no target', '[ ] [x] [#12] [see #R1] [#R1 holds] [a.md] [https://a.b/#c]'],
	])('not in %s', (_, body) => expect(mentions(body)).toBeUndefined())

	it('not in front matter', () => {
		const text = '---\ndescription: about [#R9]\nmetadata:\n  ail: "1.0"\n---\n\n# T\n\n[#R8]\n'
		expect(parseInstructionFile(text, 'a.md')?.mentions).toMatchObject([{ target: '#R8', line: 9 }])
	})
})

it('gives the place, the holder, and the declaration a mention names', () => {
	const text = opted('- **N1** see\n  [#{R1}]')
	const [one] = parseInstructionFile(text, 'spec.md')?.mentions ?? []
	expect(one).toMatchObject({ target: '#R1', group: '#{R1}', id: 'R1', section: 2, entry: 2, status: 'resolved' })
	expect(text.slice(one?.range.start, one?.range.end)).toBe('R1')
	expect(one?.line).toBe(text.slice(0, one?.range.start).split('\n').length)
	const tree = parseInstructionTree(text, 'spec.md')
	expect(JSON.stringify(tree?.root)).toContain('"mentions":[0]')
})

it('is no edge, and fails the check when it names nothing', () => {
	expect(parseInstructionFile(opted('[#R1]'), 'spec.md')?.edges).toEqual([])
	expect(checkInstructionFile(opted('[#R1]'), 'spec.md')).toMatchObject({ failing: [], warnings: [] })
	expect(checkInstructionFile(opted('[#R7]'), 'spec.md')).toMatchObject({
		failing: [{ code: 'unresolved-mention', reason: 'missing-section', line: 13 }],
	})
})

it('resolves a mention into another file against that file', () => {
	const model = parseInstructionFile(opted('[b.md#R1] [b.md#R9] [c.md#R1] [d.md#R1]'), 'spec.md')
	const b = parseInstructionFile(opted(''), 'b.md')
	const resolved = resolveInstructionEdges(model as NonNullable<typeof model>, (path) =>
		path === 'b.md' ? { model: b } : path === 'c.md' ? { model: undefined } : undefined,
	)
	expect(resolved.mentions?.map((one) => one.reason ?? one.status)).toEqual([
		'resolved',
		'missing-section',
		'not-opted-in',
		'missing-file',
	])
})

it('warns about a mention Markdown reads as a link or a link definition', () => {
	const hidden = (body: string) => {
		const checked = checkInstructionFile(opted(body), 'spec.md')
		return checked.optedIn ? checked.warnings.map((one) => `${one.code}:${one.line}`) : []
	}
	expect(hidden('[#R1](note) holds')).toEqual(['hidden-mention:13'])
	expect(hidden('[#R1]: holds')).toEqual(['hidden-mention:13'])
	expect(hidden('[#R1](https://example.com) [#R2](#rules) [#R1][d]\n\n[d]: ./a.md\n[#R2]: b.md')).toEqual([])
})

describe('a change to the declaration', () => {
	const home = opted('[#R1] and [#rules/R1], [#{R2, notes}], [#rules].')
	const verdicts = { path: 'verdicts.md', text: '<!-- ail 1.0 -->\n# V\n\n| [spec.md#R1] | pass |\n| - | - |\n' }

	it('is traced to its mentions', () => {
		expect(traceInstructionIdAcross(home, 'spec.md', 'R1', [verdicts, verdicts])).toMatchObject({
			dependents: [
				{ target: '#R1', line: 13, mention: true },
				{ target: '#rules/R1', line: 13, mention: true },
				{ target: 'spec.md#R1', line: 4, mention: true, file: 'verdicts.md' },
			],
		})
	})

	it('is refused as a delete while one is left', () => {
		expect(deleteInstructionId(home, 'spec.md', 'R1')).toMatchObject({ status: 'has-dependents' })
		expect(deleteInstructionIdAcross(opted(''), 'spec.md', 'R1', [verdicts])).toMatchObject({
			status: 'has-dependents',
			dependents: [{ file: 'verdicts.md' }],
		})
	})

	it('rewrites them on a rename', () => {
		expect(renameInstructionIdAcross(home, 'spec.md', 'R1', 'R9', [verdicts])).toMatchObject({
			text: home.replace('**R1**', '**R9**').replaceAll('R1]', 'R9]'),
			others: [{ text: verdicts.text.replace('R1]', 'R9]') }],
		})
	})

	it('rewrites them on a move and a merge', () => {
		const moved = moveInstructionSectionAcross(home, 'spec.md', 'rules', 'notes', [verdicts])
		expect(moved?.status === 'rewritten' && moved.text).toContain(
			'[#notes/rules/R1] and [#notes/rules/R1], [#{notes/rules/R2, notes}], [#notes/rules].',
		)
		expect(moved).toMatchObject({ others: [{ text: expect.stringContaining('[spec.md#notes/rules/R1]') }] })
		const merged = mergeInstructionSectionAcross(home, 'spec.md', 'notes', 'rules', [verdicts])
		expect(merged?.status === 'rewritten' && merged.text).toContain(
			'[#notes/R1] and [#notes/R1], [#{notes/R2, notes}], [#notes].',
		)
	})

	it('asks which part a mention of a split section means', () => {
		const text = opted('See [#rules].').replace('- **R2**', '### More\n\n- **R2**')
		const choice = { at: 'More', nextId: 'more' }
		expect(splitInstructionSection(text, 'spec.md', 'rules', { ...choice, edges: {} })).toMatchObject({
			status: 'missing-edge',
			uses: [{ target: '#rules', line: 15, mention: true }],
		})
		const split = splitInstructionSection(text, 'spec.md', 'rules', { ...choice, edges: { notes: 'more' } })
		expect(split?.status === 'rewritten' && split.text).toContain('See [#more].')
	})
})
