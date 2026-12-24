import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { deleteInstructionId, deleteInstructionIdAcross } from './delete-instruction-id.js'
import { mergeInstructionSection } from './merge-instruction-section.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { renameInstructionId } from './rename-instruction-id.js'
import { splitInstructionSection } from './split-instruction-section.js'

const file = (...body: string[]) => `<!-- ail 1.0 -->\n# T\n\n${body.join('\n\n')}\n`
/** A heading, and the comment under it. A heading's anchor is its id, so most need none. */
const section = (level: number, heading: string, keys?: string) =>
	`${'#'.repeat(level)} ${heading}${keys === undefined ? '' : `\n<!-- ail ${keys} -->`}`

/** The rewritten text, once the check finds nothing wrong with it; else what the change answered. */
function sound(rewrite: { status: string; text?: string } | undefined, path = 'a.md') {
	if (rewrite?.text === undefined) return rewrite
	expect(checkInstructionFile(rewrite.text, path)).toMatchObject({ failing: [] })
	return rewrite.text
}

describe('an id with a namespace', () => {
	const agents = 'AGENTS.md'
	const text = file(
		section(2, 'P', 'plugin: plug:foo'),
		section(2, 'q'),
		section(3, 'foo'),
		'See [#plug:foo] [#q/foo].',
	)

	it('is renamed and deleted itself, not a later section with the same id', () => {
		expect(sound(renameInstructionId(text, agents, 'plug:foo', 'bar'), agents)).toBe(
			text.replaceAll('plug:foo', 'plug:bar'),
		)
		const unused = text.replace('[#plug:foo] ', '')
		expect(sound(deleteInstructionId(unused, agents, 'plug:foo'), agents)).toBe(
			unused.replace('<!-- ail plugin: plug:foo -->', ''),
		)
	})

	it('keeps its claim, and so its address, wherever it goes', () => {
		for (const destination of ['q', undefined])
			expect(sound(moveInstructionSection(text, agents, 'plug:foo', destination), agents)).toContain('See [#plug:foo]')
	})
})

describe('a delete', () => {
	it('is refused while an address goes through the id', () => {
		const text = file(section(2, '**A1** A'), section(3, '**B1** B'), 'See [#A1/B1].')
		expect(deleteInstructionId(text, 'a.md', 'A1')).toMatchObject({ dependents: [{ target: '#A1/B1' }] })
		expect(sound(deleteInstructionId(text.replace('#A1/B1', '#B1'), 'a.md', 'A1'))).toContain('See [#B1]')
		const other = { path: 'o.md', text: file('[a.md#A1/B1]') }
		expect(deleteInstructionIdAcross(text.replace('#A1/B1', '#B1'), 'a.md', 'A1', [other])).toMatchObject({
			dependents: [{ target: 'a.md#A1/B1', file: 'o.md' }],
		})
	})

	it('leaves a section under it where it is, so it repeats no id', () => {
		const text = file(section(2, '**X1** X'), section(2, '**B1** B'), section(3, '**X1** X'))
		expect(sound(deleteInstructionId(text, 'a.md', 'B1'))).toBe(text.replace('**B1** ', ''))
	})
})

