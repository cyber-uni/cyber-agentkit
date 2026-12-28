import { describe, expect, it } from 'vitest'
import { annotateInstructionId } from './annotate-instruction-id.js'
import { checkInstructionFile } from './check-instruction-file.js'
import { deleteInstructionId } from './delete-instruction-id.js'
import { deleteInstructionText } from './delete-instruction-text.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { mergeInstructionSection } from './merge-instruction-section.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { renameInstructionId } from './rename-instruction-id.js'
import { splitInstructionSection } from './split-instruction-section.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'
import { statementStates } from './states.js'

const path = 'AGENTS.md'
const file = (...blocks: string[]) => `<!-- ail 0.1 -->\n\n# T\n\n${blocks.join('\n\n')}\n`
const entry = (text: string, id: string) => parseInstructionFile(text, path)!.entries?.find((one) => one.id === id)
const problems = (text: string) => {
	const answer = checkInstructionFile(text, path)
	if (!answer.optedIn) throw new Error('not opted in')
	return [...answer.failing, ...answer.warnings]
}
const codes = (text: string) => problems(text).map((one) => one.code)
const sealed = (text: string, address: string, from?: string) => {
	const answer = sealInstructionStatement(text, path, address, from)
	if (answer.status !== 'rewritten') throw new Error(answer.status)
	return answer
}

/** The example of cyber-agentkit#931. */
const example = '<!-- ail 0.1 -->\n\n- **R1** (derived) rows are newest first\n- **R2** (approved) export is CSV\n'

