import { micromark } from 'micromark'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { parseVersion } from './annotations.js'
import { checkInstructionFile } from './check-instruction-file.js'
import { designExamples } from './design-examples.fixture.js'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile, readInstructionLayout } from './parse-instruction-file.js'
import { matchSection } from './section-address.js'

const skill = 'skills/example/SKILL.md'

it('E1: a file that does not opt in yields no model', () => {
	expect(parseInstructionFile(fixtures.notOptedIn, skill)).toBeUndefined()
	expect(parseInstructionFile('# Title\n\n## A\n<!-- c -->\n', skill)).toBeUndefined()
	expect(parseInstructionFile('---\nname: x\nmetadata:\n  other: 1\n---\n# T\n', skill)).toBeUndefined()
	// the comment form does not count in a file that has frontmatter
	expect(parseInstructionFile('---\nname: x\n---\n<!-- ail 1.0 -->\n# T\n', skill)).toBeUndefined()
	expect(parseInstructionFile('---\nname: [unclosed\n---\n# T\n', skill)).toBeUndefined()
})

it('E2: reads the frontmatter form into sections, ids, and edges', () => {
	expect(asBefore(parseInstructionFile(fixtures.skillWithFrontmatter, skill))).toEqual({
		path: skill,
		version: '0.1',
		versionLine: 5,
		parsedVersion: { segments: ['0', '1'] },
		optIn: 'frontmatter',
		sections: [
			{
				heading: 'Example',
				level: 1,
				id: 'example',
				idPath: 'example',
				range: { start: 104, end: 115, startLine: 8, endLine: 9 },
			},
			{
				heading: 'Implementation notes',
				level: 2,
				id: 'implementation-notes',
				idPath: 'example/implementation-notes',
				range: { start: 115, end: 203, startLine: 10, endLine: 12 },
			},
			{
				heading: 'Setup',
				level: 2,
				id: 'setup',
				idPath: 'example/setup',
				// the one section a `depends` of this file names is a unit
				unit: true,
				name: 'setup',
				range: { start: 203, end: 212, startLine: 13, endLine: 13 },
			},
		],
		edges: [
			{
				target: 'references/shared.md',
				path: 'skills/example/references/shared.md',
				parsed: { kind: 'path', file: 'references/shared.md', invalid: false },
				status: 'unchecked',
				line: 6,
			},
			{
				section: 1,
				target: 'references/api.md',
				path: 'skills/example/references/api.md',
				parsed: { kind: 'path', file: 'references/api.md', invalid: false },
				status: 'unchecked',
				line: 11,
			},
			{
				section: 1,
				target: '#setup',
				path: skill,
				id: 'setup',
				parsed: {
					kind: 'path',
					file: '',
					address: { names: [], id: 'setup', entryId: { segments: ['setup'] }, identifier: false },
					invalid: false,
				},
				status: 'resolved',
				line: 11,
			},
			{
				section: 1,
				target: 'src/client.ts',
				path: 'skills/example/src/client.ts',
				parsed: { kind: 'path', file: 'src/client.ts', invalid: false },
				status: 'unchecked',
				line: 11,
			},
		],
		keys: [],
		problems: [],
		owned: {
			root: [{ start: 104, end: 203, startLine: 8, endLine: 12 }],
			sections: [
				{
					section: 2,
					ranges: [{ start: 203, end: 212, startLine: 13, endLine: 13 }],
					reach: { start: 203, end: 212, startLine: 13, endLine: 13 },
				},
			],
		},
	})
})

it('E2: a quoted version and a list of file edges read', () => {
	const model = parseInstructionFile('---\nmetadata:\n  ail: "1.0"\n  ail.depends: [a.md, b.md]\n---\n# T\n', 'S.md')
	expect(model?.version).toBe('1.0')
	expect(model?.edges.map((edge) => edge.path)).toEqual(['a.md', 'b.md'])
})

it('E61 (instruction-model#R62, R70): only the strings "0.1" and "1.0" are versions this reader knows; any other metadata.ail is an unknown-version problem, and the version is kept as written', () => {
	const file = (ail: string) => `---\nmetadata:\n  ail: ${ail}\n---\n## A\n<!-- c -->\n`
	for (const [ail, version] of [
		['"2.0"', '2.0'],
		['1', '1'],
		['1.0', '1'],
		['0.1', '0.1'],
		['""', ''],
		['~', 'null'],
		['"1.0 "', '1.0 '],
	] as const) {
		const model = parseInstructionFile(file(ail), 'S.md')
		expect(model?.version).toBe(version)
		expect(model?.parsedVersion).toEqual(parseVersion(version))
		expect(model?.problems).toContainEqual(expect.objectContaining({ code: 'unknown-version', line: 3 }))
		expect(model?.versionLine).toBe(3)
	}
	for (const [version, segments] of [
		['0.1', ['0', '1']],
		['1.0', ['1', '0']],
	] as const) {
		const good = parseInstructionFile(file(`"${version}"`), 'S.md')
		expect(good?.version).toBe(version)
		expect(good?.versionLine).toBe(3)
		expect(good?.parsedVersion).toEqual({ segments })
		expect(good?.problems.some((problem) => problem.code === 'unknown-version')).toBe(false)
		expect(parseInstructionFile(`<!-- ail ${version} -->\n# T\n`, 'AGENTS.md')?.problems).toEqual([])
	}
	// a map or a list holds no version, so the file does not opt in
	for (const none of ['{ version: "0.1" }', '["0.1"]']) expect(parseInstructionFile(file(none), 'S.md')).toBeUndefined()
	// a quoted key and a map on one line declare it on their own line too
	for (const metadata of ['metadata:\n  "ail": "1.0"', 'metadata: { a: b, ail: "1.0" }'])
		expect(parseInstructionFile(`---\nname: s\n${metadata}\n---\n# T\n`, 'S.md')?.versionLine).toBe(
			metadata.includes('\n') ? 4 : 3,
		)
	// text in an earlier value that looks like the key is not it
	expect(
		parseInstructionFile('---\ndescription: "Rules, ail: how to"\nmetadata:\n  ail: "1.0"\n---\n# T\n', 'S.md')
			?.versionLine,
	).toBe(4)
	// nor is a key of the same name in a value of `metadata` written before it
	for (const [earlier, line] of [
		['tool:\n    ail: x', 5],
		['note: "x, ail: y"', 4],
	] as const)
		expect(parseInstructionFile(`---\nmetadata:\n  ${earlier}\n  ail: "1.0"\n---\n# T\n`, 'S.md')?.versionLine).toBe(
			line,
		)
	// the version of the opt-in comment is held to the same rule
	for (const version of ['2.0', '1', '1.1']) {
		const model = parseInstructionFile(`<!-- ail ${version}; depends: #a -->\n## A\n<!-- c -->\n`, 'AGENTS.md')
		expect(model?.version).toBe(version)
		expect(model?.problems.map((problem) => [problem.code, problem.line])).toEqual([['unknown-version', 1]])
	}
})

it('E3: reads the comment form before the first heading, with file edges in the opt-in comment', () => {
	const model = parseInstructionFile('<!-- ail 1.0; depends: a.md -->\n# T\n', 'AGENTS.md')
	expect(model).toMatchObject({ optIn: 'comment', version: '1.0', edges: [{ target: 'a.md', status: 'unchecked' }] })
	expect(model?.edges[0]?.section).toBeUndefined()
})

it('E4: a reference file gets its own model, with edges resolved from its own path', () => {
	const model = parseInstructionFile(fixtures.referenceFile, 'skills/example/references/api.md')
	expect(model?.path).toBe('skills/example/references/api.md')
	expect(model?.sections.map((section) => section.id)).toEqual(['api-reference', 'endpoints'])
	expect(asBefore(model?.edges)).toEqual([
		{
			target: '../SKILL.md#intent',
			path: 'skills/example/SKILL.md',
			id: 'intent',
			parsed: {
				kind: 'path',
				file: '../SKILL.md',
				address: { names: [], id: 'intent', entryId: { segments: ['intent'] }, identifier: false },
				invalid: false,
			},
			status: 'unchecked',
			line: 1,
		},
	])
	const skillModel = parseInstructionFile(fixtures.skillWithFrontmatter, skill)
	expect(skillModel?.path).not.toBe(model?.path)
})

it('E5: an annotation right after a heading describes it; one in fenced code or elsewhere describes nothing', () => {
	expect(parseInstructionFile(fixtures.fencedAnnotation, skill)?.sections.map((section) => section.heading)).toEqual([
		'Title',
	])
	const text =
		'<!-- ail 1.0 -->\n# T\n\n## A\ntext\n<!-- ail owner: late -->\n## B\n<!-- c -->\n<!-- ail depends: #b -->\n'
	const model = parseInstructionFile(text, skill)
	expect(model?.sections.map((section) => section.id)).toEqual(['t', 'a', 'b'])
	expect(model?.edges).toMatchObject([{ section: 2, id: 'b', status: 'resolved' }])
})

it("E5: a heading's annotation is on the first non-blank line after it, so the form with no blank line and Prettier's read the same", () => {
	const positions = ['range', 'reach', 'ranges', 'root', 'line', 'startLine', 'endLine', 'start', 'end', 'message']
	const shape = (text: string) =>
		JSON.parse(
			JSON.stringify(parseInstructionFile(text, skill), (key, value) => (positions.includes(key) ? undefined : value)),
		)
	const tight =
		'<!-- ail 1.0 -->\n# T\n## A\n<!-- c -->\n<!-- toc -->\n<!-- ail depends: #b -->\nBody.\n## B\n<!-- c -->\n'
	const prettier =
		'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- c -->\n<!-- toc -->\n<!-- ail depends: #b -->\n\nBody.\n\n## B\n\n\n<!-- c -->\n'
	const model = parseInstructionFile(prettier, skill)
	expect(model?.sections.map((section) => section.id)).toEqual(['t', 'a', 'b'])
	// the tagged comments that run on from the first one all annotate the heading, and an untagged one among them is skipped
	expect(model?.edges).toMatchObject([{ section: 1, id: 'b', status: 'resolved' }])
	expect(model?.problems).toEqual([])
	expect(shape(prettier)).toEqual(shape(tight))
	// a blank line between the comments does not end the run: the tagged comment after it still describes the heading
	const after = parseInstructionFile('<!-- ail 1.0 -->\n# T\n\n## A\n\n<!-- c -->\n\n<!-- ail depends: #a -->\n', skill)
	expect(after?.sections[1]?.id).toBe('a')
	expect(after?.edges).toMatchObject([{ section: 1, id: 'a', status: 'resolved' }])
	expect(after?.problems).toEqual([])
	// so does a line that is not a comment, and a comment indented as code after a blank line is no comment
	const text = parseInstructionFile(
		'<!-- ail 1.0 -->\n# T\n\n## A\n\nText.\n\n<!-- ail owner: a -->\n## B\n\n    <!-- ail owner: b -->\n',
		skill,
	)
	expect(text?.keys).toEqual([])
	// a setext heading takes its annotation after blank lines too
	expect(parseInstructionFile('<!-- ail 1.0 -->\n# T\n\nA\n---\n\n<!-- ail owner: a -->\n', skill)?.keys).toMatchObject(
		[{ key: 'owner', section: 1 }],
	)
})

