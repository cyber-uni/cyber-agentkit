import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-tree-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const write = (name: string, text: string) => {
	mkdirSync(root, { recursive: true })
	writeFileSync(join(root, name), text)
	return join(root, name)
}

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

describe('instruction tree', () => {
	it('prints node counts for an opted-in file', async () => {
		const file = write('AGENTS.md', '<!-- ail 1.0 -->\n# T\n\n## Notes\n<!-- ail id: notes -->\n')
		expect(await run('tree', file)).toBe(0)
		expect(printed()).toMatch(/nodes/)
		expect(printed()).toMatch(/identifiers/)
		expect(printed()).not.toMatch(/kind: heading/)
	})

	it('includes the tree when --full is set', async () => {
		const file = write('AGENTS.md', '<!-- ail 1.0 -->\n# T\n\n## Notes\n<!-- ail id: notes -->\n')
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createInstructionCommand(),
		)
		await app.parse(['node', 'cyber-agentkit', 'instruction', 'tree', file, '--full'])
		expect(printed()).toMatch(/"kind":"heading"/)
		expect(printed()).toMatch(/"kind":"root"/)
	})

	it('fails when the file does not opt in', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run('tree', file)).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
	})
})

describe('instruction trace', () => {
	it('lists the declaration and the depends edges that name it', async () => {
		const file = write(
			'AGENTS.md',
			'<!-- ail 1.0 -->\n# T\n\n## Notes\n<!-- ail id: notes -->\n\n## Other\n<!-- ail depends: #notes -->\n',
		)
		expect(await run('trace', file, 'notes')).toBe(0)
		expect(printed()).toMatch(/id path: notes/)
		expect(printed()).toMatch(/dependents: 1/)
		expect(printed()).toMatch(/#notes/)
	})

	it('fails when the address names nothing', async () => {
		const file = write('AGENTS.md', '<!-- ail 1.0 -->\n# T\n\n## Notes\n<!-- ail id: notes -->\n')
		expect(await run('trace', file, 'missing')).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
	})

	it('lists a depends edge of a file named with --also', async () => {
		const file = write(
			'AGENTS.md',
			'<!-- ail 1.0 -->\n# T\n\n## Notes\n<!-- ail id: notes -->\n\n## Other\n<!-- ail depends: #notes -->\n',
		)
		const also = write('notes.md', '<!-- ail 1.0 -->\n# Notes\n\n## Verdict\n<!-- ail depends: AGENTS.md#notes -->\n')
		expect(await run('trace', file, 'notes', '--also', also)).toBe(0)
		expect(printed()).toMatch(/dependents: 2/)
		expect(printed()).toMatch(/#notes/)
		expect(printed()).toMatch(/AGENTS.md#notes/)
		expect(printed()).toContain(also)
	})
})
