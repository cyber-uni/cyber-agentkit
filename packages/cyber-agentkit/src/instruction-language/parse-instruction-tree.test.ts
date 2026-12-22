import { expect, it } from 'vitest'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'

const skill = 'skills/example/SKILL.md'

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail id: notes -->

### **UC1** (induced) — one use case

- **E1** (induced) one.
  <!-- ail depends: #notes -->

\`\`\`
# not a heading
- **E9** not an entry
\`\`\`
`

it('R3: a depends edge of the whole file is on the root, and a section edge stays on that heading', () => {
	const text = '<!-- ail 1.0; depends: a.md -->\n# T\n## Notes\n<!-- ail id: notes; depends: #notes -->\n'
	const tree = parseInstructionTree(text, 'AGENTS.md')
	expect(tree?.root.ail?.edges).toEqual([0])
	const heading = collect(tree?.root).find((node) => node.ail?.edges !== undefined && node.kind === 'heading')
	expect(heading?.ail?.edges).toEqual([1])
	const front = parseInstructionTree(
		'---\nmetadata:\n  ail: "1.0"\n  ail.depends: refs/a.md\n---\n# T\n',
		'skills/x/SKILL.md',
	)
	expect(front?.root.ail?.edges).toEqual([0])
	expect(front?.model.edges[0]?.target).toBe('refs/a.md')
})

it('front matter keeps the opt-in version and each depends item', () => {
	const text = '---\nmetadata:\n  ail: "1.0"\n  ail.depends: ref:api#notes, a.md\n---\n# T\n'
	const tree = parseInstructionTree(text, 'skills/x/SKILL.md')
	const front = tree?.root.ail?.frontMatter
	const slice = (range: { start: number; end: number } | undefined) => text.slice(range?.start, range?.end)
	expect(slice(front?.versionKey)).toBe('ail')
	expect(slice(front?.version?.range)).toBe('"1.0"')
	expect(front?.version?.segments).toEqual(['1', '0'])
	expect(slice(front?.dependsKey)).toBe('ail.depends')
	expect(front?.depends?.items).toEqual(['ref:api#notes', 'a.md'])
	expect(front?.depends?.ranges.map(slice)).toEqual(['ref:api#notes', 'a.md'])
	expect(slice(front?.depends?.targets[0]?.parts.prefix)).toBe('ref:')
	expect(slice(front?.depends?.targets[0]?.parts.id)).toBe('notes')
	const list = '---\nmetadata:\n  ail: "1.0"\n  ail.depends:\n    - a.md\n    - "b.md"\n---\n# T\n'
	const listed = parseInstructionTree(list, 'skills/x/SKILL.md')?.root.ail?.frontMatter
	const listSlice = (range: { start: number; end: number } | undefined) => list.slice(range?.start, range?.end)
	expect(listed?.depends?.items).toEqual(['a.md', 'b.md'])
	expect(listed?.depends?.ranges.map(listSlice)).toEqual(['a.md', 'b.md'])
})

it('R4: a file that does not opt in yields no tree', () => {
	expect(parseInstructionTree('# Title\n', skill)).toBeUndefined()
})

