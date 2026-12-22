import { describe, expect, it } from 'vitest'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'
import { readBlocks } from './read-markdown.js'

const read = (body: string) => {
	const model = parseInstructionFile(`<!-- ail 1.0 -->\n# T\n\n${body}`, 'a.md')
	return {
		sections: model?.sections.slice(1).map((section) => section.idPath ?? section.heading),
		entries: (model?.entries ?? []).map((entry) => `${entry.idPath} ${entry.range.startLine}-${entry.range.endLine}`),
		problems: model?.problems.map((problem) => problem.code),
	}
}

describe('the model reads the CommonMark tree (instruction-syntax-tree R6)', () => {
	it('reads nothing in code, wherever the fence stands', () => {
		const code = '```md\n     # Not\n     <!-- ail id: not -->\n     - **R9** not\n     ```'
		expect(read(`1. one\n   - two\n\n     ${code}\n\n## Yes\n`)).toEqual({
			sections: ['Yes'],
			entries: [],
			problems: [],
		})
	})

	it('reads no heading or label inside an HTML block or an open comment', () => {
		expect(read('<pre>\n\n## Not\n\n</pre>\n\n## Yes\n').sections).toEqual(['Yes'])
		expect(read('<!--\n\n## Not\n\n-->\n\n## Yes\n').sections).toEqual(['Yes'])
	})

	it('warns of an annotation inside another tool’s HTML block, which describes nothing', () => {
		expect(read('<div>\n<!-- ail id: x -->\n</div>\n').problems).toEqual(['unplaced-annotation'])
	})

	it('takes a heading at the top level only, so one inside a list item declares nothing', () => {
		expect(read('- a\n\n  ## Inner\n').sections).toEqual([])
	})

	it('reads a number other than 1 right after a paragraph as its text, not as a list', () => {
		expect(read('text\n2. **R1** x\n').entries).toEqual([])
		expect(read('text\n\n2. **R1** x\n').entries).toEqual(['R1 6-6'])
	})

	it('ends a list item where a quote or other block at its left begins', () => {
		expect(read('- **R1** x\n> a quote\n').entries).toEqual(['R1 4-4'])
		expect(read('- **R1** x\n<!-- note -->\n  text\n').entries).toEqual(['R1 4-4'])
	})

	it('reads a table above a rule as no heading, and a table as no entry', () => {
		expect(read('| a | b |\n| - | - |\n---\n').sections).toEqual([])
		expect(read('| a | b |\n| - | - |\n<!-- ail id: x -->\n')).toMatchObject({
			entries: [],
			problems: ['unplaced-annotation'],
		})
	})

	it('gives every section and entry of the model a node of the tree', () => {
		const text =
			'<!-- ail 1.0 -->\n# T\n\nTwo\nlines\n---\n<!-- ail id: two -->\n\n1. one\n   - **R1** x\n\n     ```\n     - **R9**\n     ```\n\nText.\n<!-- ail id: p -->\n'
		const tree = parseInstructionTree(text, 'a.md')
		const nodes = (node: InstructionTreeNode): InstructionTreeNode[] => [node, ...node.children.flatMap(nodes)]
		const all = tree ? nodes(tree.root) : []
		expect(tree?.model.sections.map((_, index) => all.some((node) => node.ail?.section === index))).toEqual([
			true,
			true,
		])
		expect(tree?.model.entries?.map((entry) => entry.idPath)).toEqual(['two/R1', 'two/p'])
		expect(tree?.model.entries?.map((_, index) => all.some((node) => node.ail?.entry === index))).toEqual([true, true])
	})

	it('reads a list after an indented code block, whatever number it starts at', () => {
		for (const gap of ['', '\n', '\n\n'])
			for (const mark of ['9.', '12)', '-'])
				expect(
					readBlocks(`    code\n${gap}${mark} **R9** item\n`.split('\n'), 0).labels.map((one) => one.label),
				).toEqual(['R9'])
		// A number other than 1 still does not interrupt a paragraph.
		expect(readBlocks('text\n9. **R9** item'.split('\n'), 0).labels).toEqual([])
	})

	it('reads a list item and its comment when tabs indent them', () => {
		const blocks = readBlocks('- a\n\t- **R2** b\n\t\t<!-- ail x.y: z -->\n-\t**R3** c'.split('\n'), 0)
		expect(blocks.labels.map((one) => one.label)).toEqual(['R2', 'R3'])
		expect(blocks.comments).toMatchObject([{ start: 2, anchor: { kind: 'list-item', line: 1 } }])
	})
})
