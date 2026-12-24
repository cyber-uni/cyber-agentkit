import { describe, expect, it } from 'vitest'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { resolveInstructionEdges } from './resolve-edges.js'
import { covers, type DependencyLookup, sectionDependencies } from './section-dependencies.js'

const head = '<!-- ail 1.0 -->\n'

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

// only a section that declares a bold ID is a unit here: it owns its text, and is listed
const main = `<!-- ail 1.0; depends: #A1 -->
# Main

Root text.

## **A1** A
<!-- ail depends: #B1, other.md#X1 -->

Text of a.

### Inner
<!-- ail depends: plain.md -->

No bold ID here, so it is part of a.

## **B1** B
<!-- ail depends: #A1 -->

### **B2** Child

Text of child.

## **C1** C
<!-- ail depends: #B1/B2, https://example.com/doc, gone.md, #nope -->

## **D1** Alone
`

const files = {
	'main.md': main,
	'other.md': `${head}# Other\n\n## **X1** X\n<!-- ail depends: ref:guide#T1 -->\n\nText of x.\n\n## **Y1** Y\n`,
	'plain.md': '# Plain\n',
	'ref:guide': `${head}# Guide\n\n## **T1** Tone\n\nTone.\n`,
}

describe('section dependencies', () => {
	const { lookup, model } = models(files)
	const facts = sectionDependencies(model('main.md'), [model('other.md')], lookup)
	const of = (name: string) => facts.find((item) => item.name === name)

	it('E1: reads lists the edges a section declares, its subsections that are no unit included, in file order, and the file root holds the rest', () => {
		expect(facts.map((item) => item.name)).toEqual([
			'main.md',
			'main.md#A1',
			'main.md#B1',
			'main.md#B1/B2',
			'main.md#C1',
			'main.md#D1',
		])
		expect(of('main.md#A1')?.reads.map((read) => [read.target, read.leadsTo])).toEqual([
			['#B1', 'main.md#B1'],
			['other.md#X1', 'other.md#X1'],
			['plain.md', 'plain.md'],
		])
		expect(of('main.md')?.reads.map((read) => read.target)).toEqual(['#A1'])
		expect(of('main.md')?.section).toBeUndefined()
		expect(of('main.md#A1')?.section).toBe(1)
	})

	it('E2: reaches what the edges lead to through sections and files in turn, a section with its subtree, and ends on a cycle', () => {
		// a -> b (and b's subtree) -> a; a -> other.md#X1 -> ref:guide#T1; a -> plain.md.
		expect(of('main.md#A1')?.reaches).toEqual([
			'main.md#A1',
			'main.md#B1',
			'other.md#X1',
			'plain.md',
			'reference guide#T1',
		])
		// The cycle leads back to b itself, which is listed.
		expect(of('main.md#B1')?.reaches).toEqual([
			'main.md#A1',
			'main.md#B1',
			'other.md#X1',
			'plain.md',
			'reference guide#T1',
		])
	})

	it('E3: keeps an edge that does not resolve in reads, with its status and reason, and it leads nowhere', () => {
		const reads = of('main.md#C1')?.reads
		expect(reads?.map(({ target, status, reason, leadsTo }) => ({ target, status, reason, leadsTo }))).toEqual([
			{ target: '#B1/B2', status: 'resolved', reason: undefined, leadsTo: 'main.md#B1/B2' },
			{ target: 'https://example.com/doc', status: 'unchecked', reason: undefined, leadsTo: 'https://example.com/doc' },
			{ target: 'gone.md', status: 'unresolved', reason: 'missing-file', leadsTo: undefined },
			{ target: '#nope', status: 'unresolved', reason: 'missing-section', leadsTo: undefined },
		])
		expect(of('main.md#C1')?.reaches).toEqual(['https://example.com/doc', 'main.md#B1/B2'])
	})

	it('E4: depended on by lists the sections whose own edges lead to the section or a section above it', () => {
		expect(of('main.md#A1')?.dependedOnBy).toEqual(['main.md', 'main.md#B1'])
		// `#A1` leads to `b` and its whole subtree, so `b/child` is depended on by both a and c.
		expect(of('main.md#B1/B2')?.dependedOnBy).toEqual(['main.md#A1', 'main.md#C1'])
		expect(of('main.md#D1')?.dependedOnBy).toEqual([])
		expect(of('main.md#D1')?.reads).toEqual([])
	})

	it('E5: stale lists every section whose reach includes it, through other files too', () => {
		expect(of('main.md#B1/B2')?.stale).toEqual(['main.md', 'main.md#A1', 'main.md#B1', 'main.md#C1'])
		expect(of('main.md#D1')?.stale).toEqual([])
		const other = sectionDependencies(model('other.md'), [model('main.md')], lookup)
		expect(other.find((item) => item.name === 'other.md#X1')?.stale).toEqual(['main.md', 'main.md#A1', 'main.md#B1'])
		expect(other.find((item) => item.name === 'other.md#Y1')?.stale).toEqual([])
	})

	it('E6: names a section by its file and full id path, a reference as `reference <name>`, as skill test names inputs', () => {
		expect(of('main.md#B1/B2')?.name).toBe('main.md#B1/B2')
		expect(of('main.md#A1')?.reaches).toContain('reference guide#T1')
		expect(covers('main.md#B1', 'main.md#B1/B2')).toBe(true)
		expect(covers('main.md#B1', 'main.md#B11')).toBe(false)
		expect(covers('main.md', 'main.md#B1')).toBe(false)
	})

	it('E7: reads no file and gives the same answer each time', () => {
		expect(sectionDependencies(model('main.md'), [model('other.md')], lookup)).toEqual(facts)
	})

	it('E2: an edge to an opted-in file leads to its root: the edges of its root lead on, those of its sections do not', () => {
		const set = models({
			'a.md': `${head}# A\n\n## **U1** Uses\n<!-- ail depends: whole.md -->\n`,
			'whole.md':
				'<!-- ail 1.0; depends: deep.md -->\n# Whole\n\nRoot.\n\n## **S1** S\n<!-- ail depends: leaf.md -->\n\nS.\n',
			'deep.md': '# Deep\n',
			'leaf.md': '# Leaf\n',
		})
		const uses = sectionDependencies(set.model('a.md'), [], set.lookup).find((item) => item.name === 'a.md#U1')
		expect(uses?.reaches).toEqual(['deep.md', 'whole.md'])
		const s = sectionDependencies(set.model('whole.md'), [set.model('a.md')], set.lookup)
		// A change to the root of whole.md stales `U1`; a change to its section `S1` does not.
		expect(s.find((item) => item.name === 'whole.md')?.stale).toEqual(['a.md#U1'])
		expect(s.find((item) => item.name === 'whole.md#S1')?.stale).toEqual([])
	})

	it('E8: counts an edge to another name the file goes by, such as the reference it resolves to, as an edge to the file', () => {
		const set = models({
			'main.md': `${head}# Main\n\n## **U1** Uses\n<!-- ail depends: ref:guide#T1 -->\n`,
			'guide.default.md': `${head}# Guide\n\n## **T1** Tone\n\n### **T2** Inner\n\n## **O1** Other\n`,
			'ref:guide': `${head}# Guide\n\n## **T1** Tone\n\n### **T2** Inner\n\n## **O1** Other\n`,
		})
		const plain = sectionDependencies(set.model('guide.default.md'), [set.model('main.md')], set.lookup)
		expect(plain.find((item) => item.name === 'guide.default.md#T1')?.stale).toEqual([])
		const known = sectionDependencies(set.model('guide.default.md'), [set.model('main.md')], set.lookup, [
			'reference guide',
		])
		const of = (name: string) => known.find((item) => item.name === name)
		expect(of('guide.default.md#T1')?.dependedOnBy).toEqual(['main.md#U1'])
		expect(of('guide.default.md#T1/T2')?.stale).toEqual(['main.md#U1'])
		expect(of('guide.default.md#O1')?.stale).toEqual([])
	})

	it('E9: an edge to an entry reaches the entry and what its own edges reach, and stales its section by that entry only', () => {
		const set = models({
			'main.md': `${head}# Main\n\n## **U1** Uses\n<!-- ail depends: other.md#P1/A1/E1 -->\n\n## **W1** Whole\n<!-- ail depends: other.md#P1 -->\n`,
			'other.md': `${head}# Other\n\n## **P1** P\n\n### **A1** A\n\n**E1** Text.\n<!-- ail depends: #F1 -->\n\n**E2** More.\n<!-- ail depends: #N1 -->\n\n## **N1** Near\n\n## **F1** Far\n`,
		})
		const uses = sectionDependencies(set.model('main.md'), [set.model('other.md')], set.lookup).find(
			(item) => item.name === 'main.md#U1',
		)
		expect(uses?.reads.map((read) => [read.target, read.status, read.leadsTo])).toEqual([
			['other.md#P1/A1/E1', 'resolved', 'other.md#P1/A1/E1'],
		])
		expect(uses?.reaches).toEqual(['other.md#F1', 'other.md#P1/A1/E1'])
		const facts = sectionDependencies(set.model('other.md'), [set.model('main.md')], set.lookup)
		const of = (name: string) => facts.find((item) => item.name === `other.md#${name}`)
		expect(of('P1/A1')).toMatchObject({
			dependedOnBy: ['main.md#U1', 'main.md#W1'],
			stale: ['main.md#U1', 'main.md#W1'],
			staleByEntry: ['main.md#U1'],
		})
		expect(of('P1')).toMatchObject({ stale: ['main.md#W1'] })
		expect(of('P1')).not.toHaveProperty('staleByEntry')
		expect(of('F1')?.stale).toEqual(['main.md#U1'])
		expect(of('N1')?.stale).toEqual([])
	})
})
