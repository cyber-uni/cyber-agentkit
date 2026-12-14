import { expect, it } from 'vitest'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'

const text = (depends: string) => `<!-- instruction-lang: 1.0 -->\n# T\n\n## A\n<!-- id: a; depends: ${depends} -->\n`
const parse = (depends: string, path = 'skills/s/SKILL.md') => parseInstructionFile(text(depends), path)!

it('E1: a #id edge resolves against the file own ids', () => {
	expect(parse('#a').edges[0]).toMatchObject({ status: 'resolved' })
	const model = parse('#nope')
	expect(model.edges[0]).toMatchObject({ status: 'unresolved', reason: 'missing-section' })
	expect(model.problems).toMatchObject([{ code: 'unresolved-edge' }])
})

it('E2: a path#id edge resolves against the ids of the other file model', () => {
	const api = parseInstructionFile(fixtures.referenceFile, 'skills/s/references/api.md')
	const lookup: InstructionFileLookup = (path) => (path === 'skills/s/references/api.md' ? { model: api } : undefined)
	const model = resolveInstructionEdges(parse('references/api.md#endpoints, references/api.md#gone'), lookup)
	expect(model.edges.map((edge) => edge.status)).toEqual(['resolved', 'unresolved'])
	expect(model.edges[1]?.reason).toBe('missing-section')
})

it('E3: a missing file, a file that did not opt in, and a file edge', () => {
	const lookup: InstructionFileLookup = (path) =>
		path === 'skills/s/plain.md'
			? { model: undefined }
			: path === 'skills/s/src/client.ts'
				? { model: undefined }
				: undefined
	const model = resolveInstructionEdges(parse('plain.md#x, gone.md, gone.md#x, src/client.ts'), lookup)
	expect(model.edges.map((edge) => [edge.status, edge.reason])).toEqual([
		['unresolved', 'not-opted-in'],
		['unresolved', 'missing-file'],
		['unresolved', 'missing-file'],
		['resolved', undefined],
	])
	expect(model.problems).toHaveLength(3)
})

it('E4: without a lookup an edge to another file stays unchecked', () => {
	const model = resolveInstructionEdges(parse('other.md, other.md#x'))
	expect(model.edges.map((edge) => edge.status)).toEqual(['unchecked', 'unchecked'])
	expect(model.problems).toEqual([])
})

it('E5: resolving again replaces the unresolved-edge problems and keeps the others, and leaves the input as it was', () => {
	const first = parse('other.md#x, #nope; x-tool: 1')
	const before = JSON.stringify(first)
	const again = resolveInstructionEdges(first, () => ({ model: first }))
	expect(JSON.stringify(first)).toBe(before)
	expect(again.problems.map((problem) => problem.code).sort()).toEqual([
		'reserved-syntax',
		'unresolved-edge',
		'unresolved-edge',
	])
	const twice = resolveInstructionEdges(again, () => ({ model: first }))
	expect(twice.problems).toHaveLength(again.problems.length)
})

it('E6: a URL edge stays unchecked even when a lookup is given, and a resolved edge carries no reason key', () => {
	const model = resolveInstructionEdges(parse('https://example.com/a, #a'), () => undefined)
	expect(model.edges[0]).toMatchObject({ status: 'unchecked' })
	expect(model.problems).toEqual([])
	expect('reason' in (model.edges[1] as object)).toBe(false)
	const again = resolveInstructionEdges(
		resolveInstructionEdges(parse('gone.md'), () => undefined),
		() => ({ model: undefined }),
	)
	expect(again.edges[0]).toMatchObject({ status: 'resolved' })
	expect('reason' in (again.edges[0] as object)).toBe(false)
})

