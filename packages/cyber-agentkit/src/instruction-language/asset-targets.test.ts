import { describe, expect, it } from 'vitest'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { parseInstructionTree } from './parse-instruction-tree.js'
import { resolveInstructionEdges } from './resolve-edges.js'
import { sectionDependencies } from './section-dependencies.js'

const parse = (text: string) => parseInstructionFile(text, 'x.md') as InstructionModel
const codes = (model: InstructionModel) => model.problems.map(({ code }) => code)
const asked: string[] = []
const held = (name: string) => {
	asked.push(name)
	return name === 'issue-template.md'
}
const check = (text: string) => resolveInstructionEdges(parse(text), undefined, undefined, held)

describe('asset targets (instruction-model/imports R9)', () => {
	it('E9: warns of nothing and lists an asset a short key names', () => {
		const model = parse('<!-- ail 1.0; imports.t: asset:issue-template.md -->\n# T\n')
		expect(codes(model)).toEqual([])
		expect(model.declarations).toMatchObject([{ parsed: { kind: 'asset', name: 'issue-template.md' } }])
	})

	it('E7: resolves a dependency that names an asset, directly or by a key', () => {
		asked.length = 0
		const model = check(
			'<!-- ail 1.0; imports.t: asset:issue-template.md; depends: asset:issue-template.md, t -->\n# T\n',
		)
		expect(codes(model)).toEqual([])
		expect(model.edges).toMatchObject([
			{ target: 'asset:issue-template.md', parsed: { kind: 'asset' }, status: 'resolved' },
			{ target: 't', standsFor: 'asset:issue-template.md', parsed: { kind: 'asset' }, status: 'resolved' },
		])
		// The declaration and each of the two edges ask.
		expect(asked).toEqual(Array(3).fill('issue-template.md'))
	})

	it('E7: leaves it unchecked without a lookup of assets', () => {
		const model = parse('<!-- ail 1.0; depends: asset:gone.md -->\n# T\n')
		expect([codes(model), model.edges[0]?.status]).toEqual([[], 'unchecked'])
	})

	it('E7: fails a dependency on an asset that is not there', () => {
		const model = check('<!-- ail 1.0; depends: asset:gone.md -->\n# T\n')
		expect(codes(model)).toEqual(['unresolved-edge'])
		expect(model.problems[0]).toMatchObject({ reason: 'missing-reference', message: expect.stringContaining('asset') })
	})

	it('E8: fails a declared asset that is not there, used or not, as it does a declared file', () => {
		for (const kind of ['imports', 'implements']) {
			const model = check(`<!-- ail 1.0; ${kind}.g: asset:gone.md -->\n# T\n`)
			expect(codes(model)).toEqual(['missing-declared-file'])
			expect(model.problems[0]?.message).toBe(
				'the short key `g` stands for `asset:gone.md`, an asset that is not there, or that more than one plugin holds',
			)
			expect(model.declarations?.[0]).toMatchObject({ status: 'unresolved', reason: 'missing-reference' })
		}
		const held = check('<!-- ail 1.0; imports.t: asset:issue-template.md -->\n# T\n')
		expect([codes(held), held.declarations?.[0]?.status]).toEqual([[], 'resolved'])
		// Used too, it is reported as a declared file that is not there is: once for the key, and once for the use.
		const used = check('<!-- ail 1.0; imports.g: asset:gone.md; depends: g -->\n# T\n')
		expect(codes(used)).toEqual(['missing-declared-file', 'unresolved-edge'])
		const path = resolveInstructionEdges(
			parse('<!-- ail 1.0; imports.g: gone.md; depends: g -->\n# T\n'),
			() => undefined,
		)
		expect(codes(path)).toEqual(codes(used))
	})

	it('E7: fails a dependency that puts an address on an asset', () => {
		for (const target of ['asset:issue-template.md#R1', 't#R1', 'asset:issue-template.md#', 't#{R1, R2}']) {
			const text = `<!-- ail 1.0; imports.t: asset:issue-template.md; depends: ${target} -->\n# T\n`
			const model = parse(text)
			expect([target, ...new Set(codes(model))]).toEqual([target, 'unresolved-edge'])
			expect(model.problems[0]).toMatchObject({
				reason: 'invalid-target',
				message: expect.stringContaining('takes no address'),
			})
		}
	})

	it('E7: reports an address on an asset in square brackets, after a key or written out', () => {
		const text =
			'<!-- ail 1.0; imports.t: asset:issue-template.md -->\n# T\n\nSee [t#R1] and [asset:issue-template.md#z].\n'
		for (const model of [check(text), resolveInstructionEdges(parse(text))]) {
			expect(codes(model)).toEqual(['unresolved-mention', 'unresolved-mention'])
			expect(model.mentions?.map(({ target, status, reason }) => [target, status, reason])).toEqual([
				['t#R1', 'unresolved', 'invalid-target'],
				['asset:issue-template.md#z', 'unresolved', 'invalid-target'],
			])
			expect(model.problems[0]?.message).toContain('takes no address')
		}
	})

	it('E7: leaves square brackets plain around an asset with no address', () => {
		const model = check('<!-- ail 1.0 -->\n# T\n\nSee [asset:gone.md], [asset:gone.md#], and [asset:gone.md#1].\n')
		expect([codes(model), model.mentions ?? []]).toEqual([[], []])
	})

	it('E7: fails a name that is no full file name, and says to give it', () => {
		for (const name of ['logo', 'LICENSE', '.env', 'a/b/c.md', '../x.md', 'x.select', '']) {
			const edge = parse(`<!-- ail 1.0; depends: asset:${name} -->\n# T\n`)
			expect([name, ...codes(edge)]).toEqual([name, 'unresolved-edge'])
			expect(edge.problems[0]?.message).toContain('full file name')
			const declared = parse(`<!-- ail 1.0; imports.a: asset:${name} -->\n# T\n`)
			expect([name, ...codes(declared)]).toEqual([name, 'invalid-declaration'])
			if (name !== '') expect(declared.problems[0]?.message).toContain('full file name')
		}
	})

	it('E7: takes any full file name the loader takes, a plugin before it included', () => {
		for (const name of ['x.bat', 'x.json', 'issue-template.md', 'x.default.md', 'buddy/x.md', 'a.b'])
			expect([name, codes(parse(`<!-- ail 1.0; imports.a: asset:${name} -->\n# T\n`))]).toEqual([name, []])
	})

	it('E6: leads a section to the asset it depends on, once resolved', () => {
		const model = check('<!-- ail 1.0 -->\n\n# T\n\n## **S1** A\n\n<!-- ail depends: asset:issue-template.md -->\n')
		const facts = sectionDependencies(model, [], () => undefined)
		expect(facts.find(({ name }) => name.endsWith('#S1'))?.reaches).toEqual(['asset issue-template.md'])
	})

	it('E7: splits a written asset target into its prefix and name in the syntax tree', () => {
		const text = '---\nmetadata:\n  ail: "1.0"\n  ail.depends: asset:x.md\n---\n# T\n'
		const target = parseInstructionTree(text, 'x.md')?.root.ail?.frontMatter?.depends?.targets[0]
		const written = (part: { start: number; end: number } | undefined) => part && text.slice(part.start, part.end)
		expect([written(target?.parts.prefix), written(target?.parts.name)]).toEqual(['asset:', 'x.md'])
	})
})
