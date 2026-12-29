import { describe, expect, it } from 'vitest'
import {
	annotateInstructionToolKey,
	checkInstructionFile,
	groupKeysByTool,
	parseInstructionFile,
	readAnnotationCommentByTool,
	writeAnnotationCommentByTool,
} from '../index.js'
import { completeInstructionText } from './complete-instruction-text.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'

const head = '<!-- ail 0.1 -->\n\n# T\n\n## A\n\n'
const tool = 'sdd.decided-by: Council 2026-12-28'
const section = `${head}<!-- ail ${tool} -->\n\n(approved)\n\nKeep it.\n`
const item = `${head}- **R1** (approved) Keep it.\n  <!-- ail ${tool} -->\n`

const written = (answer: { status: string; text?: string }) => {
	expect(answer.status).toBe('rewritten')
	return answer.text as string
}
const comments = (text: string) => text.match(/<!-- ail [a-z].*-->/g) ?? []
const codes = (text: string) => {
	const checked = checkInstructionFile(text, 'AGENTS.md')
	return 'warnings' in checked ? [...checked.failing, ...checked.warnings].map((one) => one.code) : []
}

describe("a comment's keys by tool", () => {
	it('reads the own keys and each tool apart, and writes from the same shape', () => {
		const comment = '<!-- ail from: owner; sdd.why: cost; sdd.from: #R2; x.y: z -->'
		const read = readAnnotationCommentByTool(comment)
		expect(read?.keys.map(({ key, values }) => [key, values])).toEqual([['from', ['owner']]])
		expect(read?.tools.sdd?.map(({ key, values }) => [key, values])).toEqual([
			['why', ['cost']],
			['from', ['#R2']],
		])
		expect(Object.keys(read?.tools ?? {})).toEqual(['sdd', 'x'])
		expect(writeAnnotationCommentByTool(read!)).toEqual({ status: 'written', text: comment })
		expect(readAnnotationCommentByTool('<!-- toc -->')).toBeUndefined()
	})

	it('groups the keys of a parsed model', () => {
		const model = parseInstructionFile(section, 'AGENTS.md')
		expect(groupKeysByTool(model!.keys).tools.sdd?.map(({ key }) => key)).toEqual(['decided-by'])
	})

	it.each([
		[{ tools: { 's.d': [{ key: 'why', values: ['a'] }] } }, 'invalid-tool'],
		[{ tools: { sdd: [{ key: 'a.b', values: ['a'] }] } }, 'invalid-key'],
		[{ keys: [{ key: 'sdd.why', values: ['a'] }] }, 'invalid-key'],
		[{ tools: { sdd: [{ key: 'why', values: ['a; b'] }] } }, 'invalid-value'],
		[{ version: 'one' }, 'invalid-version'],
		[{ unread: ['b'] }, 'unread'],
	])('refuses to write %j', (from, status) => {
		expect(writeAnnotationCommentByTool(from)).toMatchObject({ status, message: expect.any(String) })
	})

	it('sets and removes a key of a tool on a declaration, in the one comment', () => {
		const set = written(annotateInstructionToolKey(item, 'AGENTS.md', 'R1', 'sdd', 'why', ['cost']))
		expect(comments(set)).toEqual([`<!-- ail ${tool}; sdd.why: cost -->`])
		expect(written(annotateInstructionToolKey(set, 'AGENTS.md', 'R1', 'sdd', 'why', []))).toBe(item)
	})

	it.each([
		['s d', 'why', 'invalid-tool'],
		['sdd', 'a.b', 'invalid-key'],
	])('refuses the tool `%s` with the key `%s`', (id, key, status) => {
		expect(annotateInstructionToolKey(item, 'AGENTS.md', 'R1', id, key, ['a'])).toMatchObject({
			status,
			message: expect.any(String),
		})
	})
})

describe('one comment for each block (design D16)', () => {
	it.each([
		['section', section, () => sealInstructionSection(section, 'AGENTS.md', 'a')],
		['statement', item, () => sealInstructionStatement(item, 'AGENTS.md', 'R1')],
	])("seals a %s in the comment that holds a tool's key", (_, __, seal) => {
		const sealed = comments(written(seal()))
		expect(sealed).toHaveLength(1)
		expect(sealed[0]).toMatch(new RegExp(`^<!-- ail ${tool}; seal: [0-9a-f]{8} -->$`))
	})

	const two = `${head}<!-- ail from: owner -->\n<!-- ail sdd.why: cost -->\n\nText.\n\n- **R1** Keep it.\n  <!-- ail sdd.why: cost -->\n  <!-- ail sdd.x: y -->\n`

	it("warns of two comments, a tool's included, and merges them", () => {
		expect(codes(two)).toEqual(['multiple-comments', 'multiple-comments'])
		const formatted = formatInstructionFile(two, 'AGENTS.md')
		expect(comments((formatted as { text: string }).text)).toEqual([
			'<!-- ail from: owner; sdd.why: cost -->',
			'<!-- ail sdd.why: cost; sdd.x: y -->',
		])
	})

	it.each(['cost', 'speed'])("refuses a tool's key in both, and names it, whether or not it says %s", (value) => {
		const answer = formatInstructionFile(
			`${head}<!-- ail sdd.why: cost -->\n<!-- ail sdd.why: ${value} -->\n\nText.\n`,
			'AGENTS.md',
		)
		expect(answer).toMatchObject({
			status: 'refused',
			problems: [{ code: 'repeated-key', message: expect.stringContaining('`sdd.why`') }],
		})
	})

	it("keeps the file's tools apart from the opt-in comment, in one comment", () => {
		const apart = '<!-- ail 0.1 -->\n<!-- ail sdd.a: 1 -->\n\n# T\n'
		expect(codes(apart)).toEqual([])
		const split = '<!-- ail 0.1 -->\n<!-- ail sdd.a: 1 -->\n\n<!-- ail sdd.b: 2 -->\n\n# T\n'
		expect(codes(split)).toEqual(['multiple-comments'])
		const formatted = formatInstructionFile(split, 'AGENTS.md') as { text: string }
		expect(formatted.text).toBe('<!-- ail 0.1 -->\n\n<!-- ail sdd.a: 1; sdd.b: 2 -->\n\n# T\n')
	})

	it("completes a state's `from` into the comment that holds a tool's key", () => {
		const text = `${head}- **R1** (der Keep it.\n  <!-- ail ${tool} -->\n`
		const found = completeInstructionText(text, 'AGENTS.md', text.indexOf('(der') + 4).find(
			(one) => one.label === '(derived)',
		)
		expect(found?.also?.text).toBe('; from: source')
	})

	it('never finds an unknown tool id or key', () => {
		expect(codes(`${head}<!-- ail nobody.knows: this -->\n\nText.\n`)).toEqual([])
	})
})
