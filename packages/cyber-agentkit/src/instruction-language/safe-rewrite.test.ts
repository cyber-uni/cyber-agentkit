import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { deleteInstructionId, deleteInstructionIdAcross } from './delete-instruction-id.js'
import { mergeInstructionSection } from './merge-instruction-section.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { renameInstructionId } from './rename-instruction-id.js'
import { splitInstructionSection } from './split-instruction-section.js'

const file = (...body: string[]) => `<!-- ail 1.0 -->\n# T\n\n${body.join('\n\n')}\n`
const section = (level: number, heading: string, id?: string) =>
	`${'#'.repeat(level)} ${heading}${id === undefined ? '' : `\n<!-- ail id: ${id} -->`}`

/** The rewritten text, once the check finds nothing wrong with it; else what the change answered. */
function sound(rewrite: { status: string; text?: string } | undefined, path = 'a.md') {
	if (rewrite?.text === undefined) return rewrite
	expect(checkInstructionFile(rewrite.text, path)).toMatchObject({ failing: [] })
	return rewrite.text
}

describe('an id with a namespace', () => {
	const agents = 'AGENTS.md'
	const text = file(
		section(2, 'P', 'plug:foo'),
		section(2, 'Q', 'q'),
		section(3, 'D', 'foo'),
		'See [#plug:foo] [#q/foo].',
	)

	it('is renamed and deleted itself, not a later section with the same id', () => {
		expect(sound(renameInstructionId(text, agents, 'plug:foo', 'bar'), agents)).toBe(
			text.replaceAll('plug:foo', 'plug:bar'),
		)
		const unused = text.replace('[#plug:foo] ', '')
		expect(sound(deleteInstructionId(unused, agents, 'plug:foo'), agents)).toBe(
			unused.replace('<!-- ail id: plug:foo -->', ''),
		)
	})

	it('stays at the top of the file', () => {
		expect(moveInstructionSection(text, agents, 'plug:foo', 'q')).toEqual({ status: 'invalid-id' })
		expect(sound(moveInstructionSection(text, agents, 'plug:foo'), agents)).toContain('See [#plug:foo]')
	})
})

describe('a delete', () => {
	it('is refused while an address goes through the id', () => {
		const text = file(section(2, 'A', 'a'), section(3, 'B', 'b'), 'See [#a/b].')
		expect(deleteInstructionId(text, 'a.md', 'a')).toMatchObject({ dependents: [{ target: '#a/b' }] })
		expect(sound(deleteInstructionId(text.replace('#a/b', '#b'), 'a.md', 'a'))).toContain('See [#b]')
		const other = { path: 'o.md', text: file('[a.md#a/b]') }
		expect(deleteInstructionIdAcross(text.replace('#a/b', '#b'), 'a.md', 'a', [other])).toMatchObject({
			dependents: [{ target: 'a.md#a/b', file: 'o.md' }],
		})
	})

	it('is refused when a section under it would repeat an id', () => {
		const text = file(section(2, 'X', 'x'), section(2, 'B', 'b'), section(3, 'X', 'x'))
		expect(deleteInstructionId(text, 'a.md', 'b')).toEqual({ status: 'duplicate-id' })
	})
})