it('E60: tagged comments on consecutive lines all annotate one heading, paragraph, or list item, an untagged one among them skipped (R61)', () => {
	const text = [
		'<!-- ail 1.0 -->',
		'',
		'## A',
		'',
		'<!-- c -->',
		'<!-- toc: false -->',
		'<!-- ail owner: team -->',
		'',
		'**P1** Para.',
		'<!-- c -->',
		'<!-- note -->',
		'<!-- ail owner: me -->',
		'',
		'- **I1** item',
		'  <!-- note -->',
		'  <!-- ail depends: #a -->',
		'',
		'<!-- ail owner: late -->',
		'',
	].join('\n')
	const model = parseInstructionFile(text, skill)
	expect(model?.sections.map((section) => section.id)).toEqual(['a'])
	expect(model?.entries?.map((entry) => [entry.kind, entry.id])).toEqual([
		['paragraph', 'P1'],
		['list-item', 'I1'],
	])
	expect(model?.keys).toMatchObject([
		{ key: 'owner', values: ['team'], section: 0 },
		{ key: 'owner', values: ['me'], section: 0, entry: 0 },
	])
	expect(model?.keys?.[0]).not.toHaveProperty('entry')
	expect(model?.edges).toMatchObject([{ section: 0, entry: 1, id: 'a', status: 'resolved' }])
	// a blank line after a list item still ends that item's comments, so the tagged comment after it annotates nothing
	expect(model?.problems.map((problem) => [problem.code, problem.line])).toEqual([['unplaced-annotation', 18]])
})

it('R1, R2, R4: a heading annotation after a blank line between comments describes the heading, and a later non-comment line ends the run', () => {
	const across = parseInstructionFile(
		'<!-- ail 1.0 -->\n## Tone\n<!-- toc: false -->\n\n<!-- ail depends: #tone -->\nBe brief.\n',
		skill,
	)
	expect(across?.edges).toMatchObject([{ section: 0, status: 'resolved' }])
	expect(across?.problems).toEqual([])
	const ended = parseInstructionFile(
		'<!-- ail 1.0 -->\n## Tone\n<!-- toc: false -->\n\nBe brief.\n\n<!-- ail depends: #tone -->\n',
		skill,
	)
	expect(ended?.edges).toEqual([])
	expect(ended?.problems.map((problem) => [problem.code, problem.line])).toEqual([['unplaced-annotation', 7]])
})

it('E6: keeps an entry with an unknown key, where it sits', () => {
	const model = parseInstructionFile(fixtures.unknownKey, skill)
	expect(asBefore(model?.keys)).toEqual([{ key: 'owner', values: ['team-a', 'team-b'], section: 1, line: 5 }])
	expect(model?.sections[1]?.id).toBe('notes')
	const file = parseInstructionFile('<!-- ail 1.0; owner: me -->\n# T\n', skill)
	expect(asBefore(file?.keys)).toEqual([{ key: 'owner', values: ['me'], line: 1 }])
})

it('E7: skips a comment that is not an annotation and reads the next one', () => {
	const model = parseInstructionFile(fixtures.nonAnnotationComment, skill)
	expect(model?.sections[1]?.id).toBe('notes')
	expect(model?.keys).toMatchObject([{ key: 'sdd.note', values: ['kept'] }])
	expect(model?.problems).toEqual([])
})

it('E8: reads reserved syntax as plain text and reports it', () => {
	const model = parseInstructionFile(fixtures.reservedSyntax, skill)
	expect(model?.edges).toMatchObject([{ target: '"my file.md"', status: 'unchecked' }])
	expect(model?.keys.map((entry) => entry.key)).toEqual(['x-tool', 'vendor.key'])
	expect(model?.problems.map((problem) => problem.code)).toEqual(['reserved-syntax'])
})

it('E9: the first section keeps a duplicated id, and the later one does not carry it', () => {
	const model = parseInstructionFile(fixtures.duplicateId, skill)
	expect(model?.problems).toMatchObject([{ code: 'duplicate-id', section: 2, line: 8 }])
	expect(model?.problems[0]?.message).toContain('line 4')
	expect(model?.sections.map((section) => section.id)).toEqual(['title', 'S1', 's1-two'])
	const edge = parseInstructionFile(`${fixtures.duplicateId}\n## Three\n<!-- ail depends: #S1 -->\n`, skill)?.edges[0]
	expect(edge).toMatchObject({ id: 'S1', status: 'resolved' })
})

it('E10: an edge to a missing section is unresolved in the model', () => {
	const model = parseInstructionFile(fixtures.unresolvedEdge, skill)
	expect(model?.edges).toMatchObject([{ id: 'missing', status: 'unresolved', reason: 'missing-section' }])
	expect(model?.problems).toMatchObject([{ code: 'unresolved-edge', section: 1, line: 5 }])
})

it('E11: ranges are on LF-normalized text', () => {
	const lf = parseInstructionFile(fixtures.duplicateId, skill)
	const crlf = parseInstructionFile(fixtures.duplicateId.replace(/\n/g, '\r\n'), skill)
	expect(crlf).toEqual(lf)
	expect(parseInstructionFile('<!-- ail 1.0 -->\n# T', skill)?.sections[0]?.range).toEqual({
		start: 17,
		end: 20,
		startLine: 2,
		endLine: 2,
	})
})

it('E12: a second claim on a section is a problem, and a rejected claim is not registered', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const claim = (value: string) => `<!-- ail plugin: ${value} -->`
	const twice = parseInstructionFile(`${head}## A\n${claim('p:a')}\n${claim('p:b')}\n`, 'AGENTS.md')
	expect(twice?.sections[1]).toMatchObject({ idPath: 'p:a' })
	expect(twice?.problems).toMatchObject([
		{ code: 'conflicting-annotation', section: 1 },
		{ code: 'multiple-comments', section: 1 },
	])
	const list = parseInstructionFile(`${head}## A\n${claim('p:a, p:b')}\n`, 'AGENTS.md')
	expect(list?.sections[1]).toMatchObject({ idPath: 't/a' })
	expect(list?.problems).toMatchObject([{ code: 'invalid-id', section: 1 }])
	const bad = parseInstructionFile(`${head}## A\n${claim('1x')}\n\n## B\n${claim('1x')}\n`, 'AGENTS.md')
	expect(bad?.problems.map((problem) => problem.code)).toEqual(['invalid-id', 'invalid-id'])
})

it('E13: a unit owns the text of the descendants that are none', () => {
	const text = [
		'<!-- ail 1.0 -->',
		'# Title',
		'',
		'## **A1** A',
		'<!-- c -->',
		'### Plain',
		'### **A2** Own',
		'<!-- c -->',
		'### Also plain',
		'## B',
		'',
	].join('\n')
	const model = parseInstructionFile(text, skill)
	const lines = (ranges: { startLine: number; endLine: number }[] | undefined) =>
		ranges?.map((range) => [range.startLine, range.endLine])
	// Title and B belong to the root, with the preamble; A1 owns both plain subsections but not A2, which owns itself
	expect(lines(model?.owned.root)).toEqual([
		[1, 3],
		[10, 10],
	])
	const owner = (id: string) => model?.owned.sections.find((o) => model.sections[o.section]?.id === id)
	expect(lines(owner('A1')?.ranges)).toEqual([
		[4, 6],
		[9, 9],
	])
	expect(lines(owner('A2')?.ranges)).toEqual([[7, 8]])
	// a section keeps its own range
	expect(model?.sections[1]?.range).toMatchObject({ startLine: 4, endLine: 5 })
	expect(parseInstructionFile('<!-- ail 1.0 -->\nloose\n', skill)?.owned.root).toHaveLength(1)
})

it('E14: reads a setext heading as a heading', () => {
	const text = '<!-- ail 1.0 -->\nTitle\n=====\n\nSection\n-------\n<!-- c -->\n\n- item\n---\n'
	const model = parseInstructionFile(text, skill)
	expect(model?.sections.map((section) => [section.heading, section.level, section.id])).toEqual([
		['Title', 1, 'title'],
		['Section', 2, 'section'],
	])
	expect(model?.sections[1]?.range.startLine).toBe(5)
})

it('E15: a URL item is kept as written and not resolved', () => {
	const text = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail depends: https://example.com/docs/../a#top, ./b.md -->\n'
	const model = parseInstructionFile(text, 'skills/s/SKILL.md')
	expect(asBefore(model?.edges[0])).toEqual({
		section: 1,
		target: 'https://example.com/docs/../a#top',
		path: 'https://example.com/docs/../a#top',
		parsed: { kind: 'url' },
		status: 'unchecked',
		line: 5,
	})
	expect(model?.edges[1]).toMatchObject({ path: 'skills/s/b.md' })
})

