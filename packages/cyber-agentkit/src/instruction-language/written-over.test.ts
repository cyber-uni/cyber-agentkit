import { describe, expect, it, vi } from 'vitest'
import * as parser from './parse-instruction-file.js'
import { writeWrittenOver } from './written-over.js'

vi.mock('./parse-instruction-file.js', async (load) => {
	const actual = await load<typeof parser>()
	return {
		...actual,
		readInstructionLayout: vi.fn(actual.readInstructionLayout),
		parseInstructionFile: vi.fn(actual.parseInstructionFile),
	}
})
const parses = () =>
	vi.mocked(parser.readInstructionLayout).mock.calls.length + vi.mocked(parser.parseInstructionFile).mock.calls.length

const ail = '<!-- ail 1.0 -->\n\n'
const over = (at: number) => at.toString(16).padStart(8, '0')
const record = (section: number, id: string, at: number, removes = false) => ({ section, id, over: over(at), removes })

describe('writing what each statement was written over (design D17)', () => {
	it('reads the file no more times for many records than for a few', () => {
		const counted = (sections: number) => {
			const all = Array.from({ length: sections }, (_, at) => at)
			const text = (put: (at: number) => string, removed: (at: number) => string) =>
				`${ail}${all.map((at) => `## Part ${at}\n\n<!-- ail remove: #X${at}${removed(at)} -->\n\n- **R${at}** a\n${put(at)}- **S${at}** b\n`).join('\n')}`
			const before = parses()
			const made = writeWrittenOver(
				text(
					() => '',
					() => '',
				),
				'x.md',
				all.flatMap((at) => [record(at, `R${at}`, at), record(at, `X${at}`, at, true)]),
			)
			expect(made).toBe(
				text(
					(at) => `  <!-- ail over: ${over(at)} -->\n`,
					(at) => `; over: ${over(at)}`,
				),
			)
			return parses() - before
		}
		expect(counted(60)).toBe(counted(3))
	})

	it('writes each beside a nested one, a comment that is there, and an item that ends in HTML', () => {
		const text = `${ail}## A\n\n- **R1** a\n  - **R1.1** b\n- **R2** c\n  <!-- ail from: us -->\n- **R3** d\n  <!-- ail over: ${over(9)} -->\n- **R4** e\n\n  <div>f</div>\n\n- **R5** g\n`
		const made = writeWrittenOver(
			text,
			'x.md',
			['R1', 'R1.1', 'R2', 'R3', 'R4', 'R5', 'R9'].map((id, at) => record(0, id, at + 1)),
		)
		expect(made).toBe(
			`${ail}## A\n\n- **R1** a\n  - **R1.1** b\n    <!-- ail over: ${over(2)} -->\n  <!-- ail over: ${over(1)} -->\n- **R2** c\n  <!-- ail from: us; over: ${over(3)} -->\n- **R3** d\n  <!-- ail over: ${over(4)} -->\n- **R4** e\n\n  <div>f</div>\n\n  <!-- ail over: ${over(5)} -->\n\n- **R5** g\n  <!-- ail over: ${over(6)} -->\n`,
		)
	})

	it('moves the values of a section to its last `remove`, and leaves a section whose IDs do not all have one', () => {
		const removes = `## A\n\n<!-- ail remove: #R1; over: ${over(9)} -->\n<!-- ail remove: #R2 -->\n\n## B\n\n<!-- ail remove: #{R1, R2} -->\n`
		expect(
			writeWrittenOver(`${ail}${removes}`, 'x.md', [
				record(0, 'R1', 1, true),
				record(0, 'R2', 2, true),
				record(1, 'R1', 3, true),
			]),
		).toBe(
			`${ail}${removes.replace(`; over: ${over(9)}`, '').replace('#R2 -->', `#R2; over: ${over(1)}, ${over(2)} -->`)}`,
		)
	})

	it('keeps the line breaks and the byte order mark of the file', () => {
		const text = `\uFEFF${ail}## A\n\n- **R1** a\n`.replaceAll('\n', '\r\n')
		expect(writeWrittenOver(text, 'x.md', [record(0, 'R1', 1)])).toBe(`${text}  <!-- ail over: ${over(1)} -->\r\n`)
	})
})