describe('a move', () => {
	it('is refused when a use would name another declaration', () => {
		const text = file(
			section(2, 'P', 'plug:foo'),
			section(3, 'Bar', 'bar'),
			section(2, 'F', 'foo'),
			section(2, 'Z', 'z'),
			section(3, 'Bar', 'bar'),
			'See [#foo/bar].',
		)
		expect(moveInstructionSection(text, 'AGENTS.md', 'z/bar', 'foo')).toEqual({
			status: 'broken-edge',
			path: 'AGENTS.md',
			target: '#foo/bar',
		})
	})

	it('is refused when one use turns ambiguous while another clears', () => {
		const text = file(
			...['b/a', 'c/a', 't/s'].flatMap((path) => {
				const [outer, inner] = path.split('/') as [string, string]
				return [section(2, outer, outer), section(3, inner, inner), section(4, 'X', 'x')]
			}),
			section(2, 'R', 'r'),
			section(3, 'S', 's'),
			'[#a/x] [#s/x]',
		)
		expect(moveInstructionSection(text, 'a.md', 'c/a/x', 'r/s')).toMatchObject({ status: 'ambiguous' })
	})

	it('is refused when the destination has an entry with the id', () => {
		const text = file(section(2, 'B', 'b'), 'Text\n<!-- ail id: x -->', section(2, 'C', 'c'), section(3, 'X', 'x'))
		expect(moveInstructionSection(text, 'a.md', 'c/x', 'b')).toEqual({ status: 'duplicate-id' })
	})

	it('shifts underlined headings, and no line of a code block', () => {
		const fence = '````\n```\n# x\n````'
		const text = file(
			'A\n=\n<!-- ail id: a -->',
			'Child\n-----\n<!-- ail id: child -->',
			fence,
			section(2, 'C', 'c'),
			section(1, 'B', 'b'),
			'[#a/child] [#a/c]',
		)
		const moved = sound(moveInstructionSection(text, 'a.md', 'a', 'b'))
		expect(moved).toContain('\nA\n-\n<!-- ail id: a -->')
		expect(moved).toContain('\n### Child\n<!-- ail id: child -->')
		expect(moved).toContain(fence)
		expect(moved).toContain('[#b/a/child] [#b/a/c]')
	})

	it('leaves a managed region at the end of the file alone', () => {
		const region = '<!-- tool:begin -->\ntext\n<!-- tool:end -->\n'
		const text = `${file(section(2, 'X', 'x'), 'x text', section(2, 'B', 'b'), 'b text')}\n${region}`
		for (const moved of [
			moveInstructionSection(text, 'AGENTS.md', 'x'),
			moveInstructionSection(text, 'AGENTS.md', 'b'),
		])
			expect(moved?.status === 'rewritten' && moved.text.endsWith(`\n\n${region}`)).toBe(true)
		const merged = mergeInstructionSection(text, 'AGENTS.md', 'x', 'b')
		expect(merged?.status === 'rewritten' && merged.text.endsWith(`b text\n\n${region}`)).toBe(true)
	})
})

describe('a split', () => {
	it('gives an underlined heading its id after the underline', () => {
		const text = file('S\n=\n<!-- ail id: s -->', 'Conf\n----', 'text')
		const split = sound(splitInstructionSection(text, 'a.md', 's', { at: 'Conf', nextId: 'conf', edges: {} }))
		expect(split).toContain('\nConf\n====\n<!-- ail id: conf -->\n')
	})

	it('lists each use with no part, and takes one by its section or by its line', () => {
		const text = file(section(2, 'S', 's'), section(3, 'K'), section(2, 'Z', 'z'), '- **R1** see [#s]', '[#s]')
		const split = (edges: Record<string, string>) =>
			splitInstructionSection(text, 'a.md', 's', { at: 'K', nextId: 'k', edges })
		expect(split({ 'line:14': 'k' })).toEqual({
			status: 'missing-edge',
			uses: [{ target: '#s', line: 12, mention: true, section: 3, entry: 0 }],
		})
		expect(sound(split({ z: 'k' }))).toContain('see [#k]\n\n[#k]')
		expect(sound(split({ z: 'k', 'line:14': 's' }))).toContain('see [#k]\n\n[#s]')
	})

	it('follows what the raised headings after the new part hold', () => {
		const text = file(section(2, 'S', 's'), section(3, 'K'), section(3, 'N'), '- **R3** three', 'See [#s/R3].')
		expect(sound(splitInstructionSection(text, 'a.md', 's', { at: 'K', nextId: 'k', edges: {} }))).toContain(
			'See [#R3].',
		)
	})

	it('is refused at a heading a later one of the section is above', () => {
		const text = file(section(3, 'S', 's'), section(4, 'M', 'm'), section(5, 'K'), section(4, 'N', 'n'), '[#s/n]')
		expect(splitInstructionSection(text, 'a.md', 's', { at: 'K', nextId: 'k', edges: {} })).toEqual({
			status: 'invalid-split-point',
		})
	})
})

it('renames to an id another parent already uses', () => {
	const text = file(
		section(2, 'A', 'a'),
		section(3, 'L', 'links'),
		section(2, 'B', 'b'),
		section(3, 'R', 'refs'),
		'[#a/links]',
	)
	expect(sound(renameInstructionId(text, 'a.md', 'a/links', 'refs'))).toContain('[#a/refs]')
	expect(renameInstructionId(text.replace('#a/links', '#links'), 'a.md', 'a/links', 'refs')).toMatchObject({
		status: 'ambiguous',
	})
})

it('keeps the ending of each line of a file that mixes them', () => {
	const text = file(section(2, 'A', 'a'), 'See [#a].')
		.replace(/\n/g, '\r\n')
		.replace('# T\r\n', '# T\n')
	expect(renameInstructionId(text, 'a.md', 'a', 'b')).toEqual({
		status: 'rewritten',
		text: text.replace('id: a', 'id: b').replace('[#a]', '[#b]'),
	})
})
