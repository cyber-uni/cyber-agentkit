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

## **N1** Notes

notes stays in prose.

## Other
<!-- ail depends: #N1 -->

## **S1** Setup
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
		expect(await run(['rename', file, 'N1', 'N2'])).toBe(0)
		expect(printed()).toMatch(/renamed N1 to N2/)
		const next = read(file)
		expect(next).toContain('## **N2** Notes')
		expect(next).toContain('<!-- ail depends: #N2 -->')
		expect(next).toContain('notes stays in prose.')
		expect(next).not.toContain('**N1**')
	})

	it('fails when the file does not opt in and writes nothing', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run(['rename', file, 'N1', 'N2'])).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		expect(read(file)).toBe('# Plain\n')
	})

	it('fails when the address names nothing and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['rename', file, 'missing', 'N3'])).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(read(file)).toBe(optedIn)
	})

	it('fails when the new id is invalid or already declared and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['rename', file, 'N1', 'Not An Id'])).toBe(1)
		expect(errors()).toMatch(/invalid-id/)
		expect(read(file)).toBe(optedIn)
		stderr.mockClear()
		expect(await run(['rename', file, 'N1', 'S1'])).toBe(1)
		expect(errors()).toMatch(/duplicate-id/)
		expect(read(file)).toBe(optedIn)
	})

	it('fails when the file cannot be written and leaves it as it was', async () => {
		const file = write('AGENTS.md', optedIn)
		const writeFile = () => {
			throw new Error('EACCES: permission denied')
		}
		expect(await run(['rename', file, 'N1', 'N2'], { writeFile })).toBe(1)
		expect(errors()).toMatch(/file-unwritable/)
		expect(read(file)).toBe(optedIn)
	})

	it('rewrites a depends edge of a file named with --also', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#N1 -->\n\nnotes stays in prose.\n',
		)
		expect(await run(['rename', file, 'N1', 'N2', '--also', also])).toBe(0)
		expect(printed()).toMatch(/renamed N1 to N2/)
		expect(read(file)).toContain('## **N2** Notes')
		expect(read(also)).toContain('depends: AGENTS.md#N2')
		expect(read(also)).toContain('notes stays in prose.')
	})

	it('writes none of the named files when the rename is refused', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write('notes.md', '<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#N1 -->\n')
		expect(await run(['rename', file, 'N1', 'S1', '--also', also])).toBe(1)
		expect(errors()).toMatch(/duplicate-id/)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#N1')
	})
})

describe('instruction rename over a seal (cyber-agentkit#933)', () => {
	const sealed = async () => {
		const file = write(
			'AGENTS.md',
			'<!-- ail 1.0 -->\n\n- **R1** rows are newest first\n\n- **R2** sort as [#R1] says\n',
		)
		expect(await run(['seal', file, 'R2', '--yes'])).toBe(0)
		stdout.mockClear()
		return file
	}

	it('keeps the seal valid and names it', async () => {
		const file = await sealed()

		expect(await run(['rename', file, 'R1', 'R9'])).toBe(0)
		expect(printed()).toMatch(/AGENTS\.md: renewed the seal of R2 \(line \d+\)/)
		stdout.mockClear()
		expect(await run(['check', file])).toBe(0)
		expect(printed()).not.toContain('broken-seal')
	})

	it('names no seal when it renews none', async () => {
		const file = write('AGENTS.md', optedIn)

		expect(await run(['rename', file, 'N1', 'N2'])).toBe(0)
		expect(printed()).not.toContain('seal')
	})
})
