import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
vi.spyOn(process.stderr, 'write').mockImplementation(() => true)

let root: string
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-state-'))
	stdout.mockClear()
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

const text = '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail from: owner 2026-12-23 -->\n\n(approved)\n\nKeep it.\n'
const write = () => {
	const file = join(root, 'AGENTS.md')
	writeFileSync(file, text)
	return file
}
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')

async function run(args: string[]): Promise<number> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand(),
	)
	try {
		const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', ...args])
		return typeof code === 'number' ? code : 0
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	}
}

describe('instruction source and seal (D14)', () => {
	it('looks up where the state of a section came from', async () => {
		expect(await run(['source', write(), 'a'])).toBe(0)
		expect(printed()).toContain('t/a: approved, from owner 2026-12-23')
	})

	it('writes the seal of a settled section', async () => {
		const file = write()
		expect(await run(['seal', file, 'a'])).toBe(0)
		expect(readFileSync(file, 'utf8')).toMatch(
			/<!-- ail seal: [0-9a-f]{8}; from: owner 2026-12-23 -->|<!-- ail from: owner 2026-12-23; seal: [0-9a-f]{8} -->/,
		)
	})
})
