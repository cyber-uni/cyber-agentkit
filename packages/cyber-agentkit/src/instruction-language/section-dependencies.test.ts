import { describe, expect, it } from 'vitest'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { resolveInstructionEdges } from './resolve-edges.js'
import { covers, type DependencyLookup, sectionDependencies } from './section-dependencies.js'

const head = '<!-- instruction-lang: 1.0 -->\n'

/** The files by path, each read and resolved against the others; `ref:<name>` keys are named references. */
function models(files: Record<string, string>) {
	const parsed = (key: string) => {
		const text = files[key]
		return text === undefined ? undefined : parseInstructionFile(text, key)
	}
	const lookup: DependencyLookup = (key) => {
		const found = parsed(key)
		return (
			found &&
			resolveInstructionEdges(
				found,
				(target) => (files[target] === undefined ? undefined : { model: parsed(target) }),
				(name) => (files[`ref:${name}`] === undefined ? undefined : { model: parsed(`ref:${name}`) }),
			)
		)
	}
	return { lookup, model: (key: string) => lookup(key) as InstructionModel }
}

const main = `<!-- instruction-lang: 1.0; depends: #a -->
# Main

Root text.

## A
<!-- id: a; depends: #b, other.md#x -->

Text of a.

### Inner
<!-- depends: plain.md -->

No id here, so it is part of a.

## B
<!-- id: b; depends: #a -->

### Child
<!-- id: child -->

Text of child.

## C
<!-- id: c; depends: #b/child, https://example.com/doc, gone.md, #nope -->

## Alone
<!-- id: alone -->
`

const files = {
	'main.md': main,
	'other.md': `${head}# Other\n\n## X\n<!-- id: x; depends: ref:guide#tone -->\n\nText of x.\n\n## Y\n<!-- id: y -->\n`,
	'plain.md': '# Plain\n',
	'ref:guide': `${head}# Guide\n\n## Tone\n<!-- id: tone -->\n\nTone.\n`,
}

describe('section dependencies', () => {
	const { lookup, model } = models(files)
	const facts = sectionDependencies(model('main.md'), [model('other.md')], lookup)
	const of = (name: string) => facts.find((item) => item.name === name)

	it('E1: reads lists the edges a section declares, its subsections without an id included, in file order, and the file root holds the rest', () => {
		expect(facts.map((item) => item.name)).toEqual([
			'main.md',
			'main.md#a',
			'main.md#b',
			'main.md#b/child',
			'main.md#c',
			'main.md#alone',
		])
		expect(of('main.md#a')?.reads.map((read) => [read.target, read.leadsTo])).toEqual([
			['#b', 'main.md#b'],
			['other.md#x', 'other.md#x'],
			['plain.md', 'plain.md'],
		])
		expect(of('main.md')?.reads.map((read) => read.target)).toEqual(['#a'])
		expect(of('main.md')?.section).toBeUndefined()
		expect(of('main.md#a')?.section).toBe(1)
	})

	it('E2: reaches what the edges lead to through sections and files in turn, a section with its subtree, and ends on a cycle', () => {
		// a -> b (and b's subtree) -> a; a -> other.md#x -> ref:guide#tone; a -> plain.md.
		expect(of('main.md#a')?.reaches).toEqual([
			'main.md#a',
			'main.md#b',
			'other.md#x',
			'plain.md',
			'reference guide#tone',
		])
		// The cycle leads back to b itself, which is listed.
		expect(of('main.md#b')?.reaches).toEqual([
			'main.md#a',
			'main.md#b',
			'other.md#x',
			'plain.md',
			'reference guide#tone',
		])
	})

	it('E3: keeps an edge that does not resolve in reads, with its status and reason, and it leads nowhere', () => {
		const reads = of('main.md#c')?.reads
		expect(reads?.map(({ target, status, reason, leadsTo }) => ({ target, status, reason, leadsTo }))).toEqual([
			{ target: '#b/child', status: 'resolved', reason: undefined, leadsTo: 'main.md#b/child' },
			{ target: 'https://example.com/doc', status: 'unchecked', reason: undefined, leadsTo: 'https://example.com/doc' },
			{ target: 'gone.md', status: 'unresolved', reason: 'missing-file', leadsTo: undefined },
			{ target: '#nope', status: 'unresolved', reason: 'missing-section', leadsTo: undefined },
		])
		expect(of('main.md#c')?.reaches).toEqual(['https://example.com/doc', 'main.md#b/child'])
	})

	it('E4: depended on by lists the sections whose own edges lead to the section or a section above it', () => {
		expect(of('main.md#a')?.dependedOnBy).toEqual(['main.md', 'main.md#b'])
		// `#a` leads to `b` and its whole subtree, so `b/child` is depended on by both a and c.
		expect(of('main.md#b/child')?.dependedOnBy).toEqual(['main.md#a', 'main.md#c'])
		expect(of('main.md#alone')?.dependedOnBy).toEqual([])
		expect(of('main.md#alone')?.reads).toEqual([])
	})

	it('E5: stale lists every section whose reach includes it, through other files too', () => {
		expect(of('main.md#b/child')?.stale).toEqual(['main.md', 'main.md#a', 'main.md#b', 'main.md#c'])
		expect(of('main.md#alone')?.stale).toEqual([])
		const other = sectionDependencies(model('other.md'), [model('main.md')], lookup)
		expect(other.find((item) => item.name === 'other.md#x')?.stale).toEqual(['main.md', 'main.md#a', 'main.md#b'])
		expect(other.find((item) => item.name === 'other.md#y')?.stale).toEqual([])
	})

	it('E6: names a section by its file and full id path, a reference as `reference <name>`, as skill test names inputs', () => {
		expect(of('main.md#b/child')?.name).toBe('main.md#b/child')
		expect(of('main.md#a')?.reaches).toContain('reference guide#tone')
		expect(covers('main.md#b', 'main.md#b/child')).toBe(true)
		expect(covers('main.md#b', 'main.md#bb')).toBe(false)
		expect(covers('main.md', 'main.md#b')).toBe(false)
	})

	it('E7: reads no file and gives the same answer each time', () => {
		expect(sectionDependencies(model('main.md'), [model('other.md')], lookup)).toEqual(facts)
	})
})