it('R1, R2: an opted-in file yields Markdown nodes with source ranges', () => {
	const tree = parseInstructionTree(optedIn, skill)
	expect(tree).toBeDefined()
	if (tree === undefined) return
	expect(tree.path).toBe(skill)
	expect(tree.root.kind).toBe('root')
	expect(tree.root.range.start).toBe(0)
	const kinds = collect(tree.root).map((node) => node.kind)
	expect(kinds).toContain('heading')
	expect(kinds).toContain('listItem')
	expect(kinds).toContain('code')
	expect(kinds).toContain('html')
	const fileAnnotation = collect(tree.root).find((node) => node.ail?.annotation?.version !== undefined)
	expect(fileAnnotation?.ail?.annotation?.tag.text).toBe('ail')
	expect(
		optedIn.slice(fileAnnotation?.ail?.annotation?.tag.range.start, fileAnnotation?.ail?.annotation?.tag.range.end),
	).toBe('ail')
	expect(fileAnnotation?.ail?.annotation?.version?.text).toBe('1.0')
	expect(fileAnnotation?.ail?.annotation?.version?.segments).toEqual(['1', '0'])
	expect(
		optedIn.slice(
			fileAnnotation?.ail?.annotation?.version?.range.start,
			fileAnnotation?.ail?.annotation?.version?.range.end,
		),
	).toBe('1.0')
	for (const node of collect(tree.root)) {
		expect(node.range.start).toBeGreaterThanOrEqual(0)
		expect(node.range.end).toBeGreaterThanOrEqual(node.range.start)
		expect(optedIn.slice(node.range.start, node.range.end).length).toBe(node.range.end - node.range.start)
		expect(node.range.startLine).toBeGreaterThanOrEqual(1)
	}
	const heading = collect(tree.root).find((node) => node.kind === 'heading' && node.range.startLine === 2)
	expect(heading?.range.startLine).toBe(2)
	expect(optedIn.slice(heading?.range.start, heading?.range.end)).toBe('# Example')
})

it('R5: a fenced code block is one node and holds no AIL overlay', () => {
	const tree = parseInstructionTree(optedIn, skill)
	const code = collect(tree?.root).find((node) => node.kind === 'code')
	expect(code?.children).toEqual([])
	expect(code?.ail).toBeUndefined()
	expect(collect(tree?.root).some((node) => node.ail?.identifier === 'E9')).toBe(false)
})

it('R3: annotations, Identifiers, sections, entries, and edges overlay the Markdown nodes', () => {
	const tree = parseInstructionTree(optedIn, skill)
	expect(tree).toBeDefined()
	if (tree === undefined) return
	const notes = collect(tree.root).find(
		(node) =>
			node.kind === 'heading' &&
			node.ail?.section !== undefined &&
			tree.model.sections[node.ail.section]?.id === 'notes',
	)
	expect(notes?.ail?.section).toBeDefined()
	const item = collect(tree.root).find((node) => node.kind === 'listItem')
	expect(item?.ail?.identifier).toBe('E1')
	expect(item?.ail?.parsedIdentifier).toEqual({ letters: 'E', number: '1', segments: [] })
	expect(optedIn.slice(item?.ail?.identifierRange?.start, item?.ail?.identifierRange?.end)).toBe('**E1**')
	expect(item?.ail?.labelEnd?.kind).toBe('space')
	expect(optedIn.slice(item?.ail?.labelEnd?.range?.start, item?.ail?.labelEnd?.range?.end)).toBe(' ')
	expect(item?.ail?.entry).toBeDefined()
	expect(item?.ail?.edges?.length).toBeGreaterThan(0)
	const headingLabel = collect(tree.root).find((node) => node.kind === 'heading' && node.ail?.identifier === 'UC1')
	expect(headingLabel?.ail?.identifier).toBe('UC1')
	expect(headingLabel?.ail?.parsedIdentifier).toEqual({ letters: 'UC', number: '1', segments: [] })
	expect(optedIn.slice(headingLabel?.ail?.identifierRange?.start, headingLabel?.ail?.identifierRange?.end)).toBe(
		'**UC1**',
	)
	expect(headingLabel?.ail?.labelEnd?.kind).toBe('space')
	expect(optedIn.slice(headingLabel?.ail?.labelEnd?.range?.start, headingLabel?.ail?.labelEnd?.range?.end)).toBe(' ')
	const annotation = collect(tree.root).find((node) => node.ail?.annotation?.keys.some((key) => key.key === 'id'))
	const idKey = annotation?.ail?.annotation?.keys[0]
	expect(idKey?.items).toEqual(['notes'])
	expect(optedIn.slice(idKey?.keyRange.start, idKey?.keyRange.end)).toBe('id')
	expect(idKey?.names.map((name) => name.text)).toEqual(['id'])
	expect(optedIn.slice(idKey?.names[0]?.range.start, idKey?.names[0]?.range.end)).toBe('id')
	expect(optedIn.slice(idKey?.ranges[0]?.start, idKey?.ranges[0]?.end)).toBe('notes')
	const depends = collect(tree.root).find((node) => node.ail?.annotation?.keys.some((key) => key.key === 'depends'))
	const dependsKey = depends?.ail?.annotation?.keys.find((key) => key.key === 'depends')
	expect(optedIn.slice(dependsKey?.keyRange.start, dependsKey?.keyRange.end)).toBe('depends')
	expect(optedIn.slice(dependsKey?.ranges[0]?.start, dependsKey?.ranges[0]?.end)).toBe('#notes')
	expect(dependsKey?.targets?.[0]?.parsed).toEqual({
		kind: 'path',
		file: '',
		address: { names: [], id: 'notes', entryId: { segments: ['notes'] }, identifier: false },
		invalid: false,
	})
})

