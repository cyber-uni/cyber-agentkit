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
	root = mkdtempSync(join(tmpdir(), 'instruction-cites-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const spec = `<!-- ail 1.0 -->
# Spec

## **S1** One

## **S2** Two

### **T1** Inner

## **S3** Three
<!-- ail sdd.from: #S2; sdd.why: #S1 -->
`

const write = () => {
	const file = join(root, 'spec.md')
	writeFileSync(file, spec)
	return file
}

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

describe('instruction --cites', () => {
	const cites = ['--cites', 'sdd.from', '--cites', 'sdd.why']

	it('trace names the key', async () => {
		expect(await run(['trace', write(), 'S2', ...cites])).toBe(0)
		expect(printed()).toMatch(/#S2 \(in sdd\.from\)/)
	})

	it('delete is refused and names the key', async () => {
		const file = write()
		expect(await run(['delete', file, 'S1', ...cites])).toBe(1)
		expect(errors()).toMatch(/has-dependents[\s\S]*#S1 \(in sdd\.why\)/)
		expect(readFileSync(file, 'utf8')).toBe(spec)
	})

	it.each([
		['rename', ['S2', 'S4'], 'sdd.from: #S4'],
		['move', ['S2', '--to', 'S1'], 'sdd.from: #S1/S2'],
		['merge', ['S1', 'S2'], 'sdd.from: #S1;'],
		['split', ['S2', '--at', 'T1', '--next-id', 'T1', '--edge', 'S3=T1'], 'sdd.from: #T1'],
	])('%s takes the keys and rewrites their items', async (name, args, expected) => {
		const file = write()
		expect(await run([name, file, ...args, ...cites])).toBe(0)
		expect(readFileSync(file, 'utf8')).toContain(expected)
	})
})
