import { describe, expect, it } from 'vitest'
import { instructionModelSchema } from './instruction-model-schema.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const file = (...blocks: string[]) => `<!-- ail 0.1 -->\n\n# T\n\n${blocks.join('\n\n')}\n`
const model = (text: string) => parseInstructionFile(text, 'AGENTS.md')!
/** The text and the line at each state's range, sections first. Offsets are into the LF text with no BOM. */
const states = (text: string) => {
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const { sections, entries = [] } = model(text)
	return [...sections, ...entries].flatMap((one) =>
		one.stateRange === undefined
			? []
			: [[source.slice(one.stateRange.start, one.stateRange.end), one.stateRange.startLine, one.stateRange.endLine]],
	)
}

describe('where a state sits', () => {
	it('is the state word after a bold ID, of a paragraph or a list item', () => {
		const text = file('- **R1** (assumed) a\n- **R2**: (tentative) b\n  - **R2.1** (assumed) c', '**R3**. (decided) d')
		expect(states(text)).toEqual([
			['assumed', 5, 5],
			['tentative', 6, 6],
			['assumed', 7, 7],
			['decided', 9, 9],
		])
	})

	it('is the state word alone on the line under a heading', () => {
		expect(states(file('## A\n\n<!-- ail from: me -->\n\n   (tentative)\n\nText.'))).toEqual([['tentative', 9, 9]])
	})

	it('is the state word alone where qualifiers follow it', () => {
		const text = `---\nmetadata:\n  ail: "0.1"\n  ail.qualifiers: sdd.grade\n---\n\n# T\n\n- **R1** (decided, beta) a\n  - **R2** (assumed,\n    beta) b\n- **R3** (-, beta) c\n`
		expect(states(text)).toEqual([
			['decided', 9, 9],
			['assumed', 10, 10],
		])
	})

	it('counts in the text with a byte order mark and `\\r\\n` read away', () => {
		expect(states(`\uFEFF${file('## A\n\n(assumed)').replaceAll('\n', '\r\n')}`)).toEqual([['assumed', 7, 7]])
	})

	it('is absent where no state counts', () => {
		expect(states(file('## A\n\n(assumed)\ntext', '- (assumed) a', '**R1** It is (assumed) so.'))).toEqual([])
		expect(parseInstructionFile('# T\n\n- **R1** (assumed) a\n', 'AGENTS.md')).toBeUndefined()
	})

	it('is in the schema of the model', () => {
		const { sections, entries } = instructionModelSchema.properties
		expect(sections.items.properties).toHaveProperty('stateRange')
		expect(entries.items.properties).toHaveProperty('stateRange')
	})
})