it('a depends item keeps each grammar part of the target', () => {
	const text =
		'<!-- ail 1.0 -->\n# T\n## Notes\n<!-- ail id: notes; depends: ref:api#sdd.tool:setup/UC1.2, a.md#notes, #notes -->\n'
	const tree = parseInstructionTree(text, 'AGENTS.md')
	const parts = collect(tree?.root)
		.flatMap((node) => node.ail?.annotation?.keys ?? [])
		.find((key) => key.key === 'depends')
		?.targets?.map((target) => target.parts)
	const slice = (range: { start: number; end: number } | undefined) => text.slice(range?.start, range?.end)
	const reference = parts?.[0]
	expect(slice(reference?.prefix)).toBe('ref:')
	expect(slice(reference?.name)).toBe('api')
	expect(slice(reference?.hash)).toBe('#')
	expect(slice(reference?.namespace)).toBe('sdd.tool')
	expect(slice(reference?.namespaceColon)).toBe(':')
	expect(reference?.names.map(slice)).toEqual(['setup'])
	expect(reference?.slashes.map(slice)).toEqual(['/'])
	expect(slice(reference?.id)).toBe('UC1.2')
	expect(reference?.idDots.map(slice)).toEqual(['.'])
	expect(reference?.idSegments.map(slice)).toEqual(['UC1', '2'])
	expect(slice(parts?.[1]?.name)).toBe('a.md')
	expect(slice(parts?.[1]?.id)).toBe('notes')
	expect(parts?.[2]?.name).toBeUndefined()
	expect(slice(parts?.[2]?.hash)).toBe('#')
	expect(slice(parts?.[2]?.id)).toBe('notes')
})

it('an annotation keeps the comment frame and the separators', () => {
	const text = '<!-- ail 1.0; depends: a.md, b.md -->\n# T\n'
	const tree = parseInstructionTree(text, 'AGENTS.md')
	const annotation = collect(tree?.root).find((node) => node.ail?.annotation !== undefined)?.ail?.annotation
	const slice = (range: { start: number; end: number } | undefined) => text.slice(range?.start, range?.end)
	expect(slice(annotation?.open)).toBe('<!--')
	expect(slice(annotation?.close)).toBe('-->')
	expect(annotation?.semicolons.map(slice)).toEqual([';'])
	const key = annotation?.keys[0]
	expect(slice(key?.colon)).toBe(':')
	expect(key?.commas.map(slice)).toEqual([','])
})

