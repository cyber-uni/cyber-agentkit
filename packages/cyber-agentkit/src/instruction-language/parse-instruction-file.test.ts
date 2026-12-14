import { expect, it } from 'vitest'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const skill = 'skills/example/SKILL.md'

it('E1: a file that does not opt in yields no model', () => {
	expect(parseInstructionFile(fixtures.notOptedIn, skill)).toBeUndefined()
	expect(parseInstructionFile('# Title\n\n## A\n<!-- id: a -->\n', skill)).toBeUndefined()
	expect(parseInstructionFile('---\nname: x\nmetadata:\n  other: 1\n---\n# T\n', skill)).toBeUndefined()
	// the comment form does not count in a file that has frontmatter
	expect(parseInstructionFile('---\nname: x\n---\n<!-- instruction-lang: 1.0 -->\n# T\n', skill)).toBeUndefined()
	expect(parseInstructionFile('---\nname: [unclosed\n---\n# T\n', skill)).toBeUndefined()
})

it('E2: reads the frontmatter form into sections, ids, and edges', () => {
	expect(parseInstructionFile(fixtures.skillWithFrontmatter, skill)).toEqual({
		path: skill,
		version: '1.0',
		optIn: 'frontmatter',
		sections: [
			{ heading: 'Example', level: 1, range: { start: 113, end: 124, startLine: 8, endLine: 9 } },
			{
				heading: 'Implementation notes',
				level: 2,
				id: 'impl-notes',
				range: { start: 124, end: 224, startLine: 10, endLine: 12 },
			},
			{ heading: 'Setup', level: 2, id: 'setup', range: { start: 224, end: 252, startLine: 13, endLine: 14 } },
		],
		edges: [
			{ target: 'references/shared.md', path: 'skills/example/references/shared.md', status: 'unchecked', line: 6 },
			{
				section: 1,
				target: 'references/api.md',
				path: 'skills/example/references/api.md',
				status: 'unchecked',
				line: 11,
			},
			{ section: 1, target: '#setup', path: skill, id: 'setup', status: 'resolved', line: 11 },
			{ section: 1, target: 'src/client.ts', path: 'skills/example/src/client.ts', status: 'unchecked', line: 11 },
		],
		entries: [],
		problems: [],
		owned: {
			root: [{ start: 113, end: 124, startLine: 8, endLine: 9 }],
			sections: [
				{ section: 1, ranges: [{ start: 124, end: 224, startLine: 10, endLine: 12 }] },
				{ section: 2, ranges: [{ start: 224, end: 252, startLine: 13, endLine: 14 }] },
			],
		},
	})
})

it('E2: a version written as a YAML number, and a list of file edges, read too', () => {
	const model = parseInstructionFile(
		'---\nmetadata:\n  instruction-lang: 1.0\n  depends: [a.md, b.md]\n---\n# T\n',
		'S.md',
	)
	expect(model?.version).toBe('1.0')
	expect(model?.edges.map((edge) => edge.path)).toEqual(['a.md', 'b.md'])
})

it('E3: reads the comment form before the first heading', () => {
	expect(parseInstructionFile(fixtures.agentsFile, 'AGENTS.md')).toEqual({
		path: 'AGENTS.md',
		version: '1.0',
		optIn: 'comment',
		sections: [{ heading: 'AGENTS.md', level: 1, range: { start: 31, end: 43, startLine: 2, endLine: 2 } }],
		edges: [],
		entries: [],
		problems: [],
		owned: { root: [{ start: 0, end: 43, startLine: 1, endLine: 2 }], sections: [] },
	})
	expect(parseInstructionFile(fixtures.sectionWithId, 'AGENTS.md')).toEqual({
		path: 'AGENTS.md',
		version: '1.0',
		optIn: 'comment',
		sections: [
			{ heading: 'Title', level: 1, range: { start: 31, end: 40, startLine: 2, endLine: 3 } },
			{
				heading: 'Implementation notes',
				level: 2,
				id: 'impl-notes',
				range: { start: 40, end: 88, startLine: 4, endLine: 5 },
			},
		],
		edges: [],
		entries: [],
		problems: [],
		owned: {
			root: [{ start: 0, end: 40, startLine: 1, endLine: 3 }],
			sections: [{ section: 1, ranges: [{ start: 40, end: 88, startLine: 4, endLine: 5 }] }],
		},
	})
})

