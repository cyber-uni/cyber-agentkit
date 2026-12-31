import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { mergeInstructionSection } from './merge-instruction-section.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { renameInstructionId } from './rename-instruction-id.js'
import { splitInstructionSection } from './split-instruction-section.js'
import { findStatementState, sealInstructionStatement } from './statement-records.js'
import { fingerprint } from './states.js'

const path = 'AGENTS.md'
const declared = 'sdd.grade, sdd.class'
const file = (blocks: string, qualifiers: string | undefined = declared) =>
	`---\nmetadata:\n  ail: "0.1"\n${qualifiers === '' ? '' : `  ail.qualifiers: ${qualifiers}\n`}---\n\n# T\n\n${blocks}\n`
const model = (text: string) => parseInstructionFile(text, path)!
const entry = (text: string, id = 'R1') => model(text).entries?.find((one) => one.id === id)
const failing = (text: string) => {
	const answer = checkInstructionFile(text, path)
	if (!answer.optedIn) throw new Error('not opted in')
	return answer.failing.map((one) => one.code)
}

describe('reading qualifiers', () => {
	it('reads the state, and each qualifier under the name of its slot', () => {
		const text = file('- **R1** (decided, beta, must) a\n  <!-- ail from: me -->')
		expect(entry(text)).toMatchObject({ state: 'decided', qualifiers: { 'sdd.grade': 'beta', 'sdd.class': 'must' } })
		expect(model(text).qualifiers).toEqual(['sdd.grade', 'sdd.class'])
		expect(findStatementState(text, path, 'R1')).toMatchObject({
			state: 'decided',
			qualifiers: { 'sdd.grade': 'beta', 'sdd.class': 'must' },
		})
		expect(failing(text)).toEqual([])
	})

	it('reads a mark that is wrapped onto the next line', () => {
		expect(entry(file('- **R1** (assumed, beta,\n  must) a'))?.qualifiers).toEqual({
			'sdd.grade': 'beta',
			'sdd.class': 'must',
		})
	})

	it('skips a slot with `-`, leaves off trailing slots, and takes qualifiers with no state', () => {
		const text = file(
			[
				'- **R1** (assumed, -, must) a',
				'- **R2** (assumed, beta) b',
				'- **R3** (-, beta) c',
				'- **R4** (assumed, -) d',
			].join('\n'),
		)
		expect(entry(text, 'R1')?.qualifiers).toEqual({ 'sdd.class': 'must' })
		expect(entry(text, 'R2')?.qualifiers).toEqual({ 'sdd.grade': 'beta' })
		expect(entry(text, 'R3')?.qualifiers).toEqual({ 'sdd.grade': 'beta' })
		expect(entry(text, 'R3')?.state).toBeUndefined()
		expect(entry(text, 'R4')).toMatchObject({ state: 'assumed' })
		expect(entry(text, 'R4')?.qualifiers).toBeUndefined()
		expect(failing(text)).toEqual([])
	})

	it('reads spaces around a value and a comma, and gives up fast on a mark that is never closed', () => {
		expect(entry(file('- **R1** (assumed , beta , must ) a'))?.qualifiers).toEqual({
			'sdd.grade': 'beta',
			'sdd.class': 'must',
		})
		const open = `- **R1** (assumed${' , a b '.repeat(200)} a`
		expect(entry(file(open))?.state).toBeUndefined()
	})

	it('leaves a `-` alone in parentheses as ordinary text', () => {
		expect(failing(file('- **R1** (-) a'))).toEqual([])
		expect(entry(file('- **R1** (see below, beta) a'))?.qualifiers).toBeUndefined()
	})
})

describe('checking qualifiers', () => {
	it('fails a qualifier with no declared slot, and judges no value', () => {
		expect(failing(file('- **R1** (assumed, anything at all, ?) a'))).toEqual([])
		expect(failing(file('- **R1** (assumed, beta, must, extra) a'))).toEqual(['undeclared-qualifier'])
		expect(failing(file('- **R1** (assumed, beta) a', ''))).toEqual(['undeclared-qualifier'])
		expect(failing(file('- **R1** (-, -, -, x) a'))).toEqual(['undeclared-qualifier'])
		expect(failing('<!-- ail 0.1 -->\n\n# T\n\n- **R1** (assumed, beta) a\n')).toEqual(['undeclared-qualifier'])
		expect(entry(file('- **R1** (assumed, beta) a', ''))?.state).toBe('assumed')
	})

	it('fails a slot name that is not a tool key, or is written twice', () => {
		expect(failing(file('a', 'grade'))).toEqual(['invalid-qualifiers'])
		expect(failing(file('a', 'sdd.grade, sdd.grade'))).toEqual(['invalid-qualifiers'])
		expect(failing(file('a', 'ail.grade'))).toEqual(['invalid-qualifiers'])
	})

	it('gives a section state no qualifiers', () => {
		const text = file('## A\n\n(assumed, beta)\n\nText.')
		expect(model(text).sections.find((one) => one.id === 'a')?.state).toBeUndefined()
		expect(failing(text)).toEqual(['section-qualifier'])
		expect(failing(file('## A\n\n(assumed, see below)\n\nText.', ''))).toEqual([])
	})

	it('fails a qualified mark on text with no id, in a file that declares qualifiers', () => {
		expect(failing(file('- (-, beta) a'))).toEqual(['state-without-id'])
		expect(failing(file('- (assumed, see below) a', ''))).toEqual([])
	})
})