it('E16: reads every slice-1 example of the design document, and records the model each gives', () => {
	const examples = designExamples()
	expect(examples.map((example) => [example.section, example.language])).toEqual([
		['Opt-in', 'yaml'],
		['Opt-in', 'markdown'],
		['Section identifiers', 'markdown'],
		['Section identifiers', 'markdown'],
		['Dependency edges', 'markdown'],
	])
	// an example that is a fragment, with no opt-in of its own, is read after the opt-in comment
	const read = (index: number) => {
		const text = (examples[index] as { text: string }).text
		return parseInstructionFile(/^---|<!-- ail \d/.test(text) ? text : `<!-- ail 0.1 -->\n${text}`, skill)
	}
	const noEntries = { keys: [], owned: { root: [], sections: [] } }
	expect(read(0)).toEqual({
		path: skill,
		version: '0.1',
		versionLine: 5,
		parsedVersion: { segments: ['0', '1'] },
		optIn: 'frontmatter',
		sections: [],
		edges: [],
		problems: [],
		...noEntries,
	})
	expect(read(1)).toEqual({
		path: skill,
		version: '0.1',
		versionLine: 1,
		parsedVersion: { segments: ['0', '1'] },
		optIn: 'comment',
		sections: [
			{
				heading: 'AGENTS.md',
				level: 1,
				id: 'agentsmd',
				idPath: 'agentsmd',
				range: { start: 17, end: 29, startLine: 2, endLine: 2 },
			},
		],
		edges: [],
		keys: [],
		problems: [],
		owned: { root: [{ start: 0, end: 29, startLine: 1, endLine: 2 }], sections: [] },
	})
	// the same heading under two parents is two sections with their own id paths, and no problem
	const section = (heading: string, level: number, id: string, idPath: string, line: number) =>
		expect.objectContaining({ heading, level, id, idPath, range: expect.objectContaining({ startLine: line }) })
	const scoped = read(2)
	expect(scoped?.problems).toEqual([])
	expect(scoped?.sections).toEqual([
		section('AGENTS.md', 1, 'agentsmd', 'agentsmd', 2),
		section('Commit Discipline', 2, 'commit-discipline', 'agentsmd/commit-discipline', 4),
		section('References', 3, 'references', 'agentsmd/commit-discipline/references', 6),
		section('Skills', 2, 'skills', 'agentsmd/skills', 8),
		section('References', 3, 'references', 'agentsmd/skills/references', 10),
	])
	// the list item and the paragraph of the fourth example are entries: each bold leading label is the id
	const withEntry = read(3)
	expect(withEntry?.problems).toEqual([])
	const idPath = 'implementation-notes/UC7.1'
	expect(withEntry?.entries).toEqual([
		expect.objectContaining({ kind: 'list-item', id: 'UC7.1', idPath, section: 0 }),
		expect.objectContaining({ kind: 'paragraph', id: 'R7', idPath: 'implementation-notes/R7', section: 0 }),
	])
	const entryItems = [...(withEntry?.sections ?? []), ...(withEntry?.entries ?? [])]
	expect(matchSection(entryItems, idPath).status).toBe('found')
	// the last example is a whole file in Prettier's form, a blank line between each heading and its annotation, and it
	// declares `#setup`, so that edge resolves; its two file edges stay unchecked until a lookup reads them
	const notes = { start: 18, end: 27, startLine: 3, endLine: 4 }
	const implementation = { start: 27, end: 116, startLine: 5, endLine: 8 }
	const setup = { start: 116, end: 125, startLine: 9, endLine: 9 }
	expect(asBefore(read(4))).toEqual({
		path: skill,
		version: '0.1',
		versionLine: 1,
		parsedVersion: { segments: ['0', '1'] },
		optIn: 'comment',
		sections: [
			{ heading: 'Notes', level: 1, id: 'notes', idPath: 'notes', range: notes },
			{
				heading: 'Implementation notes',
				level: 2,
				id: 'implementation-notes',
				idPath: 'notes/implementation-notes',
				range: implementation,
			},
			{ heading: 'Setup', level: 2, id: 'setup', idPath: 'notes/setup', unit: true, name: 'setup', range: setup },
		],
		edges: [
			{
				section: 1,
				target: 'references/api.md',
				path: 'skills/example/references/api.md',
				parsed: { kind: 'path', file: 'references/api.md', invalid: false },
				status: 'unchecked',
				line: 7,
			},
			{
				section: 1,
				target: '#setup',
				path: skill,
				id: 'setup',
				parsed: {
					kind: 'path',
					file: '',
					address: { names: [], id: 'setup', entryId: { segments: ['setup'] }, identifier: false },
					invalid: false,
				},
				status: 'resolved',
				line: 7,
			},
			{
				section: 1,
				target: 'src/client.ts',
				path: 'skills/example/src/client.ts',
				parsed: { kind: 'path', file: 'src/client.ts', invalid: false },
				status: 'unchecked',
				line: 7,
			},
		],
		keys: [],
		problems: [],
		owned: {
			root: [{ start: 0, end: 116, startLine: 1, endLine: 8 }],
			sections: [{ section: 2, ranges: [setup], reach: setup }],
		},
	})
})

it('E17: an id section reaches its whole subtree, and owns only the text no nearer id owns', () => {
	const text = [
		'<!-- ail 1.0 -->',
		'# Title',
		'## **A1** A',
		'<!-- c -->',
		'text a',
		'### **A2** Own',
		'<!-- c -->',
		'text own',
		'#### Deeper',
		'### Plain',
		'## B',
		'',
	].join('\n')
	const model = parseInstructionFile(text, skill)
	const of = (id: string) => model?.owned.sections.find((entry) => model.sections[entry.section]?.id === id)
	const lines = (ranges: { startLine: number; endLine: number }[] | undefined) =>
		ranges?.map((range) => [range.startLine, range.endLine])
	// A1 reaches its own text, A2 (which is a unit), Deeper, and Plain, up to B
	expect([of('A1')?.reach.startLine, of('A1')?.reach.endLine]).toEqual([3, 10])
	expect(of('A1')?.reach.end).toBe(model?.sections[4]?.range.end)
	// but owns neither A2 nor Deeper, which A2 owns, and owns Plain again after them
	expect(lines(of('A1')?.ranges)).toEqual([
		[3, 5],
		[10, 10],
	])
	expect(lines(of('A2')?.ranges)).toEqual([[6, 9]])
	expect([of('A2')?.reach.startLine, of('A2')?.reach.endLine]).toEqual([6, 9])
	// each piece of text belongs to exactly one id, or to the root
	const owners = [...(model?.owned.root ?? []), ...(model?.owned.sections.flatMap((entry) => entry.ranges) ?? [])]
	expect(owners.reduce((size, range) => size + range.end - range.start, 0)).toBe(text.length)
})

it('E18: reads a setext heading after a fence, a setext heading, or a rule, and one of more than one line', () => {
	const heads = (body: string) =>
		parseInstructionFile(`<!-- ail 1.0 -->\n${body}`, skill)?.sections.map((s) => [s.heading, s.id])
	expect(heads('Intro\n=====\nSetup\n-----\n<!-- c -->\n')).toEqual([
		['Intro', 'intro'],
		['Setup', 'setup'],
	])
	expect(heads('```\ncode\n```\nTitle\n---\n<!-- c -->\n')).toEqual([['Title', 'title']])
	expect(heads('***\nTitle\n---\n')).toEqual([['Title', 'title']])
	expect(heads('\nImplementation\nnotes\n---\n<!-- c -->\n')).toEqual([['Implementation notes', 'implementationnotes']])
	// text that continues a list item or a quote is not a heading's text
	expect(heads('- item\n  more\n---\n> quote\nlazy\n---\n')).toEqual([])
})

it('E19: a comment ends at its first `-->`, and text after an annotation there is reported', () => {
	const model = (body: string) => parseInstructionFile(`<!-- ail 1.0 -->\n${body}`, skill)
	expect(model('<!--\n## Old section\n--> (old)\n## Kept\n')?.sections.map((s) => s.heading)).toEqual(['Kept'])
	const trailing = model('## A\n<!-- ail owner: me --> <!-- ail depends: #b -->\n')
	expect(trailing?.sections[0]?.id).toBe('a')
	expect(trailing?.problems).toContainEqual(expect.objectContaining({ code: 'trailing-text', section: 0, line: 3 }))
	// the text is not read, though it is an annotation itself, and the annotation still describes the heading
	expect(trailing?.edges).toEqual([])
	// a plain comment with text after it is skipped without a problem
	expect(model('## A\n<!-- note --> text\n')?.problems).toEqual([])
})

it('a backtick fence whose info string holds a backtick is inline code, not a fence', () => {
	const model = parseInstructionFile('<!-- ail 1.0 -->\n```npm i``` installs it\n## Later\n<!-- c -->\n', skill)
	expect(model?.sections.map((s) => [s.heading, s.id])).toEqual([['Later', 'later']])
})

it('reads frontmatter after a byte order mark, and with spaces after its `---` lines', () => {
	const body = 'metadata:\n  ail: "1.0"\n'
	expect(parseInstructionFile(`﻿---\n${body}---\n## A\n<!-- c -->\n`, skill)?.sections[0]?.id).toBe('a')
	expect(parseInstructionFile(`--- \n${body}---\t\n## A\n<!-- c -->\n`, skill)?.sections[0]?.id).toBe('a')
})

it('a `ref:` depends item is a reference edge that names no file, and an invalid id is an invalid target', () => {
	const model = parseInstructionFile(
		'<!-- ail 1.0; depends: ref:style, ref:api#auth, ref:api#123, ref:, x.md -->\n# T\n',
		'skills/s/references/a.md',
	)
	const [whole, section, bad, empty, file] = model?.edges ?? []
	expect(asBefore(whole)).toEqual({
		target: 'ref:style',
		path: 'ref:style',
		reference: 'style',
		parsed: { kind: 'reference', name: 'style', invalid: false },
		status: 'unchecked',
		line: 1,
	})
	expect(section).toMatchObject({ reference: 'api', id: 'auth', status: 'unchecked' })
	expect(bad).toMatchObject({ reference: 'api', status: 'unresolved', reason: 'invalid-target' })
	expect(bad?.id).toBeUndefined()
	expect(empty).toMatchObject({ status: 'unresolved', reason: 'invalid-target' })
	expect(empty?.reference).toBeUndefined()
	// a path edge carries no reference, and the reference edge is not made a path of the folder
	expect(file).toMatchObject({ path: 'skills/s/references/x.md', status: 'unchecked' })
	expect(file?.reference).toBeUndefined()
	expect(whole?.path).not.toContain('skills/s')
})

