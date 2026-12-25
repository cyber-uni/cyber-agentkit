import { expect, it } from 'vitest'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'
import { matchSection } from './section-address.js'

const text = (depends: string) => `<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail depends: ${depends} -->\n`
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
<!-- c -->

### References
<!-- c -->

## Skills
<!-- c -->

### References
<!-- c -->

### Other
<!-- ail depends: SKILL_EDGES -->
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
		'the edge `#references` does not resolve: it names more than one section or entry: `t/commit-discipline/references`, `t/skills/references`; name one by a longer id path',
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
		expect(problem.message).toContain('`t/commit-discipline/references`, `t/skills/references`')
})

it('E10: an id-less section in the middle is skipped, and the ambiguous reason survives resolving again', () => {
	// a heading with no letter in it has no anchor, so it has no id
	const model = parseInstructionFile(
		'<!-- ail 1.0 -->\n## A\n### 1.\n#### Deep\n## B\n### Deep\n<!-- ail depends: #a/deep, #b/deep, #deep, #1/deep -->\n',
		'skills/s/AGENTS.md',
	)!
	expect(model.edges.map((edge) => [edge.target, edge.status, edge.reason])).toEqual([
		['#a/deep', 'resolved', undefined],
		['#b/deep', 'resolved', undefined],
		['#deep', 'unresolved', 'ambiguous'],
		['#1/deep', 'unresolved', 'invalid-target'],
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
	const one = parseInstructionFile(`${head}## A\n<!-- ail plugin: plug:a; depends: #a, #plug:a -->\n`, 'AGENTS.md')
	expect(one?.edges.map((edge) => [edge.id, edge.status])).toEqual([
		['a', 'resolved'],
		['plug:a', 'resolved'],
	])
	const two = parseInstructionFile(
		`${head}## A\n<!-- ail plugin: plug:a; depends: #a -->\n\n## A2\n<!-- ail plugin: other:a -->\n`,
		'AGENTS.md',
	)
	expect(two?.edges[0]).toMatchObject({ id: 'a', status: 'unresolved', reason: 'ambiguous' })
	expect(two?.problems.at(-1)?.message).toContain('`plug:a`, `other:a`')
	expect(two?.problems.at(-1)?.message).toContain('or add the namespace')
	const exact = parseInstructionFile(
		`${head}## A\n<!-- ail plugin: plug:a -->\n\n## A\n<!-- ail depends: #t/a, #a -->\n`,
		'AGENTS.md',
	)
	// the owner's section is named by its full id path, and with the title left out
	expect(exact?.edges.map((edge) => [edge.id, edge.status, edge.reason])).toEqual([
		['t/a', 'resolved', undefined],
		['a', 'resolved', undefined],
	])
	const reached = exact?.sections[(matchSection(exact.sections, 't/a') as { index: number }).index]
	expect(reached).toMatchObject({ idPath: 't/a' })
	expect(reached?.namespace).toBeUndefined()
})

it("E12: an edge from another opted-in file to the owner's section resolves with a namespaced sibling present", () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const agents = parseInstructionFile(
		`${head}## D\n<!-- ail plugin: plug:delegation -->\n\n## Delegation\n`,
		'AGENTS.md',
	)
	const lookup: InstructionFileLookup = (path) => (path === 'AGENTS.md' ? { model: agents } : undefined)
	const other = parseInstructionFile(`${head}## X\n<!-- ail depends: AGENTS.md#t/delegation -->\n`, 'CLAUDE.md')!
	const model = resolveInstructionEdges(other, lookup)
	expect(model.edges[0]).toMatchObject({ id: 't/delegation', status: 'resolved' })
	const reached = agents?.sections[(matchSection(agents.sections, 't/delegation') as { index: number }).index]
	expect(reached?.idPath).toBe('t/delegation')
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
		'',
		'**U1** One.',
		'<!-- ail depends: #a/U2, #U2, #a/U9, #R9 -->',
		'',
		'**U2** Two.',
		'',
		'### **R9** R',
		'',
		'## B',
		'<!-- ail depends: #U1 -->',
		'',
		'## C',
		'',
		'**R9** Three.',
		'<!-- ail depends: #R9 -->',
	].join('\n')
	const model = resolveInstructionEdges(parseInstructionFile(text, 'skills/s/AGENTS.md')!)
	expect(model.edges.map((edge) => [edge.entry, edge.target, edge.status, edge.reason])).toEqual([
		[0, '#a/U2', 'resolved', undefined],
		[0, '#U2', 'resolved', undefined],
		[0, '#a/U9', 'unresolved', 'missing-section'],
		[0, '#R9', 'unresolved', 'ambiguous'],
		[undefined, '#U1', 'resolved', undefined],
		[2, '#R9', 'unresolved', 'ambiguous'],
	])
	expect(model.problems.map((problem) => problem.code)).toEqual(Array(3).fill('unresolved-edge'))
})

it('E15: a range with a bare number as its end stays unresolved, and the message gives the full form', () => {
	const why = (depends: string) => {
		const model = parse(depends)
		expect(model.edges.map((edge) => [edge.status, edge.reason])).toEqual([['unresolved', 'invalid-target']])
		return model.problems[0]?.message
	}
	const suggested = (written: string, full: string) =>
		`the edge \`${written}\` does not resolve: a range needs the full id on both ends: write \`${full}\``
	expect(why('#{UC1..3}')).toBe(suggested('#{UC1..3}', '#{UC1..UC3}'))
	expect(why('#{R1.1..3}')).toBe(suggested('#{R1.1..3}', '#{R1.1..R1.3}'))
	expect(why('spec.md#{R1, R3..5}')).toBe(suggested('spec.md#{R1, R3..5}', 'spec.md#{R1, R3..R5}'))
})

it('E15: gives no full form when the corrected range would be invalid too', () => {
	for (const depends of ['#{UC3..1}', '#{R1..10000}', '#{UC3..1, R1..2}', '#{R1..2, nope nope}', '#{a..3}'])
		expect(parse(depends).problems[0]?.message).toBe(
			`the edge \`${depends}\` does not resolve: it is not a file, \`#address\`, or \`path#address\``,
		)
})
