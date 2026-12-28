import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { mergeInstructionSection } from './merge-instruction-section.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { renameInstructionId, renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSection } from './split-instruction-section.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'

const path = 'AGENTS.md'
const file = (...blocks: string[]) => `<!-- ail 0.1 -->\n\n# T\n\n${blocks.join('\n\n')}\n`

/** The lines of the seals `check` reports broken. */
const broken = (text: string, at = path) => {
	const answer = checkInstructionFile(text, at)
	if (!answer.optedIn) throw new Error('not opted in')
	return [...answer.failing, ...answer.warnings].filter((one) => one.code === 'broken-seal').map((one) => one.line)
}
const statement = (text: string, id: string, at = path) => {
	const answer = sealInstructionStatement(text, at, id)
	if (answer.status !== 'rewritten') throw new Error(answer.status)
	return answer.text
}
const section = (text: string, id: string, at = path) => {
	const answer = sealInstructionSection(text, at, id, 'Council')
	if (answer.status !== 'rewritten') throw new Error(answer.status)
	return answer.text
}
const sealOf = (text: string, id: string) =>
	parseInstructionFile(text, path)!.entries?.find((one) => one.id === id)?.seal

function rewritten<Answer extends { status: string }>(answer: Answer) {
	if (answer.status !== 'rewritten') throw new Error(answer.status)
	return answer as Extract<Answer, { status: 'rewritten' }>
}

describe('rename keeps a valid seal valid (cyber-agentkit#933)', () => {
	const example = () => statement(file('- **R1** rows are newest first', '- **R2** sort as [#R1] says'), 'R2')

	it('writes the seal of the statement that names the renamed id again, and names it', () => {
		const answer = rewritten(renameInstructionId(example(), path, 'R1', 'R9'))

		expect(answer.text).toContain('sort as [#R9] says')
		expect(broken(answer.text)).toEqual([])
		expect(sealOf(answer.text, 'R2')).not.toBe(sealOf(example(), 'R2'))
		expect(answer.resealed).toEqual([{ path, address: 't/R2', line: expect.any(Number) }])
	})

	it('leaves a seal broken before the rename as it was written', () => {
		const edited = example().replace('sort as', 'order as')
		expect(broken(edited)).toHaveLength(1)

		const answer = rewritten(renameInstructionId(edited, path, 'R1', 'R9'))

		expect(sealOf(answer.text, 'R2')).toBe(sealOf(edited, 'R2'))
		expect(broken(answer.text)).toHaveLength(1)
		expect(answer).not.toHaveProperty('resealed')
	})

	it('writes the seal of a section that holds a mention again', () => {
		const text = section(file('- **R1** one', '## Notes\n\n(approved)\n\nSee [#R1] here.'), 'notes')

		const answer = rewritten(renameInstructionId(text, path, 'R1', 'R9'))

		expect(broken(answer.text)).toEqual([])
		expect(answer.resealed).toEqual([{ path, address: 't/notes', line: expect.any(Number) }])
	})

	it('writes the seal of a section whose own heading the rename rewrites', () => {
		const text = section(file('## Notes\n\n(approved)\n\nKeep them.'), 'notes')

		const answer = rewritten(renameInstructionId(text, path, 'notes', 'Other notes'))

		expect(broken(answer.text)).toEqual([])
		expect(answer.resealed).toEqual([{ path, address: 't/other-notes', line: expect.any(Number) }])
	})

	it('leaves the broken seal of a section as it was written', () => {
		const text = section(file('- **R1** one', '## Notes\n\n(approved)\n\nSee [#R1] here.'), 'notes')
		const edited = text.replace('here.', 'there.')

		expect(broken(rewritten(renameInstructionId(edited, path, 'R1', 'R9')).text)).toHaveLength(1)
		expect(broken(rewritten(renameInstructionId(edited, path, 'notes', 'Other')).text)).toHaveLength(1)
	})

	it('writes a seal again in each other file it rewrites', () => {
		const home = file('- **R1** one')
		const other = statement(file('- **V1** covers [spec.md#R1]'), 'V1', 'other.md')

		const answer = rewritten(
			renameInstructionIdAcross(home, 'spec.md', 'R1', 'R9', [{ path: 'other.md', text: other }]),
		)

		expect(answer.others[0]?.text).toContain('spec.md#R9')
		expect(broken(answer.others[0]!.text, 'other.md')).toEqual([])
		expect(answer.resealed).toEqual([{ path: 'other.md', address: 't/V1', line: expect.any(Number) }])
	})

	it('writes each comment that holds the seal, so that two of them still agree', () => {
		const once = example()
		const seal = `<!-- ail seal: ${sealOf(once, 'R2')} -->`
		const twice = once.replace('sort as [#R1] says\n', `sort as [#R1] says\n  ${seal}\n`)

		const answer = rewritten(renameInstructionId(twice, path, 'R1', 'R9'))

		expect(answer.text).not.toContain(sealOf(once, 'R2') as string)
		expect(broken(answer.text)).toEqual([])
	})
})

describe('the other commands that rewrite mentions (cyber-agentkit#933)', () => {
	it('move writes the seal of a statement that names what moved', () => {
		const text = statement(file('## A\n\n- **R1** see [#t/b]', '## B\n\nText.', '## C\n\nText.'), 'R1')

		const answer = rewritten(moveInstructionSection(text, path, 'b', 'c'))

		expect(answer.text).toContain('[#t/c/b]')
		expect(broken(answer.text)).toEqual([])
		expect(answer.resealed).toEqual([{ path, address: 't/a/R1', line: expect.any(Number) }])
	})

	it('move writes the seals inside the section whose heading level it changes', () => {
		const text = section(file('## B\n\n(approved)\n\nText.\n\n### Plain\n\nMore.', '## C\n\nText.'), 'b')

		const answer = rewritten(moveInstructionSection(text, path, 'b', 'c'))

		expect(answer.text).toContain('### B')
		expect(broken(answer.text)).toEqual([])
		expect(answer.resealed).toEqual([{ path, address: 't/c/b', line: expect.any(Number) }])
	})

	it('move leaves broken the seal of a section it takes words out of', () => {
		const text = section(file('## A\n\n(approved)\n\nText.\n\n### Plain\n\nMore.', '## C\n\nText.'), 'a')

		const answer = rewritten(moveInstructionSection(text, path, 'plain', 'c'))

		expect(broken(answer.text)).toHaveLength(1)
		expect(answer).not.toHaveProperty('resealed')
	})

	it('merge writes the seal of a statement that names what merged', () => {
		const text = statement(file('## A\n\n- **R1** see [#t/b]', '## K\n\nText.', '## B\n\nMore.'), 'R1')

		const answer = rewritten(mergeInstructionSection(text, path, 'k', 'b'))

		expect(answer.text).toContain('[#t/k]')
		expect(broken(answer.text)).toEqual([])
		expect(answer.resealed).toHaveLength(1)
	})

	it('split writes the seal of a statement that names a part', () => {
		const text = statement(file('## A\n\n- **R1** see [#t/b/part]', '## B\n\nText.\n\n### Part\n\nMore.'), 'R1')

		const answer = rewritten(splitInstructionSection(text, path, 'b', { at: 'part', nextId: 'part', edges: {} }))

		expect(broken(answer.text)).toEqual([])
		expect(answer.resealed).toHaveLength(1)
	})
})
