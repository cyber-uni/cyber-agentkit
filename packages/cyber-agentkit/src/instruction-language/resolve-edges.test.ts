import { expect, it } from 'vitest'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'
import { matchSection } from './section-address.js'

const text = (depends: string) => `<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail id: a; depends: ${depends} -->\n`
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
	const first = parse('other.md#x, #nope; owner: "x y"')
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

const scoped = `<!-- ail 1.0 -->
# T

## Commit Discipline
<!-- ail id: commit-discipline -->

### References
<!-- ail id: references -->

## Skills
<!-- ail id: skills -->

### References
<!-- ail id: references -->

### Other
<!-- ail id: other; depends: SKILL_EDGES -->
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
		'the edge `#references` does not resolve: it names more than one section or entry: `commit-discipline/references`, `skills/references`; name one by a longer id path',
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
		'<!-- ail 1.0 -->\n## A\n<!-- ail id: a -->\n### Mid\n#### Deep\n<!-- ail id: deep -->\n## B\n<!-- ail id: b -->\n### Deep\n<!-- ail id: deep; depends: #a/deep, #b/deep, #deep, #Mid/deep -->\n',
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

it('E12: an edge that leaves out a namespace resolves on one match and is ambiguous on two, keeping its address', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const one = parseInstructionFile(`${head}## A\n<!-- ail id: plug:a; depends: #a, #plug:a -->\n`, 'AGENTS.md')
	expect(one?.edges.map((edge) => [edge.id, edge.status])).toEqual([
		['a', 'resolved'],
		['plug:a', 'resolved'],
	])
	const two = parseInstructionFile(
		`${head}## A\n<!-- ail id: plug:a; depends: #a -->\n\n## A\n<!-- ail id: other:a -->\n`,
		'AGENTS.md',
	)
	expect(two?.edges[0]).toMatchObject({ id: 'a', status: 'unresolved', reason: 'ambiguous' })
	expect(two?.problems.at(-1)?.message).toContain('`plug:a`, `other:a`')
	const exact = parseInstructionFile(
		`${head}## A\n<!-- ail id: plug:a -->\n\n## A\n<!-- ail id: a; depends: #a -->\n`,
		'AGENTS.md',
	)
	expect(exact?.edges[0]).toMatchObject({ id: 'a', status: 'resolved' })
	// the section the edge reached is the owner's own `a`, not `plug:a`
	const reached = exact?.sections[(matchSection(exact.sections, 'a') as { index: number }).index]
	expect(reached).toMatchObject({ idPath: 'a' })
	expect(reached?.namespace).toBeUndefined()
	expect(two?.problems.at(-1)?.message).toContain('or add the namespace')
	expect(two?.problems.at(-1)?.message).toContain('`plug:a`, `other:a`')
})

it("E12: an edge from another opted-in file to the owner's `delegation` resolves with a namespaced sibling present", () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const agents = parseInstructionFile(
		`${head}## D\n<!-- ail id: plug:delegation -->\n\n## D\n<!-- ail id: delegation -->\n`,
		'AGENTS.md',
	)
	const lookup: InstructionFileLookup = (path) => (path === 'AGENTS.md' ? { model: agents } : undefined)
	const other = parseInstructionFile(`${head}## X\n<!-- ail id: x; depends: AGENTS.md#delegation -->\n`, 'CLAUDE.md')!
	const model = resolveInstructionEdges(other, lookup)
	expect(model.edges[0]).toMatchObject({ id: 'delegation', status: 'resolved' })
	const reached = agents?.sections[(matchSection(agents.sections, 'delegation') as { index: number }).index]
	expect(reached?.idPath).toBe('delegation')
})

it('E13: a namespaced address in a skill or core file, or after ref:name#, is a valid address that does not resolve as a section', () => {
	const model = parse('#plug:a, ref:name#plug:a')
	expect(model.edges.map((edge) => [edge.id, edge.reason])).toEqual([
		['plug:a', 'missing-section'],
		['plug:a', undefined],
	])
	expect(model.edges.some((edge) => edge.reason === 'invalid-target')).toBe(false)
	const target = parseInstructionFile(fixtures.referenceFile, 'skills/s/references/api.md')
	const byName = resolveInstructionEdges(model, undefined, (name) => (name === 'name' ? { model: target } : undefined))
	expect(byName.edges[1]).toMatchObject({ status: 'unresolved', reason: 'missing-section' })
})

it("E14: an edge names a section or an entry by the same address, and an entry's edge keeps its entry", () => {
	const text = [
		'<!-- ail 1.0 -->',
		'# T',
		'',
		'## A',
		'<!-- ail id: a -->',
		'',
		'One.',
		'<!-- ail id: UC1.1; depends: #a/UC1.2, #UC1.2, #a/UC9, #R -->',
		'',
		'Two.',
		'<!-- ail id: UC1.2 -->',
		'',
		'### R',
		'<!-- ail id: R -->',
		'',
		'## B',
		'<!-- ail id: b; depends: #UC1.1 -->',
		'',
		'## C',
		'<!-- ail id: c -->',
		'',
		'Three.',
		'<!-- ail id: R; depends: #R -->',
	].join('\n')
	const model = resolveInstructionEdges(parseInstructionFile(text, 'skills/s/AGENTS.md')!)
	expect(model.edges.map((edge) => [edge.entry, edge.target, edge.status, edge.reason])).toEqual([
		[0, '#a/UC1.2', 'resolved', undefined],
		[0, '#UC1.2', 'resolved', undefined],
		[0, '#a/UC9', 'unresolved', 'missing-section'],
		[0, '#R', 'unresolved', 'ambiguous'],
		[undefined, '#UC1.1', 'resolved', undefined],
		[2, '#R', 'unresolved', 'ambiguous'],
	])
	expect(model.problems.map((problem) => problem.code)).toEqual([
		'unresolved-edge',
		'unresolved-edge',
		'unresolved-edge',
	])
})
