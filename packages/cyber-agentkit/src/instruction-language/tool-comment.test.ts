import { describe, expect, it } from 'vitest'
import { annotateInstructionId } from './annotate-instruction-id.js'
import { completeInstructionText } from './complete-instruction-text.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { withHeadingComment } from './heading-annotation-run.js'
import { proposeInstructionInit } from './init-instruction-file.js'
import { sealInstructionSection, sealInstructionStatement } from './statement-records.js'
import { writeWrittenOver } from './written-over.js'

const tool = '<!-- ail sdd.decided-by: Council 2026-12-28 -->'
const head = '<!-- ail 0.1 -->\n\n# T\n\n## A\n\n'
const section = `${head}${tool}\n\n(approved)\n\nKeep it.\n`
const item = `${head}- **R1** (approved) Keep it.\n  ${tool}\n`
const paragraph = `${head}**R1** (approved) Keep it.\n${tool}\n`

const written = (answer: { status: string; text?: string }) => {
	expect(answer.status).toBe('rewritten')
	return answer.text as string
}

/** The tool's comment stays as written, and a comment of the language holds `key`. */
function expectSeparate(text: string, key: string) {
	expect(text).toContain(tool)
	expect(text).toMatch(new RegExp(`<!-- ail ${key}: [^;>]+ -->`))
}

describe("a language key never goes in a tool's comment (design D16)", () => {
	it('seals a section beside the comment of a tool', () => {
		expectSeparate(written(sealInstructionSection(section, 'AGENTS.md', 'a')), 'seal')
	})

	it.each([
		['list item', item],
		['paragraph', paragraph],
	])('seals a statement in a %s beside the comment of a tool', (_, text) => {
		const sealed = written(sealInstructionStatement(text, 'AGENTS.md', 'R1'))
		expectSeparate(sealed, 'seal')
		expect(written(sealInstructionStatement(sealed.replace('Keep it.', 'Keep both.'), 'AGENTS.md', 'R1'))).toContain(
			tool,
		)
	})

	it.each(['depends', 'from', 'plugin'])('annotates `%s` beside the comment of a tool', (key) => {
		const value = key === 'plugin' ? 'demo:a' : '#a'
		expectSeparate(written(annotateInstructionId(section, 'AGENTS.md', 'a', key, [value])), key)
		expectSeparate(written(annotateInstructionId(item, 'AGENTS.md', 'R1', 'from', ['owner'])), 'from')
	})

	it("writes a tool's key into its own comment, not the language's", () => {
		const language = '<!-- ail from: owner -->'
		for (const [text, address] of [
			[`${head}${language}\n\nKeep it.\n`, 'a'],
			[`${head}- **R1** Keep it.\n  ${language}\n`, 'R1'],
		] as const) {
			const next = written(annotateInstructionId(text, 'AGENTS.md', address, 'sdd.state', ['open']))
			expect(next).toContain(language)
			expect(next).toContain('<!-- ail sdd.state: open -->')
			const again = written(annotateInstructionId(next, 'AGENTS.md', address, 'sdd.why', ['cost']))
			expect(again).toContain('<!-- ail sdd.state: open; sdd.why: cost -->')
			expect(again).toContain(language)
		}
	})

	it("leaves a tool's comment as written when init writes `depends`", () => {
		const answer = proposeInstructionInit(`# T\n\n## A\n\n${tool}\n\nSee [b](#b).\n\n## B\n\nB.\n`, 'AGENTS.md')
		expect(answer.status).toBe('proposed')
		expectSeparate((answer as { text: string }).text, 'depends')
	})

	it("leaves a tool's comment as written when a claim is written under a heading", () => {
		const claim = '<!-- ail plugin: demo:a -->'
		expect(withHeadingComment(['## A', '', tool, '', 'Body.'], 1, claim)).toEqual([
			'## A',
			'',
			claim,
			tool,
			'',
			'Body.',
		])
	})

	it('writes `over` beside the comment of a tool', () => {
		const text = `${head}- **R1** Keep it.\n  ${tool}\n`
		const record = { section: 1, id: 'R1', over: '0123abcd', removes: false }
		expectSeparate(writeWrittenOver(text, 'AGENTS.md', [record]), 'over')
	})

	it('completes `from` for a state beside the comment of a tool', () => {
		const text = `${head}- **R1** (der Keep it.\n  ${tool}\n`
		const offset = text.indexOf('(der') + 4
		const found = completeInstructionText(text, 'AGENTS.md', offset).find((one) => one.label === '(derived)')
		const edits = [found, found?.also].filter((one) => one !== undefined).sort((a, b) => b.start - a.start)
		const next = edits.reduce((out, one) => out.slice(0, one.start) + one.text + out.slice(one.end), text)
		expect(next).toContain(tool)
		expect(next).toContain('<!-- ail from: source -->')
	})

	it("format never merges a tool's comment into the language's", () => {
		const text = `<!-- ail 0.1 -->\n${tool}\n\n# T\n\n## A\n\n<!-- ail from: owner -->\n${tool}\n\nText.\n\n- **R1** Keep it.\n  ${tool}\n  <!-- ail from: owner -->\n`
		const answer = formatInstructionFile(text, 'AGENTS.md')
		const next = (answer as { text: string }).text
		expect(next.split(tool)).toHaveLength(4)
		expect(next.split('<!-- ail from: owner -->')).toHaveLength(3)
	})
})
