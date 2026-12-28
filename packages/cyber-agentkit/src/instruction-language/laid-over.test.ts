import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const comment = (list: string, rest = '') =>
	`<!-- ail 1.0; imports.base: ref:acme/x; imports.house: ref:house/x; extends: ${list} -->\n\n# T\n${rest}`
const front = (list: string) =>
	`---\nmetadata:\n  ail: "1.0"\n  ail.imports.base: ref:acme/x\n  ail.imports.house: ref:house/x\n  ail.extends: ${list}\n---\n\n# T\n`
const read = (text: string) => parseInstructionFile(text, 'x.md')!
const listed = (text: string) =>
	read(text)
		.edges.filter(({ relation }) => relation === 'extends')
		.map(({ target, reference, id, calls, section, entry, range }) => ({
			target,
			written: range && text.slice(range.start, range.end),
			reference,
			...(id === undefined ? {} : { id }),
			...(calls === undefined ? {} : { calls }),
			whole: section === undefined && entry === undefined,
		}))
const check = (text: string) => {
	const checked = checkInstructionFile(text, 'x.md')
	if (!checked.optedIn) throw new Error('not opted in')
	const codes = (list: { code: string }[]) => list.map(({ code }) => code)
	return { failing: codes(checked.failing), warnings: codes(checked.warnings), checked }
}

describe('the list of files a file is laid over (instruction-model R67, R69)', () => {
	const calls = 'base, [combine, [no-base, house]], [replace, house#checklist, ref:team/y#rollback]'
	it.each([
		['the opt-in comment', comment(calls)],
		['a string in front matter', front(`"${calls}"`)],
		['a list in front matter', front(`[${calls}]`)],
		[
			'a list with an item a line',
			front('\n    - base\n    - [combine, [no-base, house]]\n    - "[replace, house#checklist, ref:team/y#rollback]"'),
		],
	])('E71, R67, R69: %s gives the items in order, each an edge of the whole file', (_, text) => {
		expect(listed(text)).toEqual([
			{ target: 'base', written: 'base', reference: 'acme/x', whole: true },
			{ target: 'house', written: 'house', reference: 'house/x', calls: ['combine', 'no-base'], whole: true },
			{
				target: 'house#checklist',
				written: 'house#checklist',
				reference: 'house/x',
				id: 'checklist',
				calls: ['replace'],
				whole: true,
			},
			{
				target: 'ref:team/y#rollback',
				written: 'ref:team/y#rollback',
				reference: 'team/y',
				id: 'rollback',
				calls: ['replace'],
				whole: true,
			},
		])
	})
	it('E71, R67: an import alone lays the file over nothing', () => {
		expect(listed('<!-- ail 1.0; imports.base: ref:acme/x -->\n\n# T\n')).toEqual([])
	})
	it('E71, R69: front matter given from outside the text gives the same list, with no place', () => {
		const metadata = { ail: '1.0', 'ail.imports.base': 'ref:acme/x', 'ail.extends': ['base', ['no-base', 'ref:b/x']] }
		const { edges } = parseInstructionFile('# T\n', 'x.md', { metadata })!
		expect(edges.map(({ target, calls, range }) => [target, calls, range])).toEqual([
			['base', undefined, undefined],
			['ref:b/x', ['no-base'], undefined],
		])
	})
	it('format keeps the list as written', () => {
		const text = comment('base, [combine, house]')
		expect(formatInstructionFile(text, 'x.md')).toEqual({ status: 'canonical', text })
	})
})

