import { expect, it } from 'vitest'
import type { InstructionModel } from './instruction-model.js'
import {
	addressMatcher,
	addressPattern,
	differByNamespace,
	formatAddress,
	formatEntryId,
	formatNamespace,
	matchAddress,
	matchSection,
	parseAddress,
	parseEntryId,
	parseNamespace,
} from './section-address.js'

const sections = [
	{ idPath: 'a' },
	{ idPath: 'a/references' },
	{},
	{ idPath: 'b' },
	{ idPath: 'b/references' },
	{ idPath: 'references' },
]

it('E1: an address matches the id path that equals it or ends with it at a `/`', () => {
	expect(matchSection(sections, 'a')).toEqual({ status: 'found', index: 0 })
	expect(matchSection(sections, 'b/references')).toEqual({ status: 'found', index: 4 })
	expect(matchSection(sections, 'ferences')).toEqual({ status: 'none' })
	expect(matchSection(sections, 'x/a')).toEqual({ status: 'none' })
})

it('E2: an address that matches more than one section is ambiguous, with each full id path in file order', () => {
	expect(matchSection(sections, 'references')).toEqual({
		status: 'ambiguous',
		paths: ['a/references', 'b/references', 'references'],
	})
})

it('E3: sections with no id never match, and two sections of one id path are ambiguous', () => {
	expect(matchSection([{}, {}], 'a')).toEqual({ status: 'none' })
	expect(matchSection([{ idPath: 'a/x' }, { idPath: 'a/x' }], 'x')).toEqual({
		status: 'ambiguous',
		paths: ['a/x', 'a/x'],
	})
})

it('E4b: an address reads as a namespace, name segments, and a final entry id', () => {
	expect(parseAddress('impl-notes/UC7.1')).toEqual({
		names: ['impl-notes'],
		id: 'UC7.1',
		entryId: { segments: ['UC7', '1'] },
		identifier: true,
		parsedIdentifier: { letters: 'UC', number: '7', segments: ['1'] },
	})
	expect(parseAddress('plug:commits/references')).toEqual({
		namespace: 'plug',
		namespaceParts: { segments: ['plug'] },
		names: ['commits'],
		id: 'references',
		entryId: { segments: ['references'] },
		identifier: false,
	})
	expect(parseAddress('acme.tools:a/UC7.1')?.namespaceParts).toEqual({ segments: ['acme', 'tools'] })
	expect(parseNamespace('a_b-c')).toEqual({ segments: ['a_b-c'] })
	expect(formatNamespace({ segments: ['acme', 'tools'] })).toBe('acme.tools')
	for (const namespace of ['', 'a..b', '.a', 'a.', 'a:b', 'a/b']) expect(parseNamespace(namespace)).toBeUndefined()
	expect(parseAddress('setup')).toEqual({
		names: [],
		id: 'setup',
		entryId: { segments: ['setup'] },
		identifier: false,
	})
	expect(parseEntryId('impl-notes')).toEqual({ segments: ['impl-notes'] })
	expect(parseEntryId('a.b-c')).toEqual({ segments: ['a', 'b-c'] })
	expect(formatEntryId({ segments: ['UC7', '1'] })).toBe('UC7.1')
	for (const id of ['7.1', 'UC.', 'a..b', '.UC']) expect(parseEntryId(id)).toBeUndefined()
	expect(parseAddress('UC7.1/a')).toMatchObject({ names: ['UC7.1'], id: 'a', identifier: false })
	expect(parseAddress('a//b')).toBeUndefined()
	for (const address of ['a', 'a/b', 'UC3.2/R1', 'plug:a/b', 'acme.tools:a/UC7.1', 'R5']) {
		expect(formatAddress(parseAddress(address) as NonNullable<ReturnType<typeof parseAddress>>)).toBe(address)
	}
})

it('E4: an address is names joined by `/`, with no empty or invalid segment', () => {
	for (const ok of ['a', 'a/b', 'a-1/b2/c', '1a', 'a/1b', 'a_b', 'café']) expect(addressPattern.test(ok)).toBe(true)
	for (const bad of ['', 'a//b', '/a', 'a/', '123', 'a/12', 'a b']) expect(addressPattern.test(bad)).toBe(false)
})

it('E5: an address may leave out the namespace of the first id, and one that carries it matches that section alone', () => {
	const namespaced = [
		{ idPath: 'a:delegation' },
		{ idPath: 'a:delegation/rules' },
		{ idPath: 'b:delegation' },
		{ idPath: 'owned' },
	]
	expect(matchSection(namespaced, 'a:delegation')).toEqual({ status: 'found', index: 0 })
	expect(matchSection(namespaced, 'delegation/rules')).toEqual({ status: 'found', index: 1 })
	expect(matchSection(namespaced, 'rules')).toEqual({ status: 'found', index: 1 })
	expect(matchSection(namespaced, 'owned')).toEqual({ status: 'found', index: 3 })
	expect(matchSection(namespaced, 'delegation')).toEqual({
		status: 'ambiguous',
		paths: ['a:delegation', 'b:delegation'],
	})
	expect(matchSection(namespaced, 'c:delegation')).toEqual({ status: 'none' })
})

it('E6: an address may carry a namespace on its first name only', () => {
	expect(addressPattern.test('plug:a')).toBe(true)
	expect(addressPattern.test('plug:a/b')).toBe(true)
	expect(addressPattern.test('a/plug:b')).toBe(false)
	expect(addressPattern.test('plug:')).toBe(false)
	expect(addressPattern.test('a:b:c')).toBe(false)
})

