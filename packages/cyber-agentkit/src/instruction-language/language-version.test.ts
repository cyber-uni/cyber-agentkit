import { expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'

const front = (ail: string) => `---\nname: s\nmetadata:\n  ail: ${ail}\n---\n\n# T\n`
const comment = (version: string) => `Intro.\n\n<!-- ail ${version} -->\n\n# T\n`

function checked(text: string, strict = false) {
	const answer = checkInstructionFile(text, 'AGENTS.md', undefined, { strict })
	if (!answer.optedIn) throw new Error('not opted in')
	const brief = (list: typeof answer.failing) => list.map(({ severity, code, line }) => `${severity} ${code} ${line}`)
	const messages = [...answer.failing, ...answer.warnings].map(({ message }) => message)
	return { failing: brief(answer.failing), warnings: brief(answer.warnings), messages }
}

it('E22: a version the reader does not know fails, and the message says to write 0.1', () => {
	for (const text of [front('"2.0"'), front('0.1'), front('1.0'), comment('2.0'), comment('0.2')]) {
		const { failing, warnings, messages } = checked(text)
		expect(failing).toEqual([expect.stringMatching(/^error unknown-version /)])
		expect(warnings).toEqual([])
		expect(messages[0]).toMatch(/write `(<!-- ail 0\.1 -->|ail: "0\.1")`/)
		expect(messages[0]).not.toContain('1.0')
	}
})

it('E22: 1.0 is an unknown version, in either form', () => {
	for (const [text, line] of [
		[front('"1.0"'), 4],
		[comment('1.0'), 3],
	] as const) {
		const { failing, warnings, messages } = checked(text)
		expect(failing).toEqual([`error unknown-version ${line}`])
		expect(warnings).toEqual([])
		expect(messages[0]).toMatch(/write `(<!-- ail 0\.1 -->|ail: "0\.1")`/)
	}
})