describe('a move', () => {
	it('is refused when a use would name another declaration', () => {
		// with no title, `foo/bar` is the whole id path of what moves under `Foo`
		const text = `<!-- ail 1.0 -->\n\n${[
			section(2, 'P', 'plugin: plug:foo'),
			section(3, 'Bar'),
			section(2, 'Foo'),
			section(2, 'Z'),
			section(3, 'Bar'),
			'See [#foo/bar].',
		].join('\n\n')}\n`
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
				return [section(2, outer), section(3, inner), section(4, 'x')]
			}),
			section(2, 'r'),
			section(3, 's'),
			'[#a/x] [#s/x]',
		)
		expect(moveInstructionSection(text, 'a.md', 'c/a/x', 'r/s')).toMatchObject({ status: 'ambiguous' })
	})

	it('is refused when the destination has an entry with the id', () => {
		const text = file(section(2, 'B'), '**X1** Text', section(2, 'C'), section(3, '**X1** X'))
		expect(moveInstructionSection(text, 'a.md', 'c/X1', 'b')).toEqual({ status: 'duplicate-id' })
	})

	it('shifts underlined headings, and no line of a code block', () => {
		const fence = '````\n```\n# x\n````'
		const text = file(
			'A\n=\n<!-- ail from: a -->',
			'Child\n-----\n<!-- ail from: child -->',
			fence,
			section(2, 'C'),
			section(1, 'B'),
			'[#a/child] [#a/c]',
		)
		const moved = sound(moveInstructionSection(text, 'a.md', 'a', 'b'))
		expect(moved).toContain('\nA\n-\n<!-- ail from: a -->')
		expect(moved).toContain('\n### Child\n<!-- ail from: child -->')
		expect(moved).toContain(fence)
		expect(moved).toContain('[#b/a/child] [#b/a/c]')
	})

	it('leaves a managed region at the end of the file alone', () => {
		const region = '<!-- tool:begin -->\ntext\n<!-- tool:end -->\n'
		const text = `${file(section(2, 'x'), 'x text', section(2, 'b'), 'b text')}\n${region}`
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
	it('names an underlined heading by its text, or by a bold ID put in front of it', () => {
		const text = file('S\n=', 'Conf\n----', 'text')
		const split = (nextId: string) =>
			sound(splitInstructionSection(text, 'a.md', 's', { at: 'Conf', nextId, edges: {} }))
		expect(split('conf')).toContain('\nConf\n====\n')
		expect(split('C1')).toContain('\n**C1** Conf\n====\n')
	})

	it('lists each use with no part, and takes one by its section or by its line', () => {
		const text = file(section(2, 's'), section(3, 'k'), section(2, 'z'), '- **R1** see [#s]', '[#s]')
		const split = (edges: Record<string, string>) =>
			splitInstructionSection(text, 'a.md', 's', { at: 'k', nextId: 'k', edges })
		expect(split({ 'line:12': 'k' })).toEqual({
			status: 'missing-edge',
			uses: [{ target: '#s', line: 10, mention: true, section: 3, entry: 0 }],
		})
		expect(sound(split({ z: 'k' }))).toContain('see [#k]\n\n[#k]')
		expect(sound(split({ z: 'k', 'line:12': 's' }))).toContain('see [#k]\n\n[#s]')
	})

	it('follows what the raised headings after the new part hold', () => {
		const text = file(section(2, 's'), section(3, 'k'), section(3, 'n'), '- **R3** three', 'See [#s/n/R3].')
		expect(sound(splitInstructionSection(text, 'a.md', 's', { at: 'k', nextId: 'k', edges: {} }))).toContain(
			'See [#n/R3].',
		)
	})

	it('is refused at a heading a later one of the section is above', () => {
		const text = file(section(3, 's'), section(4, 'm'), section(5, 'k'), section(4, 'n'), '[#s/n]')
		expect(splitInstructionSection(text, 'a.md', 's', { at: 'k', nextId: 'k', edges: {} })).toEqual({
			status: 'invalid-split-point',
		})
	})
})

it('renames to an id another parent already uses', () => {
	const text = file(section(2, 'a'), section(3, 'links'), section(2, 'b'), section(3, 'refs'), '[#a/links]')
	expect(sound(renameInstructionId(text, 'a.md', 'a/links', 'refs'))).toContain('[#a/refs]')
	expect(renameInstructionId(text.replace('#a/links', '#links'), 'a.md', 'a/links', 'refs')).toMatchObject({
		status: 'ambiguous',
	})
})

it('keeps the ending of each line of a file that mixes them', () => {
	const text = file(section(2, 'a'), 'See [#a].').replace(/\n/g, '\r\n').replace('# T\r\n', '# T\n')
	expect(renameInstructionId(text, 'a.md', 'a', 'b')).toEqual({
		status: 'rewritten',
		text: text.replace('## a', '## b').replace('[#a]', '[#b]'),
	})
})
