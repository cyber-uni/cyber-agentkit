import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand, type InstructionCommandOptions } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-init-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')

const write = (name: string, text: string) => {
	writeFileSync(join(root, name), text)
	return join(root, name)
}
const read = (path: string) => readFileSync(path, 'utf8')

async function run(args: string[], options: InstructionCommandOptions = {}): Promise<number> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand(options),
	)
	try {
		const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', ...args])
		return typeof code === 'number' ? code : 0
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	}
}

describe('instruction init', () => {
	it('prints the proposal and writes nothing without --yes', async () => {
		write('guide.md', '# Guide\n')
		const file = write('AGENTS.md', '# Notes\n\n## Setup\n\nSee [the guide](guide.md). Text.\n')
		expect(await run(['init', file])).toBe(0)
		expect(printed()).toMatch(/proposed/)
		expect(printed()).toMatch(/setup/)
		expect(read(file)).toBe('# Notes\n\n## Setup\n\nSee [the guide](guide.md). Text.\n')
	})

	it('writes the opt-in and depends with --yes, and a second run changes nothing', async () => {
		write('guide.md', '# Guide\n')
		const file = write('AGENTS.md', '# Notes\n\n## Setup\n\nSee [the guide](guide.md). Text.\n')
		expect(await run(['init', '--yes', file])).toBe(0)
		const written = read(file)
		expect(written).toContain('<!-- ail 1.0 -->')
		expect(written).toContain('<!-- ail depends: guide.md -->')
		expect(written).not.toContain('ail id:')
		expect(written).toContain('Text.')
		expect(await run(['init', '--yes', file])).toBe(0)
		expect(printed()).toMatch(/unchanged/)
		expect(read(file)).toBe(written)
	})
})
