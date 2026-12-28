import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-version-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})

const write = (name: string, text: string) => {
	writeFileSync(join(root, name), text)
	return join(root, name)
}

async function run(...args: string[]): Promise<{ code: number; out: string }> {
	stdout.mockClear()
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand(),
	)
	let code: number
	try {
		const answer = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', ...args])
		code = typeof answer === 'number' ? answer : 0
	} catch (error) {
		code = (error as { code?: number }).code ?? 1
	}
	return { code, out: stdout.mock.calls.map(([chunk]) => String(chunk)).join('') }
}

const body = '# T\n\n## A\n\n<!-- ail depends: #b -->\n\n- **R1** One.\n\n## B\n'
const inComment = (version: string) => `<!-- ail ${version} -->\n\n${body}`
const inFrontMatter = (version: string) => `---\nname: s\nmetadata:\n  ail: "${version}"\n---\n\n${body}`

describe('the version a file declares', () => {
	it('R70: a file on 0.1 and one on 1.0 give the same model but for the version', async () => {
		const tree = async (text: string) => {
			const { code, out } = await run('tree', write('S.md', text), '--full', '--format', 'json')
			expect(code).toBe(0)
			return out
		}
		for (const form of [inComment, inFrontMatter]) {
			const old = await tree(form('1.0'))
			const now = await tree(form('0.1'))
			expect(old).toContain('1.0')
			expect(now).not.toContain('1.0')
			const unversioned = (out: string) => out.replaceAll(/1\.0|0\.1/g, 'V').replaceAll(/"segments":\s*\[[^\]]*\]/g, '')
			expect(unversioned(now)).toBe(unversioned(old))
		}
	})

	it('R52: a file on 1.0 passes the check and the strict check, with a warning that names 0.1', async () => {
		for (const [form, line] of [
			[inComment, 1],
			[inFrontMatter, 4],
		] as const) {
			const old = write('OLD.md', form('1.0'))
			const now = write('NOW.md', form('0.1'))
			for (const strict of [[], ['--strict']]) {
				const warned = await run('check', old, ...strict)
				expect(warned.code).toBe(0)
				expect(warned.out).toMatch(new RegExp(`OLD\\.md:${line}: warning [^\n]*deprecated[^\n]*0\\.1`))
				const quiet = await run('check', now, ...strict)
				expect(quiet.code).toBe(0)
				expect(quiet.out).not.toContain('warning ')
				// over several files too
				expect((await run('check', old, now, ...strict)).code).toBe(0)
			}
		}
	})

	it('R53: a version the reader does not know fails the check, and the report says to write 0.1', async () => {
		for (const form of [inComment, inFrontMatter]) {
			const { code, out } = await run('check', write('S.md', form('2.0')))
			expect(code).toBe(1)
			expect(out).toMatch(/error unknown-version: [^\n]*"2\.0"[^\n]*0\.1/)
			expect(out).not.toContain('1.0')
		}
	})

	it('init writes 0.1 in either form, and leaves a file on 1.0 as it is', async () => {
		const plain = write('AGENTS.md', '# T\n')
		const skill = write('SKILL.md', '---\nname: s\n---\n\n# T\n')
		const old = write('OLD.md', inComment('1.0'))
		for (const file of [plain, skill, old]) expect((await run('init', file, '--yes')).code).toBe(0)
		expect(readFileSync(plain, 'utf8')).toBe('<!-- ail 0.1 -->\n\n# T\n')
		expect(readFileSync(skill, 'utf8')).toContain('metadata:\n  ail: "0.1"\n')
		expect(readFileSync(old, 'utf8')).toBe(inComment('1.0'))
		expect((await run('check', '--strict', plain, skill)).code).toBe(0)
	})
})
