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
	root = mkdtempSync(join(tmpdir(), 'instruction-delete-'))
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

describe('instruction delete', () => {
	it('removes the declaration and leaves look-alike prose', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['delete', file, 'N1'])).toBe(0)
		expect(printed()).toMatch(/deleted N1/)
		const next = read(file)
		expect(next).not.toContain('**N1**')
		expect(next).toContain('notes stays in prose.')
		expect(next).toContain('## **S1** Setup')
	})

	it('fails when the file does not opt in and writes nothing', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run(['delete', file, 'N1'])).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		expect(read(file)).toBe('# Plain\n')
	})

	it('fails when the address names nothing and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run(['delete', file, 'missing'])).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(read(file)).toBe(optedIn)
	})

	it('fails when a depends edge still names the declaration and writes nothing', async () => {
		const text = optedIn.replace('## **S1** Setup\n', '## **S1** Setup\n<!-- ail depends: #N1 -->\n')
		const file = write('AGENTS.md', text)
		expect(await run(['delete', file, 'N1'])).toBe(1)
		expect(errors()).toMatch(/has-dependents/)
		expect(read(file)).toBe(text)
	})

	it('fails when a depends edge of a file named with --also still names the declaration', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write('notes.md', '<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#N1 -->\n')
		expect(await run(['delete', file, 'N1', '--also', also])).toBe(1)
		expect(errors()).toMatch(/has-dependents/)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#N1')
	})

	it('deletes when a named other file holds no depends edge that names the declaration', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write('notes.md', '<!-- ail 1.0 -->\n# Notes\n\nnotes stays in prose.\n')
		expect(await run(['delete', file, 'N1', '--also', also])).toBe(0)
		expect(printed()).toMatch(/deleted N1/)
		expect(read(file)).not.toContain('**N1**')
		expect(read(also)).toBe('<!-- ail 1.0 -->\n# Notes\n\nnotes stays in prose.\n')
	})
})

describe('instruction delete --with-text', () => {
	const listed = `<!-- ail 1.0 -->
# Spec

- **R1** one.
- **R2** two.
`

	it('shows the text and writes nothing without --yes', async () => {
		const file = write('spec.md', listed)
		expect(await run(['delete', '--with-text', file, 'R1'])).toBe(0)
		expect(printed()).toMatch(/nothing written/)
		expect(printed()).toContain('- **R1** one.')
		expect(read(file)).toBe(listed)
	})

	it('writes the file without the text with --yes', async () => {
		const file = write('spec.md', listed)
		expect(await run(['delete', '--with-text', '--yes', file, 'R1'])).toBe(0)
		expect(printed()).toMatch(/deleted R1/)
		expect(read(file)).toBe('<!-- ail 1.0 -->\n# Spec\n\n- **R2** two.\n')
	})

	it.each([[[]], [['--yes']]])(
		'a use in a named file refuses it, with no text shown, confirmed or not',
		async (yes) => {
			const file = write('spec.md', listed)
			const other = write('verdicts.md', '<!-- ail 1.0 -->\n# Verdicts\n\n[spec.md#R1] and [spec.md#R1]\n')
			expect(await run(['delete', '--with-text', ...yes, file, 'R1', '--also', other])).not.toBe(0)
			expect(errors()).toContain(`${other}:4: spec.md#R1`)
			expect(printed()).not.toContain('one.')
			expect(read(file)).toBe(listed)
		},
	)

	it('without --with-text, --yes changes nothing about the delete of the id', async () => {
		const file = write('spec.md', listed)
		expect(await run(['delete', '--yes', file, 'R1'])).toBe(0)
		expect(read(file)).toBe(listed.replace('**R1**', ''))
	})
})
