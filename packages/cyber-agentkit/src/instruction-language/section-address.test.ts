import { expect, it } from 'vitest'
import { addressPattern, matchSection } from './section-address.js'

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

it('E3: sections with no id never match, and one id path is one section', () => {
	expect(matchSection([{}, {}], 'a')).toEqual({ status: 'none' })
	expect(matchSection([{ idPath: 'a/x' }, { idPath: 'a/x' }], 'x')).toEqual({ status: 'found', index: 0 })
})

it('E4: an address is names joined by `/`, with no empty or invalid segment', () => {
	for (const ok of ['a', 'a/b', 'a-1/b2/c']) expect(addressPattern.test(ok)).toBe(true)
	for (const bad of ['', 'a//b', '/a', 'a/', '1a', 'a/1b', 'a b', 'a_b']) expect(addressPattern.test(bad)).toBe(false)
})