it('E4: a reference file gets its own model, with edges resolved from its own path', () => {
	const model = parseInstructionFile(fixtures.referenceFile, 'skills/example/references/api.md')
	expect(model?.path).toBe('skills/example/references/api.md')
	expect(model?.sections.map((section) => section.id)).toEqual([undefined, 'endpoints'])
	expect(model?.edges).toEqual([
		{ target: '../SKILL.md#intent', path: 'skills/example/SKILL.md', id: 'intent', status: 'unchecked', line: 1 },
	])
	const skillModel = parseInstructionFile(fixtures.skillWithFrontmatter, skill)
	expect(skillModel?.path).not.toBe(model?.path)
})

it('E5: an annotation right after a heading describes it; one in fenced code or elsewhere describes nothing', () => {
	expect(parseInstructionFile(fixtures.fencedAnnotation, skill)?.sections.map((section) => section.heading)).toEqual([
		'Title',
	])
	const text =
		'<!-- instruction-lang: 1.0 -->\n# T\n\n## A\ntext\n<!-- id: late -->\n## B\n<!-- id: b -->\n<!-- depends: #b -->\n'
	const model = parseInstructionFile(text, skill)
	expect(model?.sections.map((section) => section.id)).toEqual([undefined, undefined, 'b'])
	expect(model?.edges).toMatchObject([{ section: 2, id: 'b', status: 'resolved' }])
})

it('E6: keeps an entry with an unknown key, where it sits', () => {
	const model = parseInstructionFile(fixtures.unknownKey, skill)
	expect(model?.entries).toEqual([{ key: 'owner', values: ['team-a', 'team-b'], section: 1, line: 5 }])
	expect(model?.sections[1]?.id).toBe('notes')
	const file = parseInstructionFile('<!-- instruction-lang: 1.0; owner: me -->\n# T\n', skill)
	expect(file?.entries).toEqual([{ key: 'owner', values: ['me'], line: 1 }])
})

it('E7: skips a comment that is not an annotation and reads the next one', () => {
	const model = parseInstructionFile(fixtures.nonAnnotationComment, skill)
	expect(model?.sections[1]?.id).toBe('notes')
	expect(model?.entries).toEqual([])
	expect(model?.problems).toEqual([])
})

it('E8: reads reserved syntax as plain text and reports it', () => {
	const model = parseInstructionFile(fixtures.reservedSyntax, skill)
	expect(model?.edges).toMatchObject([{ target: '"my file.md"', status: 'unchecked' }])
	expect(model?.entries.map((entry) => entry.key)).toEqual(['x-tool', 'vendor.key'])
	expect(model?.problems.map((problem) => problem.code)).toEqual([
		'reserved-syntax',
		'reserved-syntax',
		'reserved-syntax',
	])
})

it('E9: the first section keeps a duplicated id, and the later one does not carry it', () => {
	const model = parseInstructionFile(fixtures.duplicateId, skill)
	expect(model?.problems).toMatchObject([{ code: 'duplicate-id', section: 2, line: 8 }])
	expect(model?.problems[0]?.message).toContain('line 5')
	expect(model?.sections.map((section) => section.id)).toEqual([undefined, 'same', undefined])
	const edge = parseInstructionFile(`${fixtures.duplicateId}\n## Three\n<!-- depends: #same -->\n`, skill)?.edges[0]
	expect(edge).toMatchObject({ id: 'same', status: 'resolved' })
})

it('E10: an edge to a missing section is unresolved in the model', () => {
	const model = parseInstructionFile(fixtures.unresolvedEdge, skill)
	expect(model?.edges).toMatchObject([{ id: 'missing', status: 'unresolved', reason: 'missing-section' }])
	expect(model?.problems).toMatchObject([{ code: 'unresolved-edge', section: 1, line: 5 }])
})