it('E7: a ref: edge is found by name, never by path, and stays unchecked without a lookup by name', () => {
	const target = parseInstructionFile(fixtures.referenceFile, 'ref:api')
	const byPath: InstructionFileLookup = () => {
		throw new Error('a reference is not looked up by path')
	}
	const model = parse('ref:api#endpoints, ref:api#gone, ref:api, ref:other, ref:plain#x')
	expect(resolveInstructionEdges(model, byPath).edges.map((edge) => edge.status)).toEqual(Array(5).fill('unchecked'))
	const found = resolveInstructionEdges(model, byPath, (name) =>
		name === 'api' ? { model: target } : name === 'plain' ? { model: undefined } : undefined,
	)
	expect(found.edges.map((edge) => [edge.status, edge.reason])).toEqual([
		['resolved', undefined],
		['unresolved', 'missing-section'],
		['resolved', undefined],
		['unresolved', 'missing-reference'],
		['unresolved', 'not-opted-in'],
	])
	expect(found.problems.filter((problem) => problem.code === 'unresolved-edge')).toHaveLength(3)
})

const scoped = `<!-- instruction-lang: 1.0 -->
# T

## Commit Discipline
<!-- id: commit-discipline -->

### References
<!-- id: references -->

## Skills
<!-- id: skills -->

### References
<!-- id: references -->

### Other
<!-- id: other; depends: SKILL_EDGES -->
`
const withEdges = (depends: string, path = 'skills/s/AGENTS.md') =>
	parseInstructionFile(scoped.replace('SKILL_EDGES', depends), path)!

it('E8: an address names the section whose id path ends with it, and one that matches two is ambiguous', () => {
	const model = withEdges(
		'#references, #skills/references, #commit-discipline/references, #skills, #other, #discipline',
	)
	expect(model.edges.map((edge) => [edge.status, edge.reason])).toEqual([
		['unresolved', 'ambiguous'],
		['resolved', undefined],
		['resolved', undefined],
		['resolved', undefined],
		['resolved', undefined],
		['unresolved', 'missing-section'],
	])
	const problems = model.problems.filter((problem) => problem.code === 'unresolved-edge')
	expect(problems).toHaveLength(2)
	expect(problems[0]?.message).toBe(
		'the edge `#references` does not resolve: it names more than one section: `commit-discipline/references`, `skills/references`; name one by a longer id path',
	)
})

it('E9: an ambiguous address is reported through path#address and ref:name#address, listing each full path', () => {
	const api = parseInstructionFile(scoped, 'skills/s/references/api.md')
	const lookup: InstructionFileLookup = (path) => (path === 'skills/s/references/api.md' ? { model: api } : undefined)
	const model = resolveInstructionEdges(
		withEdges(
			'references/api.md#references, references/api.md#skills/references, ref:api#references, ref:api#commit-discipline/references',
		),
		lookup,
		(name) => (name === 'api' ? { model: api } : undefined),
	)
	expect(model.edges.map((edge) => [edge.status, edge.reason])).toEqual([
		['unresolved', 'ambiguous'],
		['resolved', undefined],
		['unresolved', 'ambiguous'],
		['resolved', undefined],
	])
	for (const problem of model.problems.filter((item) => item.code === 'unresolved-edge'))
		expect(problem.message).toContain('`commit-discipline/references`, `skills/references`')
})

it('E10: an id-less section in the middle is skipped, and the ambiguous reason survives resolving again', () => {
	const model = parseInstructionFile(
		'<!-- instruction-lang: 1.0 -->\n## A\n<!-- id: a -->\n### Mid\n#### Deep\n<!-- id: deep -->\n## B\n<!-- id: b -->\n### Deep\n<!-- id: deep; depends: #a/deep, #b/deep, #deep, #Mid/deep -->\n',
		'skills/s/AGENTS.md',
	)!
	expect(model.edges.map((edge) => [edge.target, edge.status, edge.reason])).toEqual([
		['#a/deep', 'resolved', undefined],
		['#b/deep', 'resolved', undefined],
		['#deep', 'unresolved', 'ambiguous'],
		['#Mid/deep', 'unresolved', 'missing-section'],
	])
	const again = resolveInstructionEdges(model)
	expect(again.edges).toEqual(model.edges)
	expect(again.problems).toEqual(model.problems)
})

it('E11: every edge of a file valid before resolves as before', () => {
	const model = resolveInstructionEdges(parseInstructionFile(fixtures.skillWithFrontmatter, 'skills/example/SKILL.md')!)
	expect(model.edges.filter((edge) => edge.id !== undefined).map((edge) => [edge.id, edge.status])).toEqual([
		['setup', 'resolved'],
	])
})
