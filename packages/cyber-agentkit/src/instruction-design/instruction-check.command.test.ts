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
	root = mkdtempSync(join(tmpdir(), 'instruction-check-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const head = '<!-- instruction-lang: 1.0 -->\n# T\n'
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

describe('instruction check', () => {
	it('E1: check fails on a duplicate id and names it', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- id: a -->\n## B\n<!-- id: a -->\n`)
		expect(await run('check', file)).toBe(1)
		expect(printed()).toMatch(/error duplicate-id/)
		expect(printed()).toMatch(/failed \(1 failing, 0 warnings\)/)
	})

	it('E2: check passes a file with warnings only, and prints them', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- id: a, b -->\n`)
		expect(await run('check', file)).toBe(0)
		expect(printed()).toMatch(/warning extra-id/)
		expect(printed()).toMatch(/passed \(0 failing, 1 warnings\)/)
	})

	it('E3: check passes a file that does not opt in, and says so', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run('check', file)).toBe(0)
		expect(printed()).toMatch(/does not opt in/)
	})

	it('E4: check resolves an edge to another file relative to the checked file, and fails when it names nothing', async () => {
		write('other.md', `${head}## Y\n<!-- id: y -->\n`)
		const ok = write('AGENTS.md', `${head}## A\n<!-- id: a; depends: other.md#y -->\n`)
		expect(await run('check', ok)).toBe(0)
		const bad = write('BAD.md', `${head}## A\n<!-- id: a; depends: other.md#z, gone.md -->\n`)
		expect(await run('check', bad)).toBe(1)
		expect(printed()).toMatch(/other\.md#z/)
		expect(printed()).toMatch(/gone\.md/)
	})

	it('E5: check tells a file that cannot be read apart from a problem of the file', async () => {
		expect(await run('check', join(root, 'missing.md'))).toBe(1)
		expect(errors()).toMatch(/file-unreadable/)
		expect(printed()).toBe('')
	})

	it('E6: check changes no file and answers the same each time', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- id: a -->\n## B\n<!-- id: a -->\n`)
		await run('check', file)
		const first = printed()
		stdout.mockClear()
		await run('check', file)
		expect(printed()).toBe(first)
	})
})

describe('instruction find', () => {
	const agents = `${head}## Commit Discipline\n<!-- id: commits -->\n\nCommit each unit.\n\n## Other\n\nx\n`

	it('E7: find prints the section text of the id, after its heading is reworded', async () => {
		const file = write('AGENTS.md', agents.replace('Commit Discipline', 'How we commit'))
		expect(await run('find', file, 'commits')).toBe(0)
		expect(printed()).toBe('## How we commit\n<!-- id: commits -->\n\nCommit each unit.\n\n')
	})

	it('E8: find returns the first section of a duplicated id', async () => {
		const file = write('AGENTS.md', `${agents}## Third\n<!-- id: commits -->\n\nlater\n`)
		expect(await run('find', file, 'commits')).toBe(0)
		expect(printed()).not.toContain('later')
	})

	it('E9: find tells a file that does not opt in apart from an id nobody declares', async () => {
		const plain = write('PLAIN.md', '# Plain\n')
		expect(await run('find', plain, 'a')).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		stderr.mockClear()
		const file = write('AGENTS.md', agents)
		expect(await run('find', file, 'nope')).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(printed()).toBe('')
	})
})
