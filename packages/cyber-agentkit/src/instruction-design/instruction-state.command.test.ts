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

const file = () => readFileSync(join(root, 'AGENTS.md'), 'utf8')
/** A sealed section whose text has changed since, so its seal is broken. */
const broken = async () => {
	const at = write()
	await run(['seal', '--yes', at, 'a'])
	writeFileSync(at, file().replace('Keep it.', 'Keep both.'))
	stdout.mockClear()
	return at
}

describe('instruction state and seal (D14)', () => {
	it('looks up where the state of a section came from, and writes nothing', async () => {
		expect(await run(['state', write(), 'a'])).toBe(0)
		expect(printed()).toContain('t/a: approved, from owner 2026-12-23')
		expect(file()).toBe(text)
	})

	it('without --yes, shows the covered text and the seal, and writes nothing', async () => {
		expect(await run(['seal', write(), 'a'])).toBe(0)
		expect(printed()).toMatch(/would seal with [0-9a-f]{8}; nothing written/)
		expect(printed()).toContain('covered text:\n## A\nKeep it.')
		expect(file()).toBe(text)
	})

	it('with --yes, writes the seal of a settled section', async () => {
		expect(await run(['seal', '--yes', write(), 'a'])).toBe(0)
		expect(file()).toMatch(/seal: [0-9a-f]{8}/)
		expect(file()).toContain('from: owner 2026-12-23')
	})

	it('with --from, sets the record in the same write', async () => {
		expect(await run(['seal', '--yes', '--from', 'Ada, 2026-12-24', write(), 'a'])).toBe(0)
		expect(file()).toContain('from: Ada, 2026-12-24')
		expect(file()).toMatch(/seal: [0-9a-f]{8}/)
		expect(file()).not.toContain('owner 2026-12-23')
	})

	it('says the record is still the old one when a broken seal is renewed without --from', async () => {
		const at = await broken()
		expect(await run(['seal', at, 'a'])).toBe(0)
		expect(printed()).toContain('`from` would still say `owner 2026-12-23`')
		stdout.mockClear()
		expect(await run(['seal', '--yes', at, 'a'])).toBe(0)
		expect(printed()).toContain('`from` still says `owner 2026-12-23`')
	})

	it('says nothing of an old record when --from gives a new one', async () => {
		const at = await broken()
		expect(await run(['seal', '--yes', '--from', 'Ada 2026-12-24', at, 'a'])).toBe(0)
		expect(printed()).not.toContain('still say')
	})
})
