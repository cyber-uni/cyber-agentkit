import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand, type InstructionCommandOptions } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-override-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const write = (name: string, text: string) => {
	const path = join(root, name)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return path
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

/** A guide a plugin ships, and the repository's override of it. */
function files() {
	write('acme/.claude-plugin/plugin.json', '{ "name": "acme" }')
	const guide = write(
		'acme/references/guide.md',
		'<!-- ail 0.1 -->\n# Guide\n\n## Steps\n\n- **R1** Run the tests.\n- **R2** Write a changeset.\n',
	)
	const repo = write(
		'repo/.agents/references/guide.md',
		'<!-- ail 0.1; extends: ref:acme/guide -->\n# Guide\n\n## Steps\n<!-- ail remove: #R2 -->\n\n- **R1** Run the unit tests.\n',
	)
	return { guide, repo }
}

describe('instruction-model across files, with an override', () => {
	it('trace R16, R17: the command tells from the folders which file is the override', async () => {
		const { guide, repo } = files()
		expect(await run(['trace', guide, 'R1', '--also', repo])).toBe(0)
		expect(printed()).toContain(`${repo}:7: **R1** (override: replacement)`)
	})

	it('trace R15: the command says which file it could not tell of', async () => {
		const { guide } = files()
		write('strict/.claude-plugin/plugin.json', '{ "name": "strict" }')
		const other = write('strict/references/guide.md', '<!-- ail 0.1 -->\n# Guide\n')
		expect(await run(['trace', guide, 'R1', '--also', other])).toBe(0)
		expect(printed()).toContain(`${other}: could not tell whether it is an override of ${guide}`)
	})

	it('trace R15, rename R20, delete R26: a user or a local file is an override with no list to say so', async () => {
		vi.stubEnv('HOME', join(root, 'home'))
		vi.stubEnv('USERPROFILE', join(root, 'home'))
		try {
			for (const folder of ['home/.agents', 'repo/.git/cyber-agentkit']) {
				const { guide } = files()
				const own = '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n\n- **R1** Mine.\n'
				const other = write(`${folder}/references/guide.md`, own)
				stdout.mockClear()
				expect(await run(['trace', guide, 'R1', '--also', other])).toBe(0)
				expect(printed()).toContain(`${other}:6: **R1** (override: replacement)`)
				expect(await run(['delete', guide, 'R1', '--also', other])).toBe(1)
				expect(await run(['rename', guide, 'R1', 'R7', '--also', other])).toBe(0)
				expect(read(other)).toBe(own.replace('R1', 'R7'))
			}
		} finally {
			vi.unstubAllEnvs()
		}
	})

	it('delete R25, R26: the command refuses and names the place in the override', async () => {
		const { guide, repo } = files()
		expect(await run(['delete', guide, 'R2', '--also', repo])).toBe(1)
		expect(errors()).toMatch(/has-dependents/)
		expect(errors()).toContain(`${repo}:5: remove: #R2 (override: removal)`)
		expect(read(guide)).toContain('**R2**')
	})

	it('rename R20, R23: the command changes the override with the guide, or refuses and changes neither', async () => {
		const { guide, repo } = files()
		expect(await run(['rename', guide, 'R1', 'R7', '--also', repo])).toBe(0)
		expect(printed()).toContain(`${repo}: rewritten`)
		expect(read(repo)).toContain('**R7** Run the unit tests.')
		write('repo/.agents/references/guide.md', '<!-- ail 0.1 -->\n# Guide\n\n## Steps\n\n- **R9** Ours.\n')
		const before = [read(guide), read(repo)]
		expect(await run(['rename', guide, 'R7', 'R9', '--also', repo])).toBe(1)
		expect(errors()).toMatch(/broken-override/)
		expect(errors()).toContain(repo)
		expect([read(guide), read(repo)]).toEqual(before)
	})

	it('move, split, merge R19 to R29: each command changes the override', async () => {
		const guide = '<!-- ail 0.1 -->\n# Guide\n\n## A\n\n### In\n\n- **R1** One.\n\n## B\n\n- **R2** Two.\n'
		const own = '<!-- ail 0.1 -->\n# Guide\n\n## A\n\n### In\n\n- **R1** Mine.\n'
		const each = async (args: string[]) => {
			write('acme/.claude-plugin/plugin.json', '{ "name": "acme" }')
			const file = write('acme/references/guide.md', guide)
			const repo = write('repo/.agents/references/guide.md', own)
			const [name = '', ...rest] = args
			expect(await run([name, file, ...rest, '--also', repo])).toBe(0)
			return read(repo)
		}
		expect(await each(['move', 'in', '--to', 'b'])).toContain('## B\n\n### In\n\n- **R1** Mine.')
		expect(await each(['split', 'a', '--at', 'In', '--next-id', 'in'])).toBe(
			'<!-- ail 0.1 -->\n# Guide\n\n## In\n\n- **R1** Mine.\n',
		)
		expect(await each(['merge', 'b', 'a'])).toContain('## B\n\n### A\n\n#### In\n\n- **R1** Mine.')
	})

	it('rename R19: the command warns of a file it could not tell of', async () => {
		const { guide } = files()
		write('strict/.claude-plugin/plugin.json', '{ "name": "strict" }')
		const other = write('strict/references/guide.md', '<!-- ail 0.1 -->\n# Guide\n')
		expect(await run(['rename', guide, 'R1', 'R7', '--also', other])).toBe(0)
		expect(errors()).toContain(`override-unclear: ${other}`)
	})
})
