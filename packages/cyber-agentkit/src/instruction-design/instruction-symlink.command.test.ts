import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand, type InstructionCommandOptions } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
let real = ''
let link = ''
let mentions = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-symlink-'))
	mkdirSync(join(root, 'real'))
	real = join(root, 'real', 's.md')
	link = join(root, 'link.md')
	mentions = join(root, 'vl.md')
	writeFileSync(real, home)
	symlinkSync(join('real', 's.md'), link)
	writeFileSync(mentions, mentioning('references'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
const read = (path: string) => readFileSync(path, 'utf8')

const home = `<!-- ail 1.0 -->
# Example

## API

See [s.md#references].

## References

intro

### Extra

last

- **R4** One.
`
const mentioning = (target: string) => `<!-- ail 1.0 -->\n# Notes\n\nSee [link.md#${target}].\n`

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

const split = ['--at', 'Extra', '--next-id', 'extra', '--edge', 'api=extra']
const commands = [
	['rename', ['references', 'sources'], [], 'sources'],
	['move', ['references', '--to', 'api'], [], 'api/references'],
	['split', ['references', ...split], ['--edge', 'vl.md#notes=extra'], 'extra'],
	['merge', ['api', 'references'], [], 'api'],
] as const

describe.each(commands)('instruction %s through a symlink', (name, args, edges, target) => {
	const edgesHere = () => edges.map((one) => one.replace('vl.md', mentions))

	it('rewrites a mention that reaches the file through the link, and the check passes', async () => {
		expect(await run([name, real, ...args, '--also', mentions, ...edgesHere()])).toBe(0)
		expect(read(mentions)).toBe(mentioning(target))
		expect(await run(['check', real, mentions])).toBe(0)
	})

	it('writes the file once when --also names it through the link, and keeps the link', async () => {
		const written: string[] = []
		const writeFile = (path: string, text: string) => {
			written.push(path)
			writeFileSync(path, text)
		}
		expect(await run([name, real, ...args, '--also', link], { writeFile })).toBe(0)
		expect(written).toEqual([real])
		expect(read(real)).toContain(`[s.md#${target}]`)
		expect(lstatSync(link).isSymbolicLink()).toBe(true)
		expect(await run(['check', real])).toBe(0)
	})

	it('writes through a link given as the file, and keeps the link', async () => {
		expect(await run([name, link, ...args, '--also', real, '--also', mentions, ...edgesHere()])).toBe(0)
		expect(lstatSync(link).isSymbolicLink()).toBe(true)
		expect(read(real)).toContain(`[s.md#${target}]`)
		expect(read(mentions)).toBe(mentioning(target))
		expect(await run(['check', real, mentions])).toBe(0)
	})
})

it('rename keeps the new id when a link beside the file is named with --also', async () => {
	const file = join(root, 's.md')
	writeFileSync(file, '<!-- ail 1.0 -->\n# Spec\n\n- **R4** One.\n- **R5** See [s.md#R4].\n')
	symlinkSync('s.md', join(root, 'beside.md'))
	expect(await run(['rename', file, 'R4', 'R9', '--also', join(root, 'beside.md')])).toBe(0)
	expect(read(file)).toBe('<!-- ail 1.0 -->\n# Spec\n\n- **R9** One.\n- **R5** See [s.md#R9].\n')
})

it('split takes the part of an edge by any name of the file that holds it', async () => {
	const alias = join(root, 'alias.md')
	symlinkSync('vl.md', alias)
	const edges = ['--edge', `${alias}#notes=extra`]
	expect(await run(['split', real, 'references', ...split, '--also', mentions, '--also', alias, ...edges])).toBe(0)
	expect(read(mentions)).toBe(mentioning('extra'))
})

it('split takes the part of an edge of the split file by its link', async () => {
	const at = ['--at', 'Extra', '--next-id', 'extra', '--edge', `${link}#api=extra`]
	expect(await run(['split', real, 'references', ...at, '--also', link])).toBe(0)
	expect(read(real)).toContain('[s.md#extra]')
})

it('trace lists a mention that reaches the file through the link, and each use once', async () => {
	expect(await run(['trace', real, 'references', '--also', link, '--also', mentions])).toBe(0)
	expect(printed()).toMatch(/dependents: 2\n/)
	expect(printed()).toContain(`${mentions}:4: link.md#references (mention)`)
})

it('delete is refused while a mention reaches the file through the link', async () => {
	writeFileSync(mentions, mentioning('R4'))
	expect(await run(['delete', real, 'R4', '--also', link, '--also', mentions])).toBe(1)
	expect(errors()).toMatch(/has-dependents.*link\.md#R4/)
	expect(read(real)).toBe(home)
	writeFileSync(mentions, mentioning('references'))
	expect(await run(['delete', real, 'R4', '--also', link, '--also', mentions])).toBe(0)
	expect(read(real)).not.toContain('**R4**')
	expect(lstatSync(link).isSymbolicLink()).toBe(true)
})