describe('sealing a statement (cyber-agentkit#931)', () => {
	it('seals both statements of the example, and then reports a change of either', () => {
		const both = sealed(sealed(example, 'R1').text, 'R2').text
		expect(codes(both)).not.toContain('broken-seal')
		expect(codes(both)).not.toContain('unplaced-key')
		for (const [was, now] of [
			['newest', 'oldest'],
			['CSV', 'JSON'],
		] as const)
			expect(codes(both.replace(was, now)), now).toContain('broken-seal')
	})

	it('seals a statement in every state, and one with none, list item or paragraph', () => {
		for (const state of [...statementStates, undefined]) {
			const mark = state === undefined ? '' : `(${state}) `
			for (const text of [file(`- **R1** ${mark}Keep it.`), file(`**R1** ${mark}Keep it.`)]) {
				const answer = sealed(text, 'R1')
				expect(answer.state, text).toBe(state)
				expect(entry(answer.text, 'R1'), text).toMatchObject({ seal: answer.seal, covered: answer.seal })
				expect(codes(answer.text), text).not.toContain('broken-seal')
				expect(codes(answer.text.replace('Keep it.', 'Drop it.')), text).toContain('broken-seal')
				expect(sealInstructionStatement(answer.text, path, 'R1').status, text).toBe('unchanged')
			}
		}
	})

	it('reports a state changed without a word, so an unconfirmed text never reads as confirmed', () => {
		const text = sealed(file('- **R1** (derived) Keep it.\n  <!-- ail from: package.json -->'), 'R1').text
		for (const next of statementStates.filter((state) => state !== 'derived'))
			expect(codes(text.replace('(derived)', `(${next})`)), next).toContain('broken-seal')
		expect(codes(text.replace('(derived) ', ''))).toContain('broken-seal')
	})

	it('never says the owner confirmed an unsettled statement', () => {
		const broken = sealed(file('- **R1** (assumed) Keep it.'), 'R1').text.replace('Keep it.', 'Drop it.')
		const [problem] = problems(broken).filter((one) => one.code === 'broken-seal')
		expect(problem?.message).toContain('`R1`')
		expect(problem?.message).not.toMatch(/confirm|marked|approv/)
		const settled = sealed(file('- **R1** (approved) Keep it.'), 'R1').text.replace('Keep it.', 'Drop it.')
		expect(problems(settled).find((one) => one.code === 'broken-seal')?.message).toContain('the owner confirms')
	})

	it('covers the words and the state, not the id, the marker, the comment, or a nested statement', () => {
		const text = sealed(file('- **R1** (assumed) Keep it.\n  - with care\n  - **R2** (assumed) Nested.'), 'R1').text
		const same = (next: string) => expect(codes(next), next).not.toContain('broken-seal')
		same(text.replace('**R1**', '**R9**'))
		same(text.replace('- **R1**', '* **R1**'))
		same(text.replace('Nested.', 'Changed.'))
		same(annotateText(text, 'R1', 'from', 'Ada'))
		same(annotateText(text, 'R1', 'sdd.key', 'x'))
		expect(codes(text.replace('with care', 'with haste'))).toContain('broken-seal')
	})

	it('says where the seal is written', () => {
		const text = sealed(file('- **R1** (assumed) a'), 'R1').text
		const one = entry(text, 'R1')!
		expect(text.slice(one.sealRanges!.valueRange.start, one.sealRanges!.valueRange.end)).toBe(one.seal)
	})

	it('fails a statement with two seals that disagree', () => {
		const text = file('- **R1** (assumed) a\n  <!-- ail seal: 00000000 -->\n  <!-- ail seal: 11111111 -->')
		expect(codes(text)).toContain('conflicting-annotation')
	})

	it('writes nothing when seal is held twice, or from is and one is given', () => {
		const seals = file('- **R1** (assumed) a\n  <!-- ail seal: 00000000; seal: 00000000 -->')
		expect(sealInstructionStatement(seals, path, 'R1').status).toBe('repeated-key')
		const froms = file('- **R1** (assumed) a\n  <!-- ail from: me; from: me -->')
		expect(sealInstructionStatement(froms, path, 'R1', 'Ada').status).toBe('repeated-key')
		expect(sealInstructionStatement(froms, path, 'R1').status).toBe('rewritten')
	})

	it('keeps the seal when the words are wrapped anew, outside fenced code', () => {
		const wrapped = sealed(file('- **R1** (assumed) Keep every\n  test small.'), 'R1').text
		for (const next of [
			wrapped.replace('every\n  test small.', 'every test small.'),
			wrapped.replace('every\n  test', 'every test\n '),
		])
			expect(codes(next), next).not.toContain('broken-seal')
		const code = sealed(file('- **R1** (assumed) Run:\n\n  ```sh\n  # never\n  rm x\n  ```'), 'R1').text
		expect(codes(code)).not.toContain('broken-seal')
		expect(codes(code.replace('# never\n  rm x', '# never rm x'))).toContain('broken-seal')
	})

	it('keeps the seal when a blank line is added or removed inside a fenced block', () => {
		const text = sealed(file('- **R1** (assumed) Run:\n\n  ```sh\n  cd a\n  rm x\n  ```'), 'R1').text
		const spaced = text.replace('cd a\n  rm x', 'cd a\n\n  rm x')
		expect(spaced).not.toBe(text)
		expect(codes(spaced)).not.toContain('broken-seal')
		expect(sealInstructionStatement(spaced, path, 'R1').status).toBe('unchanged')
	})

	it('keeps the line breaks of a fenced block behind a list marker or in a quote', () => {
		for (const [open, inner] of [
			['- ```sh', '  '],
			['> ```sh', '> '],
		] as const) {
			const block = [
				'- **R1** (assumed) Run:',
				'',
				`  ${open}`,
				`  ${inner}# never`,
				`  ${inner}rm x`,
				`  ${inner}\`\`\``,
			]
			const text = sealed(file(block.join('\n')), 'R1').text
			expect(codes(text), open).not.toContain('broken-seal')
			expect(codes(text.replace(`# never\n  ${inner}rm x`, '# never rm x')), open).toContain('broken-seal')
		}
	})

	it('leaves a seal on an entry with no id unread', () => {
		const text = file('- Keep it.\n  <!-- ail seal: 00000000 -->')
		expect(codes(text)).toEqual(['unplaced-key'])
	})

	it('does not ask for a seal on a settled statement', () => {
		expect(codes(file('- **R1** (approved) a\n  <!-- ail from: me -->'))).toEqual([])
	})

	it('sets the record in the same write, and says when a renewed seal keeps the old one', () => {
		const first = sealed(file('- **R1** (derived) Keep it.'), 'R1', 'package.json')
		expect(first).toMatchObject({ from: 'package.json' })
		const renewed = sealed(first.text.replace('Keep it.', 'Drop it.'), 'R1')
		expect(renewed).toMatchObject({ from: 'package.json', oldFrom: true })
		expect(codes(renewed.text)).not.toContain('broken-seal')
	})

	it('answers as the section seal does for an address that is no statement', () => {
		const text = file('## A\n\n(approved)\n\n- **R1** (assumed) a\n- **R1** (assumed) b', '## B')
		expect(sealInstructionStatement(text, path, 'a').status).toBe('not-a-statement')
		expect(sealInstructionStatement(text, path, 'zz').status).toBe('not-found')
		expect(sealInstructionStatement('# T\n', path, 'R1').status).toBe('not-opted-in')
		expect(sealInstructionStatement(file('- **R1** (assumed) a'), path, 'R1', ' ').status).toBe('invalid-value')
		expect(sealInstructionSection(file('- **R1** (approved) a'), path, 'R1').status).toBe('not-settled')
	})
})