it('a prefixed key keeps each name and its source range', () => {
	const text = '<!-- ail 1.0 -->\n# T\n## Notes\n<!-- ail id: notes; sdd.state: ready -->\n'
	const tree = parseInstructionTree(text, 'AGENTS.md')
	const key = collect(tree?.root)
		.flatMap((node) => node.ail?.annotation?.keys ?? [])
		.find((one) => one.key === 'sdd.state')
	expect(key?.names.map((name) => name.text)).toEqual(['sdd', 'state'])
	expect(text.slice(key?.names[0]?.range.start, key?.names[0]?.range.end)).toBe('sdd')
	expect(text.slice(key?.names[1]?.range.start, key?.names[1]?.range.end)).toBe('state')
})

it('a bold Identifier keeps each grammar part', () => {
	const text = '<!-- ail 1.0 -->\n# T\n\n## **UC7.1** title\n'
	const tree = parseInstructionTree(text, 'AGENTS.md')
	const parts = collect(tree?.root).find((node) => node.ail?.identifier === 'UC7.1')?.ail?.identifierParts
	const slice = (range: { start: number; end: number } | undefined) => text.slice(range?.start, range?.end)
	expect(slice(parts?.open)).toBe('**')
	expect(slice(parts?.letters)).toBe('UC')
	expect(slice(parts?.number)).toBe('7')
	expect(parts?.dots.map(slice)).toEqual(['.'])
	expect(parts?.segments.map(slice)).toEqual(['1'])
	expect(slice(parts?.close)).toBe('**')
})

it('a declaration keeps the label-end that closed the Identifier', () => {
	const text = '<!-- ail 1.0 -->\n# T\n\n## **C1**.\n\n- **E2**\n'
	const tree = parseInstructionTree(text, 'AGENTS.md')
	const heading = collect(tree?.root).find((node) => node.ail?.identifier === 'C1')
	expect(heading?.ail?.labelEnd?.kind).toBe('period')
	expect(text.slice(heading?.ail?.labelEnd?.range?.start, heading?.ail?.labelEnd?.range?.end)).toBe('.')
	const item = collect(tree?.root).find((node) => node.ail?.identifier === 'E2')
	expect(item?.ail?.labelEnd).toEqual({ kind: 'end' })
})

it('R1: ranges stay in the LF-normalized file after front matter', () => {
	const text = `---
metadata:
  ail: "1.0"
---
# Example
`
	const tree = parseInstructionTree(text, skill)
	expect(tree).toBeDefined()
	if (tree === undefined) return
	const heading = collect(tree.root).find((node) => node.kind === 'heading')
	expect(text.slice(heading?.range.start, heading?.range.end)).toBe('# Example')
	expect(heading?.range.startLine).toBe(5)
})

it('R6: parseInstructionFile of the same file returns the model the tree carries', () => {
	const tree = parseInstructionTree(optedIn, skill)
	expect(tree?.model).toEqual(parseInstructionFile(optedIn, skill))
})

function collect(node: InstructionTreeNode | undefined): InstructionTreeNode[] {
	if (node === undefined) return []
	return [node, ...node.children.flatMap(collect)]
}

it('a group is one target for each id it names, with its own source range', () => {
	const text = '<!-- ail 1.0; depends: b.md, a.md#{R1..R2, x/UC1.2} -->\n# T\n'
	const key = collect(parseInstructionTree(text, 'AGENTS.md')?.root).flatMap(
		(node) => node.ail?.annotation?.keys ?? [],
	)[0]
	const slice = (range: { start: number; end: number } | undefined) => text.slice(range?.start, range?.end)
	expect(key?.targets?.map(({ item, target, range }) => [item, target, slice(range)])).toEqual([
		[0, 'b.md', 'b.md'],
		[1, 'a.md#R1', 'R1..R2'],
		[1, 'a.md#R2', 'R1..R2'],
		[1, 'a.md#x/UC1.2', 'x/UC1.2'],
	])
	const last = key?.targets?.at(-1)
	expect(last?.parsed).toMatchObject({ kind: 'path', file: 'a.md', invalid: false })
	expect([slice(last?.parts.names[0]), slice(last?.parts.id)]).toEqual(['x', 'UC1.2'])
})
