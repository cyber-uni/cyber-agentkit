import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand, type InstructionCommandOptions } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-annotate-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const optedIn = `<!-- ail 1.0 -->
# Example

## Notes
<!-- ail id: notes -->

notes stays in prose.

## Other
<!-- ail depends: #notes -->

## Setup
<!-- ail id: setup -->
`

const write = (name: string, text: string) => {
	mkdirSync(root, { recursive: true })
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

describe('instruction annotate', () => {
	it('sets a key, then removes it, and gives the file back as it was', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['annotate', file, 'notes', 'depends', '#setup, other.md'])).toBe(0)
		expect(printed()).toContain('set depends of notes')
		expect(read(file)).toBe(optedIn.replace('id: notes -->', 'id: notes; depends: #setup, other.md -->'))
		expect(await run(['annotate', file, 'notes', 'depends', '--remove'])).toBe(0)
		expect(read(file)).toBe(optedIn)
	})

	it('writes nothing when the key already holds the value', async () => {
		const files: string[] = []
		const file = write('AGENTS.md', optedIn.replace('id: notes', 'id: notes; x.y: z'))
		expect(await run(['annotate', file, 'notes', 'x.y', 'z'], { writeFile: (path) => files.push(path) })).toBe(0)
		expect(printed()).toContain('already has this x.y')
		expect(files).toEqual([])
	})

	it('says why it refuses, and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		for (const [args, code] of [
			[['notes', 'id', 'z'], /invalid-key: an id is changed with/],
			[['notes', 'x.y', 'a; b: c'], /invalid-value/],
			[['notes', 'x.y'], /invalid-value: give the value/],
			[['nope', 'x.y', 'z'], /section-not-found/],
		] as const) {
			stderr.mockClear()
			expect(await run(['annotate', file, ...args])).toBe(1)
			expect(errors()).toMatch(code)
		}
		expect(read(file)).toBe(optedIn)
	})
})