const lang = '<!-- ail 1.0 -->\n'
const paths = (text: string) => parseInstructionFile(`${lang}${text}`, skill)?.sections.map((item) => item.idPath)

it('E23: an id is unique only under its nearest ancestor with an id, and a section has its id path', () => {
	const model = parseInstructionFile(
		[
			`${lang}# T`,
			'## Commit Discipline',
			'<!-- c -->',
			'### References',
			'<!-- c -->',
			'## Skills',
			'<!-- c -->',
			'### References',
			'<!-- c -->',
			'## Free',
			'### References',
			'<!-- c -->',
			'',
		].join('\n'),
		skill,
	)
	expect(model?.problems).toEqual([])
	expect(model?.sections.map((item) => item.idPath)).toEqual([
		't',
		't/commit-discipline',
		't/commit-discipline/references',
		't/skills',
		't/skills/references',
		't/free',
		't/free/references',
	])
	expect(model?.sections.map((item) => item.id)).toEqual([
		't',
		'commit-discipline',
		'references',
		'skills',
		'references',
		'free',
		'references',
	])
})

it('E24: the same bold ID twice under one parent, or twice at the top, is a duplicate, and the second is not taken', () => {
	for (const text of ['## **A1** A\n### **X1** One\n### **X1** Two\n', '## **A1** A\n\n## **A1** B\n']) {
		const model = parseInstructionFile(`${lang}${text}`, skill)
		expect(model?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
		expect(model?.problems[0]?.message).toContain('under the same parent')
	}
	expect(paths('## **A1** A\n### **X1** One\n### **X1** Two\n')).toEqual(['A1', 'A1/X1', 'A1/x1-two'])
	// two headings with the same anchor are no duplicate until something refers to them
	expect(parseInstructionFile(`${lang}## A\n### X\n### X\n`, skill)?.problems).toEqual([])
})

it('E25: a heading with no letter in it has no id, and is skipped in the id path', () => {
	expect(paths('## A\n### 1.\n#### Deep\n')).toEqual(['a', undefined, 'a/deep'])
})

it('E26: an edge address is a name, or names joined by `/`; an empty or bad segment is an invalid target', () => {
	const model = parseInstructionFile(
		`${lang}## A\n<!-- ail depends: #a/b, other.md#a/b/c, ref:r#a/b, #a//b, #/a, #a/, #a/12, ref:r#a//b -->\n`,
		skill,
	)
	expect(model?.edges.map((edge) => [edge.target, edge.id, edge.reason])).toEqual([
		['#a/b', 'a/b', 'missing-section'],
		['other.md#a/b/c', 'a/b/c', undefined],
		['ref:r#a/b', 'a/b', undefined],
		['#a//b', undefined, 'invalid-target'],
		['#/a', undefined, 'invalid-target'],
		['#a/', undefined, 'invalid-target'],
		['#a/12', undefined, 'invalid-target'],
		['ref:r#a//b', undefined, 'invalid-target'],
	])
})

it('E27: a claim with an empty segment, or one with no letter, is an invalid id', () => {
	for (const value of ['p:a//b', 'p:12']) {
		const model = parseInstructionFile(`${lang}## A\n<!-- ail plugin: ${value} -->\n`, 'AGENTS.md')
		expect(model?.problems.map((problem) => problem.code)).toEqual(['invalid-id'])
		expect(model?.sections[0]?.idPath).toBe('a')
	}
})

it('E28: a file with no duplicate gives the same sections, owned text, and edge resolution as ids unscoped', () => {
	// every id unique across the file: each section's idPath ends with its id, and a bare id still names it
	const model = parseInstructionFile(fixtures.skillWithFrontmatter, skill)
	expect(model?.sections.map((item) => item.id)).toEqual(['example', 'implementation-notes', 'setup'])
	expect(model?.sections.map((item) => item.idPath)).toEqual([
		'example',
		'example/implementation-notes',
		'example/setup',
	])
	expect(model?.owned.sections.map((owned) => owned.section)).toEqual([2])
})

const namespaced = '<!-- ail 1.0 -->\n# T\n\n## D\n<!-- ail plugin: plug:delegation -->\n\n### Rules\n<!-- c -->\n'

it('E29: the comment-form profile takes a namespace on an id with no ancestor id, and the id path begins with it', () => {
	const model = parseInstructionFile(namespaced, 'AGENTS.md')
	expect(model?.problems).toEqual([])
	expect(model?.sections.map((item) => item.id)).toEqual(['t', 'delegation', 'rules'])
	expect(model?.sections.map((item) => item.namespace)).toEqual([undefined, 'plug', undefined])
	expect(model?.sections.map((item) => item.idPath)).toEqual(['t', 'plug:delegation', 'plug:delegation/rules'])
})

it.each(['my_plugin', 'acme.tools', '2fa'])(
	'E33: %s is a namespace in the comment-form profile (E-CODEX-P8)',
	(space) => {
		const model = parseInstructionFile(namespaced.replace('plug:', `${space}:`), 'AGENTS.md')
		expect(model?.problems).toEqual([])
		expect(model?.sections.map((item) => item.namespace)).toEqual([undefined, space, undefined])
		expect(model?.sections[1]?.idPath).toBe(`${space}:delegation`)
	},
)

it.each(['.a', 'a..b', 'a.', 'a b'])('E33: %s is not a namespace', (space) => {
	const model = parseInstructionFile(namespaced.replace('plug:', `${space}:`), 'AGENTS.md')
	expect(model?.problems).toHaveLength(1)
	expect(model?.sections.some((item) => item.namespace !== undefined)).toBe(false)
})

it('E30: an id is unique with its namespace under one parent', () => {
	const model = parseInstructionFile(fixtures.namespacedAgents, 'AGENTS.md')
	expect(model?.problems).toEqual([])
	expect(model?.sections.map((item) => item.idPath)).toEqual([
		'agents',
		'buddy-agent-harness:delegation',
		'buddy-agent-harness:delegation/rules',
		'other-plugin:delegation',
		'agents/delegation',
	])
	const twice = `${fixtures.namespacedAgents}\n## Again\n<!-- ail plugin: other-plugin:delegation -->\n`
	const again = parseInstructionFile(twice, 'AGENTS.md')
	expect(again?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
	expect(again?.sections.at(-1)).toMatchObject({ idPath: 'agents/again' })
	expect(again?.sections.at(-1)?.namespace).toBeUndefined()
})

it('E31: a claim is an invalid id in a file that is no `AGENTS.md` or `CLAUDE.md`, and is read at any depth of one', () => {
	const skill = `---\nname: s\ndescription: d\nmetadata:\n  ail: "1.0"\n---\n# S\n\n## A\n<!-- ail plugin: plug:a -->\n`
	const front = parseInstructionFile(skill, 'skills/s/SKILL.md')
	expect(front?.problems.map((problem) => problem.code)).toEqual(['invalid-id'])
	expect(front?.sections[1]?.namespace).toBeUndefined()
	const nested = parseInstructionFile(
		namespaced.replace('<!-- c -->', '<!-- ail plugin: plug:delegation/rules -->'),
		'AGENTS.md',
	)
	expect(nested?.problems).toEqual([])
	expect(nested?.sections[2]).toMatchObject({ namespace: 'plug', idPath: 'plug:delegation/rules', id: 'rules' })
	expect(parseInstructionFile(namespaced.replace('plug:delegation', 'plug:'), 'AGENTS.md')?.problems).toHaveLength(1)
	const reference = parseInstructionFile(namespaced, 'references/notes.md')
	expect(reference?.problems.map((problem) => problem.code)).toEqual(['invalid-id'])
	expect(reference?.sections[1]?.namespace).toBeUndefined()
	expect(parseInstructionFile(namespaced, 'docs/CLAUDE.md')?.problems).toEqual([])
})

it('E31: an AGENTS.md or CLAUDE.md that opts in through frontmatter takes a claim, and a SKILL.md that does is an invalid id with the profile named', () => {
	const agents = `---\nname: s\ndescription: d\nmetadata:\n  ail: "1.0"\n---\n# S\n\n## A\n<!-- ail plugin: plug:a -->\n`
	for (const path of ['AGENTS.md', 'docs/CLAUDE.md']) {
		const model = parseInstructionFile(agents, path)
		expect(model?.problems).toEqual([])
		expect(model?.sections[1]).toMatchObject({ id: 'a', namespace: 'plug', idPath: 'plug:a' })
	}
	const top = parseInstructionFile(agents, 'skills/s/SKILL.md')
	expect(top?.problems[0]?.message).toContain('is read only in an `AGENTS.md` or `CLAUDE.md` that opts in')
})

it('E39: a section ends before a managed region at the end of the file, so the last section is the text it would be without it', () => {
	const body = '<!-- ail 1.0 -->\n# T\n\n## Last\n<!-- ail plugin: plug:last -->\n\nOne. Two.\n'
	const region = '\n<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
	const without = parseInstructionFile(body, 'AGENTS.md')
	const withRegion = parseInstructionFile(body + region, 'AGENTS.md')
	const text = (source: string, model: typeof without) => {
		const range = model?.sections[1]?.range as { start: number; end: number }
		return source.slice(range.start, range.end).trimEnd()
	}
	expect(text(body + region, withRegion)).toBe(text(body, without))
	expect(withRegion?.sections).toHaveLength(2)
	// (ii) a region that begins before the last heading is never excluded, and no heading is dropped
	const inside = parseInstructionFile(`${body}\n<!-- x:begin -->\n## Inside\n<!-- x:end -->\n`, 'AGENTS.md')
	expect(inside?.sections).toHaveLength(3)
	expect(inside?.problems.map((problem) => problem.code)).toEqual([])
	const middle = parseInstructionFile(`${body}\n<!-- x:begin -->\nText.\n<!-- x:end -->\n\n## After\n`, 'AGENTS.md')
	expect(middle?.sections).toHaveLength(3)
	expect(text(`${body}\n<!-- x:begin -->\nText.\n<!-- x:end -->\n\n## After\n`, middle)).toContain('Text.')
	// a begin comment with no end comment ends nothing
	const open = parseInstructionFile(`${body}\n<!-- x:begin -->\nText.\n`, 'AGENTS.md')
	expect(text(`${body}\n<!-- x:begin -->\nText.\n`, open)).toContain('Text.')
})

it('E33: a second claim on a section is reported, and the section keeps the first', () => {
	const text = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail plugin: plug:delegation -->\n<!-- ail plugin: plug:other -->\n'
	const model = parseInstructionFile(text, 'AGENTS.md')
	expect(model?.problems).toMatchObject([
		{ code: 'conflicting-annotation', section: 1 },
		{ code: 'multiple-comments', section: 1 },
	])
	expect(model?.sections[1]?.idPath).toBe('plug:delegation')
})

it('E32: a file with no namespace is read as before', () => {
	const model = parseInstructionFile(fixtures.skillWithFrontmatter, skill)
	expect(model?.sections.some((item) => item.namespace !== undefined)).toBe(false)
	expect(model?.sections.map((item) => item.idPath)).toEqual([
		'example',
		'example/implementation-notes',
		'example/setup',
	])
})

/** A model, or a part of one, without the fields that say where its parts are written and whether a use is a mention. */
function asBefore(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(asBefore)
	if (typeof value !== 'object' || value === null) return value
	const added = ['valueRange', 'itemRanges', 'fromRanges', 'sealRanges', 'pluginRanges']
	// `range` is new on an edge and on a key; a section and an entry had theirs.
	if ('target' in value) added.push('kind', 'range')
	if ('values' in value) added.push('range')
	return Object.fromEntries(
		Object.entries(value)
			.filter(([name]) => !added.includes(name))
			.map(([name, inner]) => [name, asBefore(inner)]),
	)
}

describe('managed regions at the end of an always-loaded file', () => {
	const body = '<!-- ail 1.0 -->\n# T\n\n## Last\n<!-- ail plugin: plug:last -->\n\nOne. Two.\n'
	const lastText = (source: string) => {
		const model = parseInstructionFile(source, 'AGENTS.md')
		const range = model?.sections[1]?.range as { start: number; end: number }
		return { model, text: source.slice(range.start, range.end).trimEnd() }
	}

	it('E69: every consecutive trailing region is excluded, whitespace inside either comment is free, and each is named by an info problem', () => {
		const regions = '\n<!--x:begin-->\nA.\n<!--  x:end  -->\n\n<!-- y:begin -->\nB.\n<!-- y:end -->\n'
		const { model, text } = lastText(body + regions)
		expect(text).toBe(lastText(body).text)
		expect(model?.problems.map((problem) => problem.code)).toEqual(['excluded-region', 'excluded-region'])
		expect(model?.trailingRegion).toMatchObject({ startLine: 9 })
		// text between the two regions makes only the later one trailing
		const apart = lastText(
			`${body}\n<!-- x:begin -->\nA.\n<!-- x:end -->\n\nBetween.\n\n<!-- y:begin -->\n<!-- y:end -->\n`,
		)
		expect(apart.text).toContain('Between.')
		expect(apart.text).not.toContain('y:begin')
		expect(apart.model?.problems).toHaveLength(1)
	})

	it('E69: a last section whose own body is a comment pair is cut, and the info problem says so', () => {
		const { text, model } = lastText(`${body}\n<!-- list:begin -->\n- a\n- b\n<!-- list:end -->\n`)
		expect(text).not.toContain('- a\n')
		expect(model?.problems[0]).toMatchObject({ code: 'excluded-region' })
		expect(model?.problems[0]?.message).toContain('list:begin')
	})

	it('E70: a file that is not in the always-loaded profile keeps the region in its section', () => {
		const source = `${body.replace('<!-- ail plugin: plug:last -->\n', '')}\n<!-- x:begin -->\nA.\n<!-- x:end -->\n`
		const reference = parseInstructionFile(source, 'references/notes.md')
		const range = reference?.sections[1]?.range as { start: number; end: number }
		expect(source.slice(range.start, range.end)).toContain('x:end')
		expect(reference?.trailingRegion).toBeUndefined()
		expect(reference?.problems).toEqual([])
	})
})

describe('front matter given from outside the text (R32, R33, instruction-model#UC2.2)', () => {
	const body = '# Guide\n\nRoot.\n\n## Tone\n<!-- c -->\n\nTone text.\n'
	const ref = 'ref:voice.guide'

	it('E34: reads the opt-in and the edges from the given front matter, with the spans of the text', () => {
		const given = { metadata: { ail: '1.0', 'ail.depends': 'other.md' } }
		const model = parseInstructionFile(body, ref, given)
		expect(model?.optIn).toBe('frontmatter')
		expect(model?.version).toBe('1.0')
		expect(model?.edges.map((edge) => edge.target)).toEqual(['other.md'])
		expect(model?.sections[1]).toMatchObject({ id: 'tone', range: { start: body.indexOf('## Tone'), startLine: 5 } })
	})

	it('E34: the comment form does not opt in a file with given front matter, and the front matter without an opt-in does not either', () => {
		const comment = `<!-- ail 1.0 -->\n${body}`
		expect(parseInstructionFile(comment, ref, { description: 'x' })).toBeUndefined()
		expect(parseInstructionFile(comment, ref, { metadata: { other: 1 } })).toBeUndefined()
		// a given `metadata` that is not a map contributes nothing, so it makes no front matter (E37)
		expect(parseInstructionFile(comment, ref, { metadata: 'plain' })?.optIn).toBe('comment')
		expect(parseInstructionFile(comment, ref, { metadata: 'plain', description: 'x' })).toBeUndefined()
		// with no front matter given, the comment form opts in as it always did
		expect(parseInstructionFile(comment, ref)?.optIn).toBe('comment')
	})
})

describe('front matter that holds only record keys (R33, R34, K11)', () => {
	const body = '# Guide\n\n## Tone\n<!-- c -->\n\nTone text.\n'
	const comment = '<!-- ail 1.0 -->\n'

	it('E35: a file whose own front matter holds only record keys opts in with the comment form, and reads its sections', () => {
		for (const front of [
			'notice: "Do not edit."',
			'merge: replace\nextends: [default]',
			'sources: [a]\nrequest: x\naliases: [y]\ndeclined: true',
		]) {
			const model = parseInstructionFile(`---\n${front}\n---\n${comment}${body}`, 'guide.md')
			expect(model?.optIn).toBe('comment')
			expect(model?.version).toBe('1.0')
			expect(model?.sections.map((item) => item.id)).toEqual(['guide', 'tone'])
		}
	})

	it('E35: a key that is not a record key makes front matter count, so the comment form does not opt in', () => {
		expect(parseInstructionFile(`---\nnotice: x\ndescription: d\n---\n${comment}${body}`, 'guide.md')).toBeUndefined()
		const declared = '---\nnotice: x\nmetadata:\n  ail: "1.0"\n---\n'
		expect(parseInstructionFile(`${declared}${body}`, 'guide.md')?.optIn).toBe('frontmatter')
	})

	it('E36: a file whose own front matter holds no key at all opts in with the comment form, and its ranges start after the block', () => {
		for (const front of ['---\n---\n', '---\n\n---\n', '---\n{}\n---\n', '---\n# nothing\n---\n']) {
			const model = parseInstructionFile(`${front}${comment}${body}`, 'guide.md')
			expect(model?.optIn, JSON.stringify(front)).toBe('comment')
			expect(
				model?.sections.map((item) => item.id),
				JSON.stringify(front),
			).toEqual(['guide', 'tone'])
			expect(model?.owned.root[0]?.start, JSON.stringify(front)).toBe(front.length)
		}
	})

	it('E37: front matter that is not a YAML mapping, or a metadata that is not a map, counts as none, so the comment form opts in', () => {
		for (const front of ['key: [unclosed', '- a', 'hello', 'metadata:', 'metadata: x', 'metadata: x\nnotice: n']) {
			const text = `---\n${front}\n---\n${comment}${body}`
			const model = parseInstructionFile(text, 'guide.md')
			expect(model?.optIn, JSON.stringify(front)).toBe('comment')
			expect(model?.version, JSON.stringify(front)).toBe('1.0')
			expect(
				model?.sections.map((item) => item.id),
				JSON.stringify(front),
			).toEqual(['guide', 'tone'])
			expect(model?.owned.root[0]?.start, JSON.stringify(front)).toBe(`---\n${front}\n---\n`.length)
		}
		// a `metadata` that is not a map beside another key: the other key still makes the front matter count
		expect(parseInstructionFile(`---\nmetadata: x\ndescription: d\n---\n${comment}${body}`, 'guide.md')).toBeUndefined()
		// an empty map is a map, so it makes the front matter count (reference R175 drops only one that is not a map)
		expect(parseInstructionFile(`---\nmetadata: {}\n---\n${comment}${body}`, 'guide.md')).toBeUndefined()
	})

	it('E38: a front matter block closed by `...` is front matter, as the reference parser reads it', () => {
		expect(parseInstructionFile(`---\ndescription: d\n...\n${comment}${body}`, 'guide.md')).toBeUndefined()
		const declared = parseInstructionFile(`---\nmetadata:\n  ail: "1.0"\n...\n${body}`, 'guide.md')
		expect(declared?.optIn).toBe('frontmatter')
		expect(declared?.sections.map((item) => item.id)).toEqual(['guide', 'tone'])
		const noted = parseInstructionFile(`---\nnotice: n\n...\n${comment}${body}`, 'guide.md')
		expect(noted?.optIn).toBe('comment')
		expect(noted?.owned.root[0]?.start).toBe('---\nnotice: n\n...\n'.length)
	})
})

describe('the ail tag, entries, and prefixed keys', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const read = (body: string, path = skill) => parseInstructionFile(`${head}${body}`, path)

	it('E40: a comment without the tag is never an annotation, whatever keys it holds', () => {
		const tagged = read('## A\n<!-- c -->\n\nText.\n')
		const withOthers = read(
			'## A\n<!-- toc: false -->\n<!-- c -->\n<!-- id: b; depends: #zzz -->\n\nText.\n<!-- owner: me -->\n',
		)
		// the model is as if the untagged comments were absent, apart from the lines they take
		expect(withOthers?.sections.map((section) => section.id)).toEqual(tagged?.sections.map((section) => section.id))
		expect(withOthers?.edges).toEqual([])
		expect(withOthers?.keys).toEqual([])
		expect(withOthers?.entries).toBeUndefined()
		expect(withOthers?.problems).toEqual([])
	})

	it('E41: a paragraph and a list item each take an id from their bold label, and each address names it', () => {
		const text = [
			'## A',
			'<!-- c -->',
			'',
			'**UC7.1** First paragraph.',
			'<!-- ail owner: me -->',
			'',
			'- **UC7.2** item one',
			'  continued',
			'- **T2** item two',
			'  - **N1** nested',
			'1. **N3** numbered',
			'',
			'Plain paragraph.',
			'',
		].join('\n')
		const model = read(text)
		expect(model?.entries).toMatchObject([
			{ kind: 'paragraph', section: 1, line: 7, id: 'UC7.1', idPath: 't/a/UC7.1' },
			{ kind: 'list-item', section: 1, line: 10, id: 'UC7.2', idPath: 't/a/UC7.2' },
			{ kind: 'list-item', section: 1, line: 12, id: 'T2', idPath: 't/a/T2' },
			{ kind: 'list-item', section: 1, line: 13, id: 'N1', idPath: 't/a/N1' },
			{ kind: 'list-item', section: 1, line: 14, id: 'N3', idPath: 't/a/N3' },
		])
		expect(model?.problems).toEqual([])
		// R57: each entry has a source range, the paragraph's lines to its annotation, or the whole list item
		expect(model?.entries?.map((entry) => [entry.range.startLine, entry.range.endLine])).toEqual([
			[7, 8],
			[10, 11],
			[12, 13],
			[13, 13],
			[14, 14],
		])
		// the address `#<section path>/<entry id>`, or a trailing part of it, finds the entry
		const items = [...(model?.sections ?? []), ...(model?.entries ?? [])]
		expect(matchSection(items, 'a/UC7.1')).toMatchObject({ status: 'found' })
		expect(items[(matchSection(items, 'a/UC7.1') as { index: number }).index]).toMatchObject({ id: 'UC7.1' })
		expect(matchSection(items, 'UC7.2')).toMatchObject({ status: 'found' })
		expect(matchSection(items, 'a/UC9')).toEqual({ status: 'none' })
		// an entry changes nothing in the sections or what they own
		expect(model?.sections.map((section) => section.id)).toEqual(['t', 'a'])
		expect(model?.owned.sections).toEqual([])
	})

	it('E42: a tagged comment that follows no heading, paragraph, or list item line describes nothing', () => {
		const model = read(
			[
				'## A',
				'<!-- c -->',
				'',
				'Text.',
				'',
				'<!-- ail owner: after-blank -->',
				'',
				'- item',
				'<!-- ail owner: unindented -->',
				'- another',
				'',
				'> quoted',
				'<!-- ail owner: after-quote -->',
				'',
				'```',
				'Fenced.',
				'<!-- ail owner: in-fence -->',
				'```',
				'<!-- ail owner: after-fence -->',
				'',
			].join('\n'),
		)
		expect(model?.entries).toBeUndefined()
		expect(model?.sections.map((section) => section.id)).toEqual(['t', 'a'])
		expect(model?.keys).toEqual([])
		// R43: each one is skipped and reported, with its line
		expect(model?.problems.map((problem) => [problem.code, problem.line])).toEqual([
			['unplaced-annotation', 9],
			['unplaced-annotation', 12],
			['unplaced-annotation', 16],
			['unplaced-annotation', 22],
		])
	})

	it('E43: two entries of one section with the same id are a duplicate, and the later one does not carry it', () => {
		const model = read('## A\n<!-- c -->\n\n**X1** One.\n<!-- c -->\n\n**X1** Two.\n<!-- c -->\n')
		expect(model?.problems).toMatchObject([{ code: 'duplicate-id', section: 1, line: 10 }])
		expect(model?.problems[0]?.message).toContain('line 7')
		expect(model?.entries?.map((entry) => entry.id)).toEqual(['X1', undefined])
		// the same id in two sections is two entries
		const two = read('## A\n\n**X1** One.\n\n## B\n\n**X1** Two.\n')
		expect(two?.problems).toEqual([])
		expect(two?.entries?.map((entry) => entry.idPath)).toEqual(['t/a/X1', 't/b/X1'])
	})

	it('E44: an entry id equal to the bold ID of a section nested under the same parent is a duplicate', () => {
		const entryFirst = read('## A\n<!-- c -->\n\n**R1** One.\n<!-- c -->\n\n### **R1** R\n<!-- c -->\n')
		expect(entryFirst?.problems).toMatchObject([{ code: 'duplicate-id', section: 2, line: 10 }])
		expect(entryFirst?.sections.map((section) => section.id)).toEqual(['t', 'a', 'r1-r'])
		const sectionFirst = read('## A\n\n### **R1** R\n\n## B\n\n**R1** One.\n')
		expect(sectionFirst?.problems).toEqual([])
	})

	it('E45: a bold text with a namespace declares no entry, and an entry under a claimed section gets the namespace', () => {
		expect(read('## A\n\n**plug:x** One.\n', 'AGENTS.md')?.entries).toBeUndefined()
		const namespaced = read('## A\n<!-- ail plugin: plug:a -->\n\n**X1** One.\n', 'AGENTS.md')
		expect(namespaced?.entries).toMatchObject([{ id: 'X1', idPath: 'plug:a/X1' }])
	})

	it("E46: an entry's depends are edges from it, resolved against sections and entries as a section's are", () => {
		const model = read(
			[
				'## A',
				'<!-- c -->',
				'',
				'**U1** One.',
				'<!-- ail depends: #a/U2, #nope, other.md, #R1 -->',
				'',
				'**U2** Two.',
				'<!-- c -->',
				'',
				'### **R1** R',
				'<!-- c -->',
				'',
				'## B',
				'<!-- ail depends: #U1 -->',
				'### **R1** R',
				'<!-- c -->',
				'',
			].join('\n'),
		)
		expect(model?.edges.map((edge) => [edge.section, edge.entry, edge.target, edge.status, edge.reason])).toEqual([
			[1, 0, '#a/U2', 'resolved', undefined],
			[1, 0, '#nope', 'unresolved', 'missing-section'],
			[1, 0, 'other.md', 'unchecked', undefined],
			[1, 0, '#R1', 'unresolved', 'ambiguous'],
			[3, undefined, '#U1', 'resolved', undefined],
		])
		expect(model?.problems.map((problem) => [problem.code, problem.section, problem.line])).toEqual([
			['unresolved-edge', 1, 8],
			['unresolved-edge', 1, 8],
		])
		// an edge of a section carries no entry, and an edge of the file neither section nor entry
		expect(model?.edges[4]).not.toHaveProperty('entry')
	})

	it('E47: an entry takes every heading above it in its address, and one before any heading takes none', () => {
		const model = parseInstructionFile(
			'<!-- ail 1.0 -->\n**T1** Root text.\n\n# T\n\n**L1** Before.\n\n## A\n\n### Inner\n\n**I1** In.\n\n### Other\n\n**I1** In.\n',
			skill,
		)
		expect(model?.entries?.map((block) => [block.section, block.idPath])).toEqual([
			[undefined, 'T1'],
			[0, 't/L1'],
			[2, 't/a/inner/I1'],
			[3, 't/a/other/I1'],
		])
		expect(model?.problems).toEqual([])
	})

	it("E48: a prefixed key is kept as another tool's, on a section or an entry, and changes nothing else", () => {
		const model = read('## A\n<!-- ail sdd.state: ready, draft -->\n\n**N1** Text.\n<!-- ail sdd.note: x -->\n')
		expect(asBefore(model?.keys)).toEqual([
			{ key: 'sdd.state', values: ['ready', 'draft'], section: 1, line: 5 },
			{ key: 'sdd.note', values: ['x'], section: 1, entry: 0, line: 8 },
		])
		expect(model?.problems).toEqual([])
		expect(model?.entries).toMatchObject([{ id: 'N1' }])
		// an `x-` key is no longer reserved: it is an unknown bare key kept as one
		const bare = read('## A\n<!-- ail x-tool: on -->\n')
		expect(bare?.keys).toMatchObject([{ key: 'x-tool', values: ['on'] }])
		expect(bare?.problems).toEqual([])
	})

	it('E49: before the first heading the annotation may carry a version and entries; a bare version elsewhere is not read', () => {
		const file = parseInstructionFile('<!-- ail 1.0; depends: references/api.md; owner: me -->\n# T\n', 'AGENTS.md')
		expect(file).toMatchObject({ version: '1.0', optIn: 'comment' })
		expect(file?.edges).toMatchObject([{ target: 'references/api.md', status: 'unchecked' }])
		expect(file?.edges[0]).not.toHaveProperty('section')
		expect(asBefore(file?.keys)).toEqual([{ key: 'owner', values: ['me'], line: 1 }])
		// in two comments
		expect(parseInstructionFile('<!-- ail depends: a.md -->\n<!-- ail 1.0 -->\n# T\n', 'AGENTS.md')).toMatchObject({
			version: '1.0',
			edges: [{ target: 'a.md' }],
		})
		// entries alone, with no version, do not opt in
		expect(parseInstructionFile('<!-- ail depends: a.md -->\n# T\n', 'AGENTS.md')).toBeUndefined()
		// a bare version after a heading or an entry opts nothing in and is reported
		expect(parseInstructionFile('# T\n<!-- ail 1.0 -->\n', 'AGENTS.md')).toBeUndefined()
		const late = read('## A\n<!-- ail 2.0 -->\n\nText.\n<!-- ail 3.0 -->\n')
		expect(late?.version).toBe('1.0')
		expect(late?.problems.map((problem) => [problem.code, problem.line])).toEqual([
			['unplaced-version', 5],
			['unplaced-version', 8],
		])
		expect(late?.sections[1]?.id).toBe('a')
	})

	it('E50: in front matter the opt-in is `metadata.ail` and the file edges are `metadata.ail.depends`, flat string keys', () => {
		const model = parseInstructionFile(
			'---\nname: x\nmetadata:\n  ail: "1.0"\n  ail.depends: a.md, b.md#top\n---\n# T\n',
			'skills/s/SKILL.md',
		)
		expect(model).toMatchObject({ version: '1.0', optIn: 'frontmatter' })
		expect(model?.edges.map((edge) => [edge.target, edge.line])).toEqual([
			['a.md', 5],
			['b.md#top', 5],
		])
		const list = parseInstructionFile('---\nmetadata:\n  ail: "1.0"\n  ail.depends: [a.md, b.md]\n---\n# T\n', 'S.md')
		expect(list?.edges.map((edge) => edge.path)).toEqual(['a.md', 'b.md'])
		// the old file-wide key is no longer read, and neither is a nested map
		const old = parseInstructionFile('---\nmetadata:\n  ail: "1.0"\n  depends: a.md\n---\n# T\n', 'S.md')
		expect(old?.edges).toEqual([])
		expect(parseInstructionFile('---\nmetadata:\n  ail:\n    depends: a.md\n---\n# T\n', 'S.md')).toBeUndefined()
	})

	it('E51: the untagged comment and `metadata.instruction-lang` are not read, with no fallback', () => {
		expect(parseInstructionFile('<!-- instruction-lang: 1.0 -->\n# T\n', 'AGENTS.md')).toBeUndefined()
		expect(parseInstructionFile('<!-- instruction-lang: 1.0; depends: a.md -->\n# T\n', 'AGENTS.md')).toBeUndefined()
		expect(
			parseInstructionFile('---\nname: x\nmetadata:\n  instruction-lang: "1.0"\n---\n# T\n', skill),
		).toBeUndefined()
		expect(
			parseInstructionFile('---\nname: x\nmetadata:\n  instruction-lang: "1.0"\n  ail: "1.0"\n---\n# T\n', skill),
		).toMatchObject({
			version: '1.0',
		})
		// in a tagged file the untagged forms add nothing
		const mixed = read('## A\n<!-- id: a -->\n<!-- depends: #a -->\n')
		expect(mixed?.keys).toEqual([])
		expect(mixed?.edges).toEqual([])
	})

	it('E52: each design example, in its tagged form, gives the model of its untagged form, and its entries are found by address', () => {
		for (const example of designExamples()) {
			expect(example.text, example.section).not.toMatch(/instruction-lang|<!--\s*(id|depends):/)
		}
		const model = parseInstructionFile(
			'<!-- ail 1.0 -->\n# T\n\n## Implementation notes\n\n**UC7.1** Step one.\n',
			skill,
		)
		const items = [...(model?.sections ?? []), ...(model?.entries ?? [])]
		expect(matchSection(items, 'implementation-notes/UC7.1').status).toBe('found')
	})
})

describe('where an annotation describes, and what an entry id may be', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- c -->\n\n'
	const read = (body: string, path = skill) => parseInstructionFile(`${head}${body}`, path)
	const unplaced = (model: ReturnType<typeof read>) =>
		model?.problems.filter((problem) => problem.code === 'unplaced-annotation').map((problem) => problem.line)

	it('E53: an annotation after a table, a code block, an HTML block, or a quote describes nothing (R58, instruction-model#UC9.8)', () => {
		const cases: [string, string][] = [
			['a table', '| a | b |\n| - | - |\n| 1 | 2 |\n<!-- ail id: t -->\n'],
			['indented code', '    code\n<!-- ail id: t -->\n'],
			['an HTML block', '<div>\nhtml\n</div>\n<!-- ail id: t -->\n'],
			['a quote', '> quoted\n<!-- ail id: t -->\n'],
			['a fenced block', '```\ncode\n```\n<!-- ail id: t -->\n'],
		]
		for (const [what, body] of cases) {
			const model = read(body)
			expect(model?.entries, what).toBeUndefined()
			expect(unplaced(model), what).toHaveLength(1)
		}
		// a paragraph right before the table still is a paragraph of its own
		const paragraph = read('**P1** Text.\n<!-- c -->\n\n| a | b |\n| - | - |\n')
		expect(paragraph?.entries?.map((entry) => entry.id)).toEqual(['P1'])
		expect(unplaced(paragraph)).toEqual([])
	})

	it('E53: a list item takes an annotation only on its own indented line at its end, not amid its content (R58)', () => {
		const amid = read('- one\n  <!-- ail id: amid -->\n  more of one\n')
		expect(amid?.entries).toBeUndefined()
		expect(unplaced(amid)).toEqual([8])
		const end = read('- **E1** one\n  more of one\n  <!-- ail depends: #a -->\n')
		expect(end?.entries?.map((entry) => entry.id)).toEqual(['E1'])
		expect(end?.edges).toHaveLength(1)
		expect(unplaced(end)).toEqual([])
		// two annotation lines at the end both describe the item
		const two = read('- **E1** one\n  <!-- ail depends: #a -->\n  <!-- ail depends: #b -->\n')
		expect(two?.entries?.map((entry) => entry.id)).toEqual(['E1'])
		expect(two?.edges).toHaveLength(2)
		expect(unplaced(two)).toEqual([])
		// an item with a nested item: its annotation after the nested item is at its end
		const nested = read('- **E1** outer\n  - inner\n  <!-- ail depends: #a -->\n- next\n')
		expect(nested?.entries?.map((entry) => [entry.id, entry.range.startLine, entry.range.endLine])).toEqual([
			['E1', 7, 9],
		])
	})

	it('E54: an entry id is one to three capitals and a number, and `.` joins further numbers (R59)', () => {
		for (const id of ['UC7.1', 'UC7', 'A1', 'R12.3.4']) {
			expect(read(`**${id}** Text.\n`)?.entries?.[0]?.id, id).toBe(id)
		}
		for (const id of ['UC.', 'a.b.c', 'ABCD1', '7.1', 'uc1', 'UC7.1-a']) {
			expect(read(`**${id}** Text.\n`)?.entries, id).toBeUndefined()
		}
	})

	it('E55: entries that would get the same address are a duplicate, and those of two subsections are not (R56, R49, instruction-model#UC9.5)', () => {
		const same = read('**X1** One.\n\n**X1** Two.\n')
		expect(same?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
		// a subsection gives its own prefix, so the same id is no duplicate
		const own = read('**X1** One.\n\n### Sub\n\n**X1** Two.\n')
		expect(own?.problems).toEqual([])
		expect(own?.entries?.map((entry) => entry.idPath)).toEqual(['t/a/X1', 't/a/sub/X1'])
		// before any heading, entries share the file root
		const root = parseInstructionFile('<!-- ail 1.0 -->\n\n**X1** One.\n\n**X1** Two.\n', skill)
		expect(root?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
	})

	it('E56: the model names an annotated paragraph or list item an entry, and a `key: value` part a key (R60)', () => {
		const model = read('**X1** Text.\n<!-- ail owner: me -->\n')
		expect(model?.entries).toMatchObject([{ kind: 'paragraph', id: 'X1' }])
		expect(model?.keys).toMatchObject([{ key: 'owner', values: ['me'], entry: 0 }])
		const keyed = read('## B\n<!-- ail owner: me -->\n')
		expect(keyed?.keys).toMatchObject([{ key: 'owner', values: ['me'] }])
		expect(model?.entries?.[0]).not.toHaveProperty('key')
	})

	it('E57: a loose list item takes its own indented last line after a blank line, and a paragraph takes none (R58, instruction-model#UC9.8)', () => {
		const loose = read(
			'- **E1** one\n\n  more of one\n\n  <!-- ail depends: #a -->\n\n- **E2** two\n\n  <!-- ail depends: #b -->\n',
		)
		expect(loose?.entries?.map((entry) => [entry.kind, entry.id])).toEqual([
			['list-item', 'E1'],
			['list-item', 'E2'],
		])
		expect(unplaced(loose)).toEqual([])
		// a blank line and then a comment at the margin is no item's own line, and neither is one after a paragraph
		const margin = read('- one\n\n<!-- ail id: lost -->\n')
		expect(margin?.entries).toBeUndefined()
		expect(unplaced(margin)).toHaveLength(1)
		const paragraph = read('Text.\n\n<!-- ail id: lost -->\n')
		expect(paragraph?.entries).toBeUndefined()
		expect(unplaced(paragraph)).toHaveLength(1)
	})

	it('E58: a tagged comment before the first heading of a file that opts in through front matter warns (R43, R21)', () => {
		const text = (lead: string) => `---\nname: s\nmetadata:\n  ail: "1.0"\n---\n${lead}# T\n\n## A\n<!-- c -->\n`
		const lost = parseInstructionFile(text('<!-- ail depends: missing.md; id: q -->\n'), 'AGENTS.md')
		expect(lost?.edges).toEqual([])
		expect(lost?.problems.map((problem) => [problem.code, problem.line])).toEqual([['unplaced-annotation', 6]])
		const version = parseInstructionFile(text('<!-- ail 1.0 -->\n'), 'AGENTS.md')
		expect(version?.problems.map((problem) => [problem.code, problem.line])).toEqual([['unplaced-annotation', 6]])
		// an untagged comment is another tool's, and an annotated paragraph before the heading is placed
		const other = parseInstructionFile(text('<!-- toc: false -->\n**X1** Text.\n\n'), 'AGENTS.md')
		expect(other?.problems).toEqual([])
		expect(other?.entries).toMatchObject([{ id: 'X1' }])
	})
})

it('E59: the layout gives each comment its lines, its annotation, and what it annotates, beside the model', () => {
	const text =
		'\uFEFF<!-- ail 1.0 -->\r\n# T\r\n\r\nTitle\r\n---\r\n<!-- toc -->\r\n<!-- ail id: a;\r\n depends: #a -->\r\n\r\nText.\r\n<!-- ail id: p --> after\r\n\r\n- one\r\n  <!-- ail id: one -->\r\n\r\n<!-- ail id: lost -->\r\n'
	const read = readInstructionLayout(text, 'AGENTS.md')
	expect(read?.model).toEqual(parseInstructionFile(text, 'AGENTS.md'))
	const layout = read?.layout
	expect(layout?.lines[0]).toBe('<!-- ail 1.0 -->')
	expect(layout?.body).toBe(0)
	// a setext heading takes two lines
	expect(layout?.headings).toEqual([
		{ line: 1, last: 1 },
		{ line: 3, last: 4 },
	])
	expect(layout?.comments).toEqual([
		{ start: 0, end: 0, text: '<!-- ail 1.0 -->', annotation: { version: '1.0', keys: [] }, target: { kind: 'file' } },
		{ start: 5, end: 5, text: '<!-- toc -->', anchor: { kind: 'heading', line: 3, last: 4 } },
		{
			start: 6,
			end: 7,
			text: '<!-- ail id: a;\n depends: #a -->',
			annotation: {
				keys: [
					{ key: 'id', items: ['a'] },
					{ key: 'depends', items: ['#a'] },
				],
			},
			anchor: { kind: 'heading', line: 3, last: 4 },
			target: { kind: 'section', section: 1 },
		},
		{
			start: 10,
			end: 10,
			text: '<!-- ail id: p -->',
			trailing: 'after',
			annotation: { keys: [{ key: 'id', items: ['p'] }] },
			anchor: { kind: 'paragraph', line: 9 },
			target: { kind: 'entry', entry: 0 },
		},
		{
			start: 13,
			end: 13,
			text: '<!-- ail id: one -->',
			annotation: { keys: [{ key: 'id', items: ['one'] }] },
			anchor: { kind: 'list-item', line: 12 },
			target: { kind: 'entry', entry: 1 },
		},
		// a tagged comment the model skips annotates nothing
		{ start: 15, end: 15, text: '<!-- ail id: lost -->', annotation: { keys: [{ key: 'id', items: ['lost'] }] } },
	])
	expect(readInstructionLayout('# Plain\n', 'AGENTS.md')).toBeUndefined()
})

it('E59: with front matter, every line of the file is given and the body index points past it', () => {
	const text = '---\r\nmetadata:\r\n  ail: "1.0"\r\n---\r\n# S\r\n\r\nText.\r\n<!-- ail id: p -->\r\n'
	const layout = readInstructionLayout(text, 'skills/s/SKILL.md')?.layout
	expect(layout?.lines).toEqual([
		'---',
		'metadata:',
		'  ail: "1.0"',
		'---',
		'# S',
		'',
		'Text.',
		'<!-- ail id: p -->',
		'',
	])
	expect(layout?.body).toBe(4)
	expect(layout?.headings).toEqual([{ line: 4, last: 4 }])
	expect(layout?.comments).toMatchObject([{ start: 7, end: 7, text: '<!-- ail id: p -->' }])
})

it('E59: a lone carriage return ends a line as a line feed does, so the layout lines are split as the model reads them', () => {
	const text = '<!-- ail 1.0 -->\r# T\r\r## A\r<!-- ail id: a -->\rBody.\r'
	const read = readInstructionLayout(text, 'AGENTS.md')
	expect(read?.model).toEqual(parseInstructionFile(text, 'AGENTS.md'))
	expect(read?.layout.lines.slice(0, 5)).toEqual(['<!-- ail 1.0 -->', '# T', '', '## A', '<!-- ail id: a -->'])
	expect(read?.layout.headings).toEqual([
		{ line: 1, last: 1 },
		{ line: 3, last: 3 },
	])
	expect(read?.layout.comments[1]).toMatchObject({
		start: 4,
		end: 4,
		anchor: { kind: 'heading', line: 3, last: 3 },
		target: { kind: 'section' },
	})
})

describe('a list item declares its id by a bold leading label (instruction-model labels R1 to R6)', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n## A\n<!-- c -->\n\n'
	const read = (body: string) => parseInstructionFile(`${head}${body}`, skill)

	it('`- **E65** (induced) text` declares E65, with no id in its annotation (labels R1, R2, UC1)', () => {
		const model = read('- **E65** (induced) text\n  <!-- ail depends: #a -->\n')
		expect(model?.entries).toEqual([
			expect.objectContaining({ kind: 'list-item', section: 1, id: 'E65', idPath: 't/a/E65' }),
		])
		expect(model?.problems).toEqual([])
		// an `id` key on the item gives it no id, and the item keeps its label
		const keyed = read('- **E65** text\n  <!-- ail id: other -->\n')
		expect(keyed?.entries?.[0]).toMatchObject({ id: 'E65' })
		expect(keyed?.keys).toEqual([])
		expect(keyed?.problems).toMatchObject([{ code: 'removed-id-key', section: 1 }])
	})

	it('a bare label and a backticked label declare nothing (labels UC1.1, UC1.2)', () => {
		expect(read('- E65 text\n')?.entries).toBeUndefined()
		expect(read('- `E65` text\n')?.entries).toBeUndefined()
	})

	it('a bold label followed by a comma or a semicolon declares nothing, and one followed by a space does (labels R4, UC1.3)', () => {
		expect(read('- **E25**, cited here\n')?.entries).toBeUndefined()
		expect(read('- **E25**; cited here\n')?.entries).toBeUndefined()
		expect(read('- **E25** cited here\n')?.entries?.[0]).toMatchObject({ id: 'E25' })
	})

	it('bold text that is not a label declares nothing (labels R5, K2)', () => {
		expect(read('- **Note** text\n')?.entries).toBeUndefined()
		expect(read('- **note1** text\n')?.entries).toBeUndefined()
		expect(read('- **ABCD1** text\n')?.entries).toBeUndefined()
	})

	it('a label declared twice under one parent is a duplicate, and the second item takes no id (labels R6, R56)', () => {
		const model = read('- **E1** first\n- **E1** second\n')
		expect(model?.entries?.map((entry) => [entry.id, entry.line])).toEqual([
			['E1', 7],
			[undefined, 8],
		])
		expect(model?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
	})
})

describe('a heading declares its id by a bold leading label at any level (instruction-model-heading-labels R1 to R6)', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const read = (body: string) => parseInstructionFile(`${head}${body}`, skill)

	it('R1: `### **UC18** (induced) — title` declares UC18, at any level', () => {
		const model = read('### **UC18** (induced) — title\n')
		expect(model?.sections[1]).toMatchObject({ level: 3, id: 'UC18', idPath: 't/UC18' })
		expect(model?.problems).toEqual([])
		expect(read('#### **E1**. title\n')?.sections[1]).toMatchObject({ level: 4, id: 'E1' })
	})

	it('R2, R3: a bare label and a backticked label in a heading declare nothing', () => {
		expect(read('### UC18 — title\n')?.sections[1]?.id).toBe('uc18--title')
		expect(read('### `UC18` — title\n')?.sections[1]?.id).toBe('uc18--title')
	})

	it('R4: a bold label followed by a comma or a semicolon declares nothing (heading-labels#UC1.3)', () => {
		expect(read('### **UC18**, cited here\n')?.sections[1]?.id).toBe('uc18-cited-here')
		expect(read('### **UC18**; cited here\n')?.sections[1]?.id).toBe('uc18-cited-here')
	})

	it('R5: bold text that is not a label declares nothing', () => {
		expect(read('### **Note**\n')?.sections[1]?.id).toBe('note')
		expect(read('### **note1** text\n')?.sections[1]?.id).toBe('note1-text')
	})

	it('R6: a label declared twice under one parent is a duplicate, and the second heading takes no id', () => {
		const model = read('### **UC1** first\n\n### **UC1** second\n')
		expect(model?.sections.map((section) => section.id)).toEqual(['t', 'UC1', 'uc1-second'])
		expect(model?.problems.map((problem) => problem.code)).toEqual(['duplicate-id'])
	})
})

it('E67: a tool that does not read the language sees an opted-in file as it was before (R64)', () => {
	const opted =
		'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- c -->\n\nText.\n<!-- ail id: p; depends: #a -->\n\n- one\n  <!-- ail depends: #a -->\n- two\n'
	const plain = '# T\n\n## A\n\nText.\n\n- one\n- two\n'
	expect(parseInstructionFile(opted, skill)?.edges).toHaveLength(2)
	const withoutComments = (html: string) => {
		let kept = ''
		let from = 0
		for (;;) {
			const start = html.indexOf('<!--', from)
			const end = start < 0 ? -1 : html.indexOf('-->', start + 4)
			if (end < 0) return kept + html.slice(from)
			kept += html.slice(from, start)
			from = end + 3
		}
	}
	const rendered = (text: string) =>
		withoutComments(micromark(text, { allowDangerousHtml: true }))
			.replace(/\s+/g, ' ')
			.replace(/ (?=<\/)/g, '')
			.trim()
	expect(rendered(opted)).toBe(rendered(plain))
	// in front matter the opt-in is string values under `metadata`, which a host allows, and no other key changes
	const host = { name: 's', description: 'd' }
	const front = parse('name: s\ndescription: d\nmetadata:\n  ail: "1.0"\n  ail.depends: "a.md, #a"\n')
	const { metadata, ...others } = front
	expect(others).toEqual(host)
	expect(Object.values(metadata).every((value) => typeof value === 'string')).toBe(true)
})

it('E68 (induced, heading-labels R1, K2): a heading label with a dot declares its id, and an address may pass through it', () => {
	const text =
		'<!-- ail 0.1 -->\n# T\n\n### **UC3.2** title\n\nSee [#UC3.2] and [#UC3.2/R1].\n\n- **R1** item\n  <!-- ail depends: #UC3.2/R1 -->\n'
	const model = parseInstructionFile(text, 'AGENTS.md')

	expect(model?.problems).toEqual([])
	expect(model?.sections[1]).toMatchObject({ id: 'UC3.2', idPath: 't/UC3.2' })
	expect(model?.entries?.[0]).toMatchObject({ id: 'R1', idPath: 't/UC3.2/R1' })
	expect(checkInstructionFile(text, 'AGENTS.md')).toMatchObject({ optedIn: true, failing: [], warnings: [] })
	// an `id` key in a comment is no longer read
	const comment = parseInstructionFile('<!-- ail 1.0 -->\n## A\n<!-- ail id: a.b -->\n', 'AGENTS.md')
	expect(comment?.problems.map((problem) => problem.code)).toEqual(['removed-id-key'])
})