describe('calls and repeats of the list (instruction-check R49, R51)', () => {
	it.each([
		['the same item twice', 'base, house, base'],
		['a whole file and then a section of it', 'base, base#a'],
		['a section and then the whole file', 'base#a, base'],
		['in two calls, by two names', '[combine, base], [patch, ref:acme/x]'],
	])('E32, R49: %s fails', (_, list) => {
		expect(check(comment(list)).failing).toEqual(['repeated-extends'])
	})
	it('E32, R49: two sections of one file do not', () => {
		expect(check(comment('base#a, base#b'))).toMatchObject({ failing: [], warnings: [] })
	})
	it.each([
		['no known function', '[combin, house]', ['house'], [undefined]],
		['no function at all', '[[combine, house], base]', ['house', 'base'], [['combine'], undefined]],
		['no target', 'base, [combine]', ['base'], [undefined]],
		['a merge operation around another', '[combine, [replace, house]]', ['house'], [['combine', 'replace']]],
	])('E32, R51, R68: a call with %s fails, and its targets stay', (_, list, targets, calls) => {
		expect(check(comment(list)).failing).toEqual(['invalid-extends-call'])
		const { edges } = read(comment(list))
		expect(edges.map(({ target }) => target)).toEqual(targets)
		expect(edges.map((edge) => edge.calls)).toEqual(calls)
	})
	it('a lone call that misses its second pair of brackets says so', () => {
		const lookup = () => undefined
		const checked = checkInstructionFile(front('[combine, house]'), 'x.md', lookup)
		expect(checked).toMatchObject({ failing: [{ code: 'unresolved-edge' }] })
		expect(checked.optedIn && checked.failing[0]?.message).toContain('`[[combine, house]]`')
	})
	it('a list anywhere but in the opt-in is a key with no effect', () => {
		expect(check(`${comment('base')}\n<!-- ail extends: house -->\n`)).toMatchObject({ warnings: ['unplaced-key'] })
	})
})

describe('remove and over (instruction-model R68, instruction-check R50)', () => {
	const file = (rest: string) => `<!-- ail 1.0 -->\n\n## Release\n\n${rest}`
	it('E72, R68: the model gives what a section removes and what each was written over, and no edge or key', () => {
		const model = read(
			file(
				'<!-- ail remove: #R2, #{R4..R5}; over: 00000002, 00000004, 00000005 -->\n\n- **R3** Never.\n  <!-- ail over: 451ae26a -->\n',
			),
		)
		expect(model.sections[0]?.removes?.map(({ id, over, written }) => [id, over, written])).toEqual([
			['R2', '00000002', 'address'],
			['R4', '00000004', 'range'],
			['R5', '00000005', 'range'],
		])
		expect(model.entries?.[0]).toMatchObject({ id: 'R3', over: '451ae26a' })
		expect([model.edges, model.keys, model.problems]).toEqual([[], [], []])
	})
	it('E32, R50: an id `remove` names is not looked for in the file', () => {
		expect(check(file('<!-- ail remove: #R9 -->\n'))).toMatchObject({ failing: [], warnings: [] })
	})
	it('E72, R68: an address through the section it stands in is the same id', () => {
		expect(read(file('<!-- ail remove: #release/R2 -->\n')).sections[0]?.removes?.[0]?.id).toBe('R2')
	})
	it.each([
		['remove on a statement', '- **R1** a\n  <!-- ail remove: #R2 -->\n'],
		['remove through another file', '<!-- ail remove: base#R2 -->\n'],
		['remove of a section', '<!-- ail remove: #checklist -->\n'],
		['remove through another section', '<!-- ail remove: #other/R2 -->\n'],
		['over with no remove under a heading', '<!-- ail over: 451ae26a -->\n'],
		['fewer over values than removed ids', '<!-- ail remove: #{R1, R2}; over: 451ae26a -->\n'],
		['over on text with no id', 'Text.\n<!-- ail over: 451ae26a -->\n'],
		['over that is no fingerprint', '- **R1** a\n  <!-- ail over: soon -->\n'],
		['two over values on one statement', '- **R1** a\n  <!-- ail over: 451ae26a, 451ae26b -->\n'],
	])('E72, R68: %s is a problem, a warning of the check', (_, rest) => {
		expect(check(file(rest))).toMatchObject({ failing: [], warnings: ['unusable-override'] })
	})
	it('E72, R68: each in the opt-in comment is a problem too', () => {
		expect(check('<!-- ail 1.0; remove: #R1 -->\n\n# T\n').warnings).toEqual(['unusable-override'])
	})
	it('a statement holds a seal of its own words beside what it was written over', () => {
		const model = read(file('- **R3** Never.\n  <!-- ail seal: 11111111; over: 451ae26a -->\n'))
		expect(model.entries?.[0]).toMatchObject({ seal: '11111111', over: '451ae26a' })
	})
})