describe('a statement seal through a rewrite (cyber-agentkit#931)', () => {
	const text = sealed(file('## A\n\n- **R1** (assumed) Keep it.\n  <!-- ail from: me -->', '## B'), 'R1').text

	it('keeps the seal under format, which puts it before from', () => {
		const formatted = formatInstructionFile(text, path)
		if (formatted.status !== 'formatted') throw new Error(formatted.status)
		expect(formatted.text).toMatch(/seal: \w{8}; from: me/)
		expect(codes(formatted.text)).not.toContain('broken-seal')
		expect(entry(formatted.text, 'R1')?.seal).toBe(entry(text, 'R1')?.seal)
		expect(formatInstructionFile(formatted.text, path).status).toBe('canonical')
	})

	it('keeps the seal when the statement is moved with its section', () => {
		const moved = moveInstructionSection(text, path, 'b', 'a')
		if (moved.status !== 'rewritten') throw new Error(moved.status)
		expect(entry(moved.text, 'R1')?.seal).toBe(entry(text, 'R1')?.seal)
		expect(codes(moved.text)).not.toContain('broken-seal')
	})

	it('writes the seal again when a rename rewrites a mention in the statement', () => {
		const citing = sealed(file('- **R1** (assumed) a', '- **R2** (assumed) Follow [#R1].'), 'R2').text
		const renamed = renameInstructionId(citing, path, 'R1', 'R7')
		if (renamed.status !== 'rewritten') throw new Error(renamed.status)
		expect(renamed.text).toContain('[#R7]')
		expect(codes(renamed.text)).not.toContain('broken-seal')
	})

	it('keeps the seal with a renamed id', () => {
		const renamed = renameInstructionId(text, path, 'R1', 'R7')
		if (renamed.status !== 'rewritten') throw new Error(renamed.status)
		expect(entry(renamed.text, 'R7')?.seal).toBe(entry(text, 'R1')?.seal)
		expect(codes(renamed.text)).not.toContain('broken-seal')
	})

	it('counts the seal among what a delete must leave as it was', () => {
		const deleted = deleteInstructionText(text, path, 'b')
		if (deleted.status !== 'rewritten') throw new Error(deleted.status)
		expect(entry(deleted.text, 'R1')?.seal).toBe(entry(text, 'R1')?.seal)
		expect(codes(deleted.text)).not.toContain('broken-seal')
	})

	it('keeps the seal through a split and a merge', () => {
		const two = sealed(file('## A\n\n### B\n\n- **R1** (assumed) Keep it.', '## C\n\nText.'), 'R1').text
		const merged = mergeInstructionSection(two, path, 'a', 'c')
		if (merged.status !== 'rewritten') throw new Error(merged.status)
		expect(entry(merged.text, 'R1')?.seal).toBe(entry(two, 'R1')?.seal)
		expect(codes(merged.text)).not.toContain('broken-seal')
		const split = splitInstructionSection(two, path, 'a', { at: 'B', nextId: 'b', edges: {} })
		if (split.status !== 'rewritten') throw new Error(split.status)
		expect(entry(split.text, 'R1')?.seal).toBe(entry(two, 'R1')?.seal)
		expect(codes(split.text)).not.toContain('broken-seal')
	})

	it('reports the statement whose id was deleted', () => {
		const deleted = deleteInstructionId(text, path, 'R1')
		if (deleted.status !== 'rewritten') throw new Error(deleted.status)
		expect(codes(deleted.text)).toContain('state-without-id')
	})

	it('can be removed and set again with annotate', () => {
		const removed = annotateInstructionId(text, path, 'R1', 'seal', [])
		if (removed.status !== 'rewritten') throw new Error(removed.status)
		expect(entry(removed.text, 'R1')?.seal).toBeUndefined()
		const set = annotateInstructionId(removed.text, path, 'R1', 'seal', [entry(text, 'R1')!.seal!])
		if (set.status !== 'rewritten') throw new Error(set.status)
		expect(codes(set.text)).not.toContain('broken-seal')
	})
})

function annotateText(text: string, address: string, key: string, value: string): string {
	const answer = annotateInstructionId(text, path, address, key, [value])
	if (answer.status !== 'rewritten') throw new Error(answer.status)
	return answer.text
}
