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
	root = mkdtempSync(join(tmpdir(), 'instruction-move-'))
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

## API
<!-- ail id: api -->

## References
<!-- ail id: references -->

## Setup
<!-- ail id: setup; depends: #references -->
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

describe('instruction move', () => {
	it('names the edge it cannot find as written, and writes no file', async () => {
		const file = write('AGENTS.md', optedIn)
		const escaped = `---
name: s
metadata:
  ail: "1.0"
  ail.depends: "AGENTS.md\\u0023references"
---
# S
`
		const other = write('SKILL.md', escaped)
		expect(await run('move', file, 'references', '--to', 'api', '--also', other)).not.toBe(0)
		expect(errors()).toContain('unlocated-edge')
		expect(errors()).toContain('SKILL.md has a depends edge to AGENTS.md#references')
		expect(errors()).not.toContain('section-not-found')
		expect(read(file)).toBe(optedIn)
		expect(read(other)).toBe(escaped)
	})

	it('moves a section under another parent and rewrites depends edges', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run('move', file, 'references', '--to', 'api')).toBe(0)
		expect(printed()).toMatch(/moved references to api/)
		const next = read(file)
		expect(next).toContain('### References')
		expect(next).toContain('depends: #api/references')
		expect(next.indexOf('## API')).toBeLessThan(next.indexOf('### References'))
	})

	it('fails when the file does not opt in and writes nothing', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run('move', file, 'references', '--to', 'api')).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		expect(read(file)).toBe('# Plain\n')
	})

	it('fails when the address names nothing and writes nothing', async () => {
		const file = write('AGENTS.md', optedIn)
		expect(await run('move', file, 'missing', '--to', 'api')).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(read(file)).toBe(optedIn)
	})

	it('rewrites a depends edge of a file named with --also', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#references -->\n\nreferences stays in prose.\n',
		)
		expect(await run('move', file, 'references', '--to', 'api', '--also', also)).toBe(0)
		expect(printed()).toMatch(/moved references to api/)
		expect(read(file)).toContain('### References')
		expect(read(also)).toContain('depends: AGENTS.md#api/references')
		expect(read(also)).toContain('references stays in prose.')
	})

	it('writes none of the named files when the move is refused', async () => {
		const file = write('AGENTS.md', optedIn)
		const also = write(
			'notes.md',
			'<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#references -->\n',
		)
		expect(await run('move', file, 'missing', '--to', 'api', '--also', also)).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(read(file)).toBe(optedIn)
		expect(read(also)).toContain('depends: AGENTS.md#references')
	})
})