describe('sealing qualifiers', () => {
	const sealed = (mark: string) => {
		const answer = sealInstructionStatement(file(`- **R1** ${mark} Keep it.`), path, 'R1')
		if (answer.status !== 'rewritten') throw new Error(answer.status)
		return answer
	}

	it('breaks the seal when a qualifier changes, is added, or is removed, with no cover', () => {
		for (const [from, to] of [
			['(assumed, beta)', '(assumed, rc)'],
			['(assumed)', '(assumed, beta)'],
			['(assumed, beta)', '(assumed)'],
		] as const) {
			const { text } = sealed(from)
			expect(failing(text)).toEqual([])
			expect(failing(text.replace(`**R1** ${from}`, `**R1** ${to}`))).toEqual(['broken-seal'])
		}
	})

	it('keeps the seal value of a statement without qualifiers', () => {
		expect(sealed('(assumed)').seal).toBe(fingerprint('(assumed) Keep it.'))
	})

	it('keeps qualifiers as written when format and seal rewrite the file', () => {
		const text = file('- **R1** (assumed, beta, must) Keep it.\n  <!-- ail sdd.x: y -->\n  <!-- ail from: me -->')
		const formatted = formatInstructionFile(text, path)
		if (formatted.status !== 'formatted') throw new Error(formatted.status)
		expect(formatted.text).toContain('**R1** (assumed, beta, must) Keep it.')
		expect(sealed('(assumed, -, must)').text).toContain('**R1** (assumed, -, must) Keep it.')
	})
})

describe('commands that rewrite a file', () => {
	const mark = '(assumed, beta, must)'
	const text = file(
		[
			'## Setup',
			`- **R1** ${mark} Install it.\n  <!-- ail seal: 00000000 -->`,
			'### Configure',
			'- **R2** (-, -, may) Write the config.',
			'## Other',
			'Text.',
		].join('\n\n'),
	)
	const marks = (next: string) =>
		model(next)
			.entries?.map((one) => [one.id, one.state, one.qualifiers])
			.sort()
	const kept = [
		['R1', 'assumed', { 'sdd.grade': 'beta', 'sdd.class': 'must' }],
		['R2', undefined, { 'sdd.class': 'may' }],
	]
	const rewritten = (answer: { status: string; text?: string }) => {
		if (answer.status !== 'rewritten') throw new Error(answer.status)
		return answer.text as string
	}

	it('keeps qualifiers when an id is renamed', () => {
		const next = rewritten(renameInstructionId(text, path, 'R1', 'R9'))
		expect(next).toContain(`**R9** ${mark} Install it.`)
		expect(marks(next)).toEqual([kept[1], ['R9', 'assumed', kept[0]?.[2]]])
	})

	it('keeps qualifiers when a section is moved', () => {
		const next = rewritten(moveInstructionSection(text, path, 'setup', 'other'))
		expect(marks(next)).toEqual(kept)
		expect(next).toContain('ail.qualifiers: sdd.grade, sdd.class')
	})

	it('keeps qualifiers when a section is split', () => {
		const next = rewritten(
			splitInstructionSection(text, path, 'setup', { at: 'Configure', nextId: 'configure', edges: {} }),
		)
		expect(marks(next)).toEqual(kept)
	})

	it('keeps qualifiers when sections are merged', () => {
		expect(marks(rewritten(mergeInstructionSection(text, path, 'setup', 'other')))).toEqual(kept)
	})

	it('keeps a seal that covers qualifiers valid through a rename', () => {
		const sealed = sealInstructionStatement(text, path, 'R1')
		if (sealed.status !== 'rewritten') throw new Error(sealed.status)
		expect(failing(rewritten(renameInstructionId(sealed.text, path, 'R1', 'R9')))).toEqual([])
	})
})