it('E11: ranges are on LF-normalized text', () => {
	const lf = parseInstructionFile(fixtures.sectionWithId, skill)
	const crlf = parseInstructionFile(fixtures.sectionWithId.replace(/\n/g, '\r\n'), skill)
	expect(crlf).toEqual(lf)
	expect(parseInstructionFile('<!-- instruction-lang: 1.0 -->\n# T', skill)?.sections[0]?.range).toEqual({
		start: 31,
		end: 34,
		startLine: 2,
		endLine: 2,
	})
})

it('E12: a second id on a section is a problem, and a rejected id is not registered', () => {
	const head = '<!-- instruction-lang: 1.0 -->\n# T\n\n'
	const twice = parseInstructionFile(`${head}## A\n<!-- id: a -->\n<!-- id: b -->\n\n## B\n<!-- id: b -->\n`, skill)
	expect(twice?.sections.map((section) => section.id)).toEqual([undefined, 'a', 'b'])
	expect(twice?.problems).toMatchObject([{ code: 'extra-id', section: 1, line: 6 }])
	const list = parseInstructionFile(`${head}## A\n<!-- id: a, b -->\n\n## B\n<!-- id: b -->\n`, skill)
	expect(list?.sections.map((section) => section.id)).toEqual([undefined, 'a', 'b'])
	expect(list?.problems).toMatchObject([{ code: 'extra-id', section: 1 }])
	const bad = parseInstructionFile(`${head}## A\n<!-- id: 1x -->\n\n## B\n<!-- id: 1x -->\n`, skill)
	expect(bad?.problems.map((problem) => problem.code)).toEqual(['invalid-id', 'invalid-id'])
})

it('E13: a section with an id owns the text of the descendants that have none', () => {
	const text = [
		'<!-- instruction-lang: 1.0 -->',
		'# Title',
		'',
		'## A',
		'<!-- id: a -->',
		'### A1',
		'### A2',
		'<!-- id: a2 -->',
		'### A3',
		'## B',
		'',
	].join('\n')
	const model = parseInstructionFile(text, skill)
	const lines = (ranges: { startLine: number; endLine: number }[] | undefined) =>
		ranges?.map((range) => [range.startLine, range.endLine])
	// Title and B belong to the root, with the preamble; A owns A1 and A3 but not A2, which owns itself
	expect(lines(model?.owned.root)).toEqual([
		[1, 3],
		[10, 10],
	])
	const owner = (id: string) => model?.owned.sections.find((o) => model.sections[o.section]?.id === id)
	expect(lines(owner('a')?.ranges)).toEqual([
		[4, 6],
		[9, 9],
	])
	expect(lines(owner('a2')?.ranges)).toEqual([[7, 8]])
	// a section keeps its own range
	expect(model?.sections[1]?.range).toMatchObject({ startLine: 4, endLine: 5 })
	expect(parseInstructionFile('<!-- instruction-lang: 1.0 -->\nloose\n', skill)?.owned.root).toHaveLength(1)
})

it('E14: reads a setext heading as a heading', () => {
	const text = '<!-- instruction-lang: 1.0 -->\nTitle\n=====\n\nSection\n-------\n<!-- id: sec -->\n\n- item\n---\n'
	const model = parseInstructionFile(text, skill)
	expect(model?.sections.map((section) => [section.heading, section.level, section.id])).toEqual([
		['Title', 1, undefined],
		['Section', 2, 'sec'],
	])
	expect(model?.sections[1]?.range.startLine).toBe(5)
})

it('E15: a URL item is kept as written and not resolved', () => {
	const text =
		'<!-- instruction-lang: 1.0 -->\n# T\n\n## A\n<!-- id: a; depends: https://example.com/docs/../a#top, ./b.md -->\n'
	const model = parseInstructionFile(text, 'skills/s/SKILL.md')
	expect(model?.edges[0]).toEqual({
		section: 1,
		target: 'https://example.com/docs/../a#top',
		path: 'https://example.com/docs/../a#top',
		status: 'unchecked',
		line: 5,
	})
	expect(model?.edges[1]).toMatchObject({ path: 'skills/s/b.md' })
})
