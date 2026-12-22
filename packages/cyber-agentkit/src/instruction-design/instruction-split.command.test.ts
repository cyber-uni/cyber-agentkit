import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-split-'))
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

## Setup
<!-- ail id: setup -->

Install the package.

### Configure
Write the config.

## Notes
<!-- ail id: notes; depends: #setup -->
`

const write = (name: string, text: string) => {
	mkdirSync(root, { recursive: true })
	writeFileSync(join(root, name), text)
	return join(root, name)
}
const read = (path: string) => readFileSync(path, 'utf8')

async function run(...args: string[]): Promise<number> {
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

describe('instruction split', () => {
	it('splits a section and remaps chosen depends edges', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(
			await run('split', file, 'setup', '--at', 'Configure', '--next-id', 'configure', '--edge', 'notes=configure'),
		).toBe(0)
		expect(printed()).toMatch(/split setup at Configure into configure/)
		const next = read(file)
		expect(next).toContain('## Configure')
		expect(next).toContain('<!-- ail id: configure -->')
		expect(next).toContain('depends: #configure')
	})

	it('fails when the file does not opt in and writes nothing', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(
			await run('split', file, 'setup', '--at', 'Configure', '--next-id', 'configure', '--edge', 'notes=configure'),
		).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		expect(read(file)).toBe('# Plain\n')
	})

	it('fails when an edge has no chosen part and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run('split', file, 'setup', '--at', 'Configure', '--next-id', 'configure')).toBe(1)
		expect(errors()).toMatch(/missing-edge/)
		expect(read(file)).toBe(optedIn)
	})

	it('rewrites a depends edge of a file named with --also', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail id: verdict; depends: AGENTS.md#setup -->\n\nsetup stays in prose.\n',
		)
		expect(
			await run(
				'split',
				file,
				'setup',
				'--at',
				'Configure',
				'--next-id',
				'configure',
				'--edge',
				'notes=configure',
				'--edge',
				`${also}#verdict=configure`,
				'--also',
				also,
			),
		).toBe(0)
		expect(printed()).toMatch(/split setup at Configure into configure/)
		expect(read(file)).toContain('depends: #configure')
		expect(read(also)).toContain('depends: AGENTS.md#configure')
		expect(read(also)).toContain('setup stays in prose.')
	})

	it('matches an --edge path that differs from --also by a dot segment', async () => {
		const previous = process.cwd()
		process.chdir(root)
		try {
			const file = write('AGENTS.md', optedIn)
			const also = write(
				'notes.md',
				'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail id: verdict; depends: AGENTS.md#setup -->\n',
			)
			expect(
				await run(
					'split',
					file,
					'setup',
					'--at',
					'Configure',
					'--next-id',
					'configure',
					'--edge',
					'notes=configure',
					'--edge',
					'./notes.md#verdict=configure',
					'--also',
					'notes.md',
				),
			).toBe(0)
			expect(read(also)).toContain('depends: AGENTS.md#configure')
		} finally {
			process.chdir(previous)
		}
	})

	it('refuses an --edge file that is not named with --also and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail id: verdict; depends: AGENTS.md#setup -->\n',
		)
		expect(
			await run(
				'split',
				file,
				'setup',
				'--at',
				'Configure',
				'--next-id',
				'configure',
				'--edge',
				'notes=configure',
				'--edge',
				'other.md#verdict=configure',
				'--also',
				also,
			),
		).toBe(2)
		expect(errors()).toContain(
			'bad-edge: --edge other.md#verdict=configure names other.md, which is not a file named with --also',
		)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#setup')
	})

	it('restores the home file when a later named file cannot be written', async () => {
		const file = write('AGENTS.md', optedIn)
		const alsoText = '<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail id: verdict; depends: AGENTS.md#setup -->\n'
		const also = write('notes.md', alsoText)
		let writes = 0
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
			createInstructionCommand({
				writeFile(path, text) {
					writes += 1
					if (writes === 2) throw new Error('disk full')
					writeFileSync(path, text)
				},
			}),
		)
		let code = 0
		try {
			const parsed = await app.parse<number | undefined>([
				'node',
				'cyber-agentkit',
				'instruction',
				'split',
				file,
				'setup',
				'--at',
				'Configure',
				'--next-id',
				'configure',
				'--edge',
				'notes=configure',
				'--edge',
				`${also}#verdict=configure`,
				'--also',
				also,
			])
			code = typeof parsed === 'number' ? parsed : 0
		} catch (error) {
			code = (error as { code?: number }).code ?? 1
		}
		expect(code).toBe(1)
		expect(errors()).toContain(`file-unwritable: ${also} cannot be written: disk full`)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toBe(alsoText)
	})

	it('writes none of the named files when an other-file edge has no chosen part', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail id: verdict; depends: AGENTS.md#setup -->\n',
		)
		expect(
			await run(
				'split',
				file,
				'setup',
				'--at',
				'Configure',
				'--next-id',
				'configure',
				'--edge',
				'notes=configure',
				'--also',
				also,
			),
		).toBe(1)
		expect(errors()).toMatch(/missing-edge/)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#setup')
	})
})
