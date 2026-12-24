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
	root = mkdtempSync(join(tmpdir(), 'instruction-merge-'))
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

Install the package.

## Configure

Write the config.

## Notes
<!-- ail depends: #configure -->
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

describe('instruction merge', () => {
	it('merges two sibling sections and remaps depends edges', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run('merge', file, 'setup', 'configure')).toBe(0)
		expect(printed()).toMatch(/merged configure into setup/)
		const next = read(file)
		expect(next).toContain('### Configure')
		expect(next).not.toContain('depends: #configure')
		expect(next).toContain('depends: #setup')
	})

	it('fails when the file does not opt in and writes nothing', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run('merge', file, 'setup', 'configure')).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		expect(read(file)).toBe('# Plain\n')
	})

	it('fails when the two sections do not share a parent and writes nothing', async () => {
		const nested = `<!-- ail 1.0 -->
# Example

## Setup

### Inner

## Configure
`
		const file = write('AGENTS.md', nested)
		expect(await run('merge', file, 'setup', 'inner')).toBe(1)
		expect(errors()).toMatch(/invalid-merge/)
		expect(read(file)).toBe(nested)
	})

	it('rewrites a depends edge of a file named with --also', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#configure -->\n\nconfigure stays in prose.\n',
		)
		expect(await run('merge', file, 'setup', 'configure', '--also', also)).toBe(0)
		expect(printed()).toMatch(/merged configure into setup/)
		expect(read(file)).toContain('depends: #setup')
		expect(read(also)).toContain('depends: AGENTS.md#setup')
		expect(read(also)).toContain('configure stays in prose.')
	})

	it('writes none of the named files when the merge is refused', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#configure -->\n',
		)
		expect(await run('merge', file, 'setup', 'missing', '--also', also)).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#configure')
	})

	it('writes a target once when a list named both sections', async () => {
		const file = write('AGENTS.md', optedIn.replace('#configure', '#setup, #configure'))
		const also = write(
			'SKILL.md',
			'---\nmetadata:\n  ail: "1.0"\n  ail.depends:\n    - AGENTS.md#setup\n    - AGENTS.md#configure\n---\n# Skill\n',
		)
		expect(await run('merge', file, 'setup', 'configure', '--also', also)).toBe(0)
		expect(read(file)).toContain('<!-- ail depends: #setup -->')
		expect(read(also)).toContain('ail.depends:\n    - AGENTS.md#setup\n---')
	})
})
