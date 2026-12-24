import { describe, expect, it } from 'vitest'
import { deleteInstructionIdAcross } from './delete-instruction-id.js'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSectionAcross } from './split-instruction-section.js'
import { traceInstructionIdAcross } from './trace-instruction-id.js'

/** `link.md` and `docs/link.md` are other names of `real/s.md`. */
const realPath = (path: string) => (/(^|\/)link\.md$/.test(path) ? 'real/s.md' : path)

const home = `<!-- ail 1.0 -->
# Example

## API

See [s.md#references].

## References

intro

### Extra

last
`

const text = (target: string) => `<!-- ail 1.0 -->\n# Notes\n\nSee [link.md#${target}].\n`
const other = { path: 'vl.md', text: text('references') }
const twice = { path: 'link.md', text: home }
const choice = { at: 'Extra', nextId: 'extra', edges: { api: 'extra' } }

type Others = Parameters<typeof traceInstructionIdAcross>[3]
const rewrites = [
	[
		'rename',
		'sources',
		(others: Others) => renameInstructionIdAcross(home, 'real/s.md', 'references', 'sources', others, realPath),
	],
	[
		'move',
		'api/references',
		(others: Others) => moveInstructionSectionAcross(home, 'real/s.md', 'references', 'api', others, realPath),
	],
	[
		'merge',
		'api',
		(others: Others) => mergeInstructionSectionAcross(home, 'real/s.md', 'api', 'references', others, realPath),
	],
	[
		'split',
		'extra',
		(others: Others) =>
			splitInstructionSectionAcross(
				home,
				'real/s.md',
				'references',
				choice,
				others?.map((one) => ({ ...one, edges: { notes: 'extra' } })),
				realPath,
			),
	],
] as const

describe.each(rewrites)('%s, with a file that has two names', (_name, target, rewrite) => {
	it('rewrites a mention that reaches the changed file by its other name, and keeps the path as written', () => {
		const changed = rewrite([other])
		expect(changed.status).toBe('rewritten')
		expect(changed.status === 'rewritten' && changed.others).toEqual([{ path: 'vl.md', text: text(target) }])
	})

	it('answers the changed file once when it is also named by its other name', () => {
		const changed = rewrite([twice])
		expect(changed.status === 'rewritten' && changed.others).toEqual([])
		expect(changed.status === 'rewritten' && changed.text).toContain(`[s.md#${target}]`)
	})
})

it('reads the links of the changed file from each name it is given by', () => {
	const renamed = renameInstructionIdAcross(
		home,
		'docs/link.md',
		'references',
		'sources',
		[{ path: 'real/s.md', text: home }],
		realPath,
	)
	expect(renamed.status === 'rewritten' && renamed.text).toContain('[s.md#sources]')
	expect(renamed.status === 'rewritten' && renamed.others).toEqual([])
})

it('answers another file named by two names once, by the first', () => {
	const others = [
		{ path: 'a/link.md', text: '<!-- ail 1.0 -->\n# Notes\n\nSee [../x.md#references].\n' },
		{ path: 'b/link.md', text: '<!-- ail 1.0 -->\n# Notes\n\nSee [../x.md#references].\n' },
	]
	const renamed = renameInstructionIdAcross(home, 'x.md', 'references', 'sources', others, realPath)
	expect(renamed.status === 'rewritten' && renamed.others.map(({ path }) => path)).toEqual(['a/link.md'])
})

it('trace lists a dependent that reaches the file by its other name, and the uses of the file itself once', () => {
	const traced = traceInstructionIdAcross(home, 'real/s.md', 'references', [twice, other], realPath)
	expect(traced.status === 'found' && traced.dependents.map(({ file, target }) => [file, target])).toEqual([
		[undefined, 's.md#references'],
		['vl.md', 'link.md#references'],
	])
})

it('delete is refused while a mention reaches the file by its other name', () => {
	const declared = '<!-- ail 1.0 -->\n# Example\n\n- **R4** One.\n'
	const deleted = deleteInstructionIdAcross(
		declared,
		'real/s.md',
		'R4',
		[
			{ path: 'link.md', text: declared },
			{ path: 'vl.md', text: text('R4') },
		],
		realPath,
	)
	expect(deleted).toEqual({
		status: 'has-dependents',
		dependents: [{ target: 'link.md#R4', line: 4, mention: true, file: 'vl.md' }],
	})
})
