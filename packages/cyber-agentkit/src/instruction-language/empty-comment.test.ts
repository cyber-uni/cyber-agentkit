import { describe, expect, it } from 'vitest'
import { annotateInstructionId } from './annotate-instruction-id.js'
import { withKey } from './annotations.js'
import { checkInstructionModel } from './check-instruction-file.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'
import { annotateInstructionToolKey } from './tool-keys.js'

const file = (...lines: string[]) => `<!-- ail 0.1 -->\n\n${lines.join('\n')}\n`
const section = file('## **S1** One', '', '<!-- ail -->', '', '(approved)', '', 'Text.')
const comments = (text: string) => text.match(/<!-- ail\b.*?-->/g)?.slice(1)
const textOf = (answer: { status: string }) => (answer as unknown as { text: string }).text

describe('an empty ail comment', () => {
	it('takes a key written to it as its first', () => {
		expect(withKey('<!-- ail -->', 'from', 'Ada')).toBe('<!-- ail from: Ada -->')
	})

	it('is where a section takes its seal', () => {
		expect(comments(textOf(sealInstructionSection(section, 'a.md', 'S1')))).toEqual([
			expect.stringMatching(/^<!-- ail seal: \w+ -->$/),
		])
	})

	it.each([
		['a list item', file('## **S1** One', '', '- **R1** (approved) Do it.', '  <!-- ail -->')],
		['a paragraph', file('## **S1** One', '', '**R1** (approved) Do it.', '<!-- ail -->')],
	])('is where a statement on %s takes its seal', (_, text) => {
		expect(comments(textOf(sealInstructionStatement(text, 'a.md', 'R1')))).toEqual([
			expect.stringMatching(/^<!-- ail seal: \w+ -->$/),
		])
	})

	it('is where annotate and a tool setter write', () => {
		expect(comments(textOf(annotateInstructionId(section, 'a.md', 'S1', 'from', ['Ada'])))).toEqual([
			'<!-- ail from: Ada -->',
		])
		expect(comments(textOf(annotateInstructionToolKey(section, 'a.md', 'S1', 'sdd', 'why', ['x'])))).toEqual([
			'<!-- ail sdd.why: x -->',
		])
	})

	const two = file('## **S1** One', '', '<!-- ail from: Ada -->', '<!-- ail -->', '', 'Text.')

	it('beside another comment on a block is warned of as multiple-comments', () => {
		const model = parseInstructionFile(two, 'a.md')
		expect(model && checkInstructionModel(model).warnings.map(({ code }) => code)).toContain('multiple-comments')
	})

	it('is merged by format with the other comment', () => {
		expect(comments(textOf(formatInstructionFile(two, 'a.md')))).toEqual(['<!-- ail from: Ada -->'])
	})

	it('alone on a block stays as written and draws no problem', () => {
		const one = file('## **S1** One', '<!-- ail -->', 'Text.')
		expect(formatInstructionFile(one, 'a.md')).toMatchObject({ status: 'canonical' })
		expect(parseInstructionFile(one, 'a.md')?.problems).toEqual([])
	})
})
