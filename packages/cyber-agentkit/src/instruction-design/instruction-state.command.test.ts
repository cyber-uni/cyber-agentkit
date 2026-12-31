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

const text = '<!-- ail 0.1 -->\n\n# T\n\n## A\n\n<!-- ail from: owner 2026-12-23 -->\n\n(approved)\n\nKeep it.\n'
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
	it('prints the qualifiers of a statement under the names its file declares', async () => {
		const at = join(root, 'AGENTS.md')
		writeFileSync(
			at,
			'---\nmetadata:\n  ail: "0.1"\n  ail.qualifiers: sdd.grade\n---\n\n# T\n\n- **R1** (assumed, beta) Keep it.\n',
		)
		expect(await run(['state', at, 'R1'])).toBe(0)
		expect(printed()).toContain('R1: assumed, no source recorded, sdd.grade beta')
	})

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

describe('instruction seal on a statement (cyber-agentkit#931)', () => {
	const example = '<!-- ail 0.1 -->\n\n- **R1** (derived) rows are newest first\n- **R2** (approved) export is CSV\n'
	const writeExample = () => {
		const at = join(root, 'AGENTS.md')
		writeFileSync(at, example)
		return at
	}

	it('previews an unsettled statement without asking for the owner, and writes nothing', async () => {
		expect(await run(['seal', writeExample(), 'R1'])).toBe(0)
		expect(printed()).toMatch(/would seal with [0-9a-f]{8}; nothing written, run with --yes/)
		expect(printed()).toContain('covered text:\n(derived) rows are newest first')
		expect(printed()).not.toMatch(/owner|confirm/)
		expect(file()).toBe(example)
	})

	it('asks for the owner before a settled statement is sealed', async () => {
		expect(await run(['seal', writeExample(), 'R2'])).toBe(0)
		expect(printed()).toContain('once the owner confirms this text')
	})

	it('with --yes, writes the seal of each', async () => {
		const at = writeExample()
		expect(await run(['seal', '--yes', at, 'R1'])).toBe(0)
		expect(await run(['seal', '--yes', at, 'R2'])).toBe(0)
		expect(file().match(/seal: [0-9a-f]{8}/g)).toHaveLength(2)
	})

	it('says where a kept record came from, without speaking of who confirmed an unsettled one', async () => {
		const at = writeExample()
		await run(['seal', '--yes', '--from', 'package.json', at, 'R1'])
		writeFileSync(at, file().replace('newest', 'oldest'))
		stdout.mockClear()
		expect(await run(['seal', at, 'R1'])).toBe(0)
		expect(printed()).toContain('`from` would still say `package.json`')
		expect(printed()).not.toMatch(/owner|confirm/)
	})
})

describe('instruction seal --cover (D14)', () => {
	const rules = () => {
		const at = join(root, 'AGENTS.md')
		writeFileSync(
			at,
			'<!-- ail 0.1 -->\n# T\n\n## A\n\n- **R1** (decided) Be quick.\n  <!-- ail from: a; sdd.grade: beta -->\n',
		)
		return at
	}

	it('seals a statement with the keys named, which a later change breaks, naming the key', async () => {
		const at = rules()
		expect(await run(['seal', '--yes', '--cover', 'sdd.grade', at, 'R1'])).toBe(0)
		expect(file()).toMatch(/seal: [0-9a-f]{8} sdd\.grade/)
		expect(await run(['check', at])).toBe(0)
		writeFileSync(at, file().replace('beta', 'rc'))
		stdout.mockClear()
		expect(await run(['check', at])).not.toBe(0)
		expect(printed()).toContain('`sdd.grade`')
	})

	it('drops the names for an empty list', async () => {
		const at = rules()
		await run(['seal', '--yes', '--cover', 'sdd.grade', at, 'R1'])
		expect(await run(['seal', '--yes', '--cover', '', at, 'R1'])).toBe(0)
		expect(file()).toMatch(/seal: [0-9a-f]{8} *[;\n-]/)
		expect(file()).not.toMatch(/seal: [0-9a-f]{8} sdd/)
	})

	it('refuses a section, and a name that is no tool key or is not on the statement', async () => {
		const at = rules()
		for (const [key, id] of [
			['sdd.grade', 'a'],
			['from', 'R1'],
			['sdd.level', 'R1'],
		] as const)
			expect(await run(['seal', '--yes', '--cover', key, at, id])).not.toBe(0)
		expect(file()).not.toContain('seal:')
	})
})