it('E9: a namespace is a plugin name, so it may hold digits, `_`, and `.` between parts (E-CODEX-P8)', () => {
	for (const ok of ['my_plugin:a', 'acme.tools:a', '2fa:a', 'acme.tools:a/b'])
		expect(addressPattern.test(ok)).toBe(true)
	for (const bad of ['.a:b', 'a..b:c', 'a.:b', 'a b:c']) expect(addressPattern.test(bad)).toBe(false)
	const sections = [{ idPath: 'acme.tools:delegation' }, { idPath: 'my_plugin:delegation/rules' }]
	expect(matchSection(sections, 'delegation')).toEqual({ status: 'found', index: 0 })
	expect(matchSection(sections, 'my_plugin:delegation/rules')).toEqual({ status: 'found', index: 1 })
	expect(differByNamespace(['acme.tools:d', '2fa:d'])).toBe(true)
})

it('E7: an exact match wins among sections that differ only by namespace, and nesting stays ambiguous', () => {
	const own = [{ idPath: 'a:delegation' }, { idPath: 'b:delegation' }, { idPath: 'delegation' }]
	expect(matchSection(own, 'delegation')).toEqual({ status: 'found', index: 2 })
	expect(matchSection(own, 'a:delegation')).toEqual({ status: 'found', index: 0 })
	expect(matchSection([{ idPath: 'b' }, { idPath: 'a/b' }], 'b')).toEqual({ status: 'ambiguous', paths: ['b', 'a/b'] })
	expect(matchSection([{ idPath: 'p:b' }, { idPath: 'b' }, { idPath: 'a/b' }], 'b')).toEqual({
		status: 'ambiguous',
		paths: ['p:b', 'b', 'a/b'],
	})
})

it('E8: paths that differ only by namespace are told apart from paths that differ otherwise', () => {
	expect(differByNamespace(['a:d', 'b:d'])).toBe(true)
	expect(differByNamespace(['a:d', 'd'])).toBe(true)
	expect(differByNamespace(['a/refs', 'b/refs'])).toBe(false)
	expect(differByNamespace(['one', 'two'])).toBe(false)
})

it('E10: the last name of an address may be an entry id, which holds `.`, and entries match with sections by id path', () => {
	expect(addressPattern.test('a/UC7.1')).toBe(true)
	expect('UC7.1').toMatch(addressPattern)
	expect(addressPattern.test('plug:a/UC7.1')).toBe(true)
	// a heading's bold label may hold a `.` too, so an address may pass through one
	expect('UC3.2/R1').toMatch(addressPattern)
	expect(addressPattern.test('a/UC7.1/b')).toBe(true)
	expect(addressPattern.test('a./b')).toBe(false)
	expect(addressPattern.test('a/.x')).toBe(false)
	const items = [{ idPath: 'a' }, { idPath: 'a/UC7.1' }, { idPath: 'b' }, { idPath: 'b/UC7.1' }, { idPath: 'UC1' }]
	expect(matchSection(items, 'a/UC7.1')).toEqual({ status: 'found', index: 1 })
	expect(matchSection(items, 'UC1')).toEqual({ status: 'found', index: 4 })
	expect(matchSection(items, 'UC7.1')).toEqual({ status: 'ambiguous', paths: ['a/UC7.1', 'b/UC7.1'] })
})

it('E11: one matcher names a section or an entry, and is ambiguous when both match (R57, instruction-model#UC9.7)', () => {
	const model = {
		sections: [{ idPath: 'x' }, { idPath: 'a' }],
		entries: [{ idPath: 'a/x' }, { idPath: 'a/UC7.1' }],
	} as unknown as Pick<InstructionModel, 'sections' | 'entries'>
	expect(matchAddress(model, 'a')).toEqual({ status: 'found', kind: 'section', index: 1 })
	expect(matchAddress(model, 'UC7.1')).toEqual({ status: 'found', kind: 'entry', index: 1 })
	expect(matchAddress(model, 'x')).toEqual({ status: 'ambiguous', paths: ['x', 'a/x'] })
	expect(matchAddress(model, 'a/x')).toEqual({ status: 'found', kind: 'entry', index: 0 })
	expect(matchAddress(model, 'nope')).toEqual({ status: 'none' })
	expect(matchAddress({ sections: model.sections }, 'x')).toEqual({ status: 'found', kind: 'section', index: 0 })
})

it('E11: a matcher for many addresses of one model answers what matching among all its items does', () => {
	const model = {
		sections: [
			{ idPath: 't', level: 1 },
			{ idPath: 't/a', anchorPath: 't/first' },
			{ idPath: 'p.q:a', anchorPath: 't/a' },
			{ idPath: 'p.q:a/b', anchorPath: 't/a/b' },
			{},
			{ idPath: 't/a/b' },
		],
		entries: [{ idPath: 't/a/R1' }, { idPath: 'p.q:a/R1' }, {}, { idPath: 't/a/b/R1.1' }],
	}
	const all = [...model.sections, ...model.entries]
	const match = addressMatcher(model)
	const kinds = new Set<string>()
	for (const address of 't a b first t/a t/first p.q:a a/b p.q:a/b R1 a/R1 t/a/R1 p.q:a/R1 R1.1 b/R1.1 q:a c 1'.split(
		' ',
	)) {
		const found = matchSection(all, address)
		kinds.add(found.status)
		const at = found.status === 'found' ? found.index - model.sections.length : 0
		expect(match(address), address).toEqual(
			found.status !== 'found'
				? found
				: at < 0
					? { status: 'found', kind: 'section', index: found.index }
					: { status: 'found', kind: 'entry', index: at },
		)
	}
	expect(kinds.size).toBe(3)
})
