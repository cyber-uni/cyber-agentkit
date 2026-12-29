import { describe, expect, it } from 'vitest'
import { formatInstructionFile } from './format-instruction-file.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { findRepeatedDeclaration } from './repeated-declaration.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'
import { fingerprint } from './states.js'
import { annotateInstructionToolKey } from './tool-keys.js'

const file = (rule: string, comment: string) =>
	`<!-- ail 0.1 -->\n# T\n\n## Rules\n\n- **R1** (decided) ${rule}\n  <!-- ail ${comment} -->\n`
const tools = 'from: owner 2026-12-29; sdd.grade: beta; sdd.why: speed'
const grade = { tool: 'sdd', key: 'grade' }
const why = { tool: 'sdd', key: 'why' }

const entry = (text: string) => parseInstructionFile(text, 'AGENTS.md')?.entries?.[0]
const broken = (text: string) =>
	(parseInstructionFile(text, 'AGENTS.md')?.problems ?? [])
		.filter(({ code }) => code === 'broken-seal')
		.map(({ message }) => message)

function sealed(cover?: readonly { tool: string; key: string }[], text = file('Be quick.', tools)) {
	const answer = sealInstructionStatement(text, 'AGENTS.md', 'R1', undefined, cover)
	if (answer.status !== 'rewritten') throw new Error(answer.status)
	return answer
}

describe('a seal that names tool keys (D14)', () => {
	it('writes the names after the fingerprint, and holds', () => {
		const { seal, text, sealedKeys, covered } = sealed([grade])
		expect(seal).toMatch(/^[0-9a-f]{8} sdd\.grade$/)
		expect(sealedKeys).toEqual([grade])
		expect(covered).toBe('(decided) Be quick.\nsdd.grade: beta')
		expect(entry(text)).toMatchObject({ seal, covered: seal, sealedKeys: [grade] })
		expect(broken(text)).toEqual([])
	})

	it('keeps the value of a seal that names no key', () => {
		expect(sealed().seal).toBe(fingerprint('(decided) Be quick.'))
	})

	it('does not depend on the order of the names', () => {
		expect(sealed([why, grade]).seal.split(' ')[0]).toBe(sealed([grade, why]).seal.split(' ')[0])
	})

	it('keeps its names when sealed again, and takes a new list', () => {
		const first = sealed([grade]).text.replace('beta', 'rc')
		expect(sealed(undefined, first).sealedKeys).toEqual([grade])
		expect(sealed([why], first).sealedKeys).toEqual([why])
		expect(sealed([], first).seal).toBe(fingerprint('(decided) Be quick.'))
	})

	it('is left alone by a key it does not name', () => {
		expect(broken(sealed([grade]).text.replace('speed', 'cost'))).toEqual([])
	})

	it('reports a changed key, naming it', () => {
		expect(broken(sealed([grade]).text.replace('grade: beta', 'grade: rc'))).toEqual([
			expect.stringContaining('or a key its seal covers (`sdd.grade`), changed'),
		])
	})

	it('reports a removed key, naming it', () => {
		expect(broken(sealed([grade]).text.replace('; sdd.grade: beta', ''))).toEqual([
			expect.stringContaining('`sdd.grade`, which the seal of `R1` covers, is not on it'),
		])
	})

	it('reports a key the seal no longer names, naming it', () => {
		for (const [cover, left, gone] of [
			[[grade], '', '`sdd.grade`'],
			[[grade, why], ' sdd.why', '`sdd.grade`'],
		] as const) {
			const { seal, text } = sealed(cover)
			const [print] = seal.split(' ')
			expect(broken(text.replace(seal, `${print}${left}`))).toEqual([
				expect.stringContaining(`the seal of \`R1\` covered ${gone} and no longer names it`),
			])
		}
	})

	it('refuses a name that is not a tool key, or that the statement does not hold', () => {
		for (const [key, status] of [
			[{ tool: 'from', key: '' }, 'not-a-tool-key'],
			[{ tool: 'imports', key: 'x' }, 'not-a-tool-key'],
			[{ tool: 'sdd', key: 'level' }, 'key-not-held'],
		] as const)
			expect(sealInstructionStatement(file('Be quick.', tools), 'AGENTS.md', 'R1', undefined, [key]).status).toBe(
				status,
			)
	})

	it('breaks when a tool writes a covered key', () => {
		const answer = annotateInstructionToolKey(sealed([grade]).text, 'AGENTS.md', 'R1', 'sdd', 'grade', ['rc'])
		if (answer.status !== 'rewritten') throw new Error(answer.status)
		expect(broken(answer.text)).toHaveLength(1)
		expect(findRepeatedDeclaration(answer.text)).toBeUndefined()
	})

	it('holds through the merge of two comments into the one of its block', () => {
		const { seal, text } = sealed([grade])
		const split = text
			.replace('; sdd.why: speed', '')
			.replace(/(<!-- ail [^\n]*-->)/g, '$1\n  <!-- ail sdd.why: speed -->')
		const formatted = formatInstructionFile(split, 'AGENTS.md')
		expect(formatted.status).toBe('formatted')
		const after = 'text' in formatted ? formatted.text : split
		expect(after.match(/<!-- ail [^.]*seal/g)).toHaveLength(1)
		expect(entry(after)?.seal).toBe(seal)
		expect(broken(after)).toEqual([])
	})

	it("leaves a section's seal as it was", () => {
		const text = '<!-- ail 0.1 -->\n# T\n\n## Rules\n<!-- ail from: a; sdd.grade: beta -->\n(decided)\n\nText.\n'
		const answer = sealInstructionSection(text, 'AGENTS.md', 'rules')
		expect(answer.status === 'rewritten' && answer.seal).toMatch(/^[0-9a-f]{8}$/)
	})
})
