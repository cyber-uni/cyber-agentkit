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
	root = mkdtempSync(join(tmpdir(), 'instruction-rename-'))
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

describe('instruction rename', () => {
	it('rewrites the declaration and the depends edges that name it', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['rename', file, 'notes', 'impl-notes'])).toBe(0)
		expect(printed()).toMatch(/renamed notes to impl-notes/)
		const next = read(file)
		expect(next).toContain('<!-- ail id: impl-notes -->')
		expect(next).toContain('<!-- ail depends: #impl-notes -->')
		expect(next).toContain('notes stays in prose.')
		expect(next).not.toContain('<!-- ail id: notes -->')
	})

	it('fails when the file does not opt in and writes nothing', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run(['rename', file, 'notes', 'impl-notes'])).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		expect(read(file)).toBe('# Plain\n')
	})

	it('fails when the address names nothing and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['rename', file, 'missing', 'other'])).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(read(file)).toBe(optedIn)
	})

	it('fails when the new id is invalid or already declared and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['rename', file, 'notes', 'Not An Id'])).toBe(1)
		expect(errors()).toMatch(/invalid-id/)
		expect(read(file)).toBe(optedIn)
		stderr.mockClear()
		expect(await run(['rename', file, 'notes', 'setup'])).toBe(1)
		expect(errors()).toMatch(/duplicate-id/)
		expect(read(file)).toBe(optedIn)
	})

	it('fails when the file cannot be written and leaves it as it was', async () => {
		const file = write('AGENTS.md', optedIn)
		const writeFile = () => {
			throw new Error('EACCES: permission denied')
		}
		expect(await run(['rename', file, 'notes', 'impl-notes'], { writeFile })).toBe(1)
		expect(errors()).toMatch(/file-unwritable/)
		expect(read(file)).toBe(optedIn)
	})

	it('rewrites a depends edge of a file named with --also', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#notes -->\n\nnotes stays in prose.\n',
		)
		expect(await run(['rename', file, 'notes', 'impl-notes', '--also', also])).toBe(0)
		expect(printed()).toMatch(/renamed notes to impl-notes/)
		expect(read(file)).toContain('<!-- ail id: impl-notes -->')
		expect(read(also)).toContain('depends: AGENTS.md#impl-notes')
		expect(read(also)).toContain('notes stays in prose.')
	})

	it('writes none of the named files when the rename is refused', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write('notes.md', '<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#notes -->\n')
		expect(await run(['rename', file, 'notes', 'setup', '--also', also])).toBe(1)
		expect(errors()).toMatch(/duplicate-id/)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#notes')
	})
})
