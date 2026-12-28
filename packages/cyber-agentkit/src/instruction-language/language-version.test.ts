import { expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { proposeInstructionInit } from './init-instruction-file.js'

const front = (ail: string) => `---\nname: s\nmetadata:\n  ail: ${ail}\n---\n\n# T\n`
const comment = (version: string) => `Intro.\n\n<!-- ail ${version} -->\n\n# T\n`

function checked(text: string, strict = false) {
	const answer = checkInstructionFile(text, 'AGENTS.md', undefined, { strict })
	if (!answer.optedIn) throw new Error('not opted in')
	const brief = (list: typeof answer.failing) => list.map(({ severity, code, line }) => `${severity} ${code} ${line}`)
	const messages = [...answer.failing, ...answer.warnings].map(({ message }) => message)
	return { failing: brief(answer.failing), warnings: brief(answer.warnings), messages }
}

it('E33: a file on 1.0 is warned of its version, in either form and under strict, and one on 0.1 is not', () => {
	for (const strict of [false, true]) {
		expect(checked(front('"0.1"'), strict)).toEqual({ failing: [], warnings: [], messages: [] })
		expect(checked(comment('0.1'), strict)).toEqual({ failing: [], warnings: [], messages: [] })
		expect(checked(front('"1.0"'), strict)).toMatchObject({ failing: [], warnings: ['warning deprecated-version 4'] })
		expect(checked(comment('1.0'), strict)).toMatchObject({ failing: [], warnings: ['warning deprecated-version 3'] })
	}
	expect(checked(front('"1.0"')).messages).toEqual([expect.stringContaining('write `ail: "0.1"`')])
	expect(checked(comment('1.0')).messages).toEqual([expect.stringContaining('write `0.1` in the opt-in comment')])
})

it('E33: strict still fails every other problem of a file on 1.0', () => {
	expect(checked('<!-- ail 1.0 -->\n\n# T\n\n<!-- ail depnds: a.md -->\n', true)).toMatchObject({
		failing: ['warning unknown-key 5'],
		warnings: ['warning deprecated-version 1'],
	})
})

it('E22: a version the reader does not know fails, and the message says to write 0.1 and never 1.0', () => {
	for (const text of [front('"2.0"'), front('0.1'), front('1.0'), comment('2.0'), comment('0.2')]) {
		const { failing, warnings, messages } = checked(text)
		expect(failing).toEqual([expect.stringMatching(/^error unknown-version /)])
		expect(warnings).toEqual([])
		expect(messages[0]).toMatch(/write `(<!-- ail 0\.1 -->|ail: "0\.1")`/)
		expect(messages[0]).not.toContain('1.0')
	}
})

it('E34: 1.0 and 0.1 on one file do not disagree, and format keeps the first; an unknown version beside one does', () => {
	const two = (first: string, second: string) => `<!-- ail ${first} -->\n\n<!-- ail ${second} -->\n\n# T\n`
	for (const [first, second] of [
		['1.0', '0.1'],
		['0.1', '1.0'],
	] as const) {
		const { failing, warnings } = checked(two(first, second))
		expect(failing).toEqual([])
		expect(warnings).toContain('warning multiple-comments 3')
		expect(formatInstructionFile(two(first, second), 'AGENTS.md')).toMatchObject({
			text: `<!-- ail ${first} -->\n\n# T\n`,
		})
	}
	expect(checked(two('0.1', '2.0')).failing).toEqual(['error conflicting-annotation 3'])
})

it('a command that edits a file on 1.0 keeps its version', () => {
	expect(formatInstructionFile('<!-- ail 1.0 -->\n# T\n', 'AGENTS.md')).toMatchObject({
		text: '<!-- ail 1.0 -->\n\n# T\n',
	})
	for (const text of [front('"1.0"'), comment('1.0')])
		expect(proposeInstructionInit(text, 'AGENTS.md')).toMatchObject({ status: 'unchanged', text })
})
