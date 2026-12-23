import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'
import { readWording } from './wording.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-short-keys-'))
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

async function run(...args: string[]): Promise<number> {
	stdout.mockClear()
	stderr.mockClear()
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

const body = '# T\n\n## A\n\n<!-- ail id: a -->\n\nText.\n\n## B\n\n<!-- ail id: b -->\n'
const twice = (rest = body) =>
	`---\nmetadata:\n  ail: "1.0"\n  ail.imports.ctl: ./a.md\n  ail.imports.ctl: ./b.md\n---\n${rest}`

describe('instruction check on short keys (instruction-check R38, R43, R44)', () => {
	it('E38: fails on each problem a short key brings, by its own code and line, for one file and for several (R38, R43)', async () => {
		write('there.md', '# There\n')
		const file = write(
			'AGENTS.md',
			`---
metadata:
  ail: "1.0"
  ail.imports.ctl: there.md
  ail.implements.ctl: there.md
  ail.imports.a.b: there.md
  ail.imports.many: there.md, other.md
  ail.imports.gone: gone.md
  ail.imports.old: ref:recipe@1
  ail.imports.web: https://example.com/page#part
  ail.implements.odd: ref:recipe@1.2
---
# T

## A

<!-- ail id: a; depends: web#other, web#123 -->

See [web#other] and [web#123].
`,
		)
		const problems = [
			[5, 'duplicate-short-key'],
			[6, 'invalid-short-key'],
			[7, 'invalid-declaration'],
			[8, 'missing-declared-file'],
			[9, 'import-version'],
			[11, 'invalid-declaration'],
			[17, 'unresolved-edge'],
		] as const
		expect(await run('check', file)).toBe(1)
		for (const [line, code] of problems) expect(printed()).toContain(`${file}:${line}: error ${code}: `)
		expect(printed()).toContain(`${file}: failed (7 failing, 0 warnings)`)
		expect(printed()).toContain('`web#123`')
		expect(printed()).toContain('an issue is named by its URL')
		expect(printed()).not.toContain('`web#other`')
		expect(await run('check', '--format', 'json', file)).toBe(1)
		const one = JSON.parse(printed() || errors())
		expect(JSON.stringify(one)).not.toContain('"files"')
		expect(await run('check', file, join(root, 'there.md'))).toBe(1)
		for (const [line, code] of problems) expect(printed()).toContain(`${file}:${line}: error ${code}: `)
	})

	it('E39: warns of a tool key in the opt-in comment and of nothing for an asset that is there, and passes unless --strict is given (R44)', async () => {
		write('SKILL.md', '---\nname: s\ndescription: d\n---\n')
		write('assets/brand.logo', 'x\n')
		const file = write('AGENTS.md', `<!-- ail 1.0; imports.logo: asset:brand.logo; sdd.state: approved -->\n${body}`)
		expect(await run('check', file)).toBe(0)
		expect(printed()).toContain('(0 failing, 1 warnings)')
		expect(printed()).toContain('warning misplaced-tool-key: ')
		expect(printed()).toContain('comment of its own')
		expect(await run('check', '--strict', file)).toBe(1)
	})
})

describe('instruction check on asset targets (instruction-check R29)', () => {
	const file = (name: string) => write(name, `<!-- ail 1.0; imports.t: asset:ak795-t.md; depends: t -->\n${body}`)

	it('E41: fails a dependency on a missing asset, for one file and for several', async () => {
		const one = file('AGENTS.md')
		const two = file('docs/b.md')
		expect(await run('check', one)).toBe(1)
		expect(printed()).toContain(`${one}:1: error unresolved-edge: `)
		expect(await run('check', one, two)).toBe(1)
		expect(printed()).toContain(`${two}:1: error unresolved-edge: `)
	})

	it('E41: fails a declared asset that is not there, used or not, and reads as a declared file does', async () => {
		const unused = write('unused.md', `<!-- ail 1.0; imports.t: asset:ak795-t.md; implements.p: gone.md -->\n${body}`)
		expect(await run('check', unused)).toBe(1)
		expect(printed()).toContain(
			`${unused}:1: error missing-declared-file: the short key \`t\` stands for \`asset:ak795-t.md\`, an asset that is not there, or that more than one plugin holds`,
		)
		expect(printed()).toContain(
			`${unused}:1: error missing-declared-file: the short key \`p\` stands for \`gone.md\`, a file that is not there`,
		)
	})

	it('E41: finds the asset in the assets folder of the skill that holds the file', async () => {
		write('skill/SKILL.md', '---\nname: s\ndescription: d\n---\n')
		write('skill/assets/ak795-t.md', 'x\n')
		const inside = file('skill/references/a.md')
		expect(await run('check', inside)).toBe(0)
		expect(await run('check', inside, join(root, 'skill/SKILL.md'))).toBe(0)
		expect(await run('check', file('outside.md'))).toBe(1)
	})

	it('E42: finds the asset in the assets folder of the plugin that holds the file', async () => {
		write('plug/.claude-plugin/plugin.json', '{"name":"ak795-plug"}')
		write('plug/skills/s/SKILL.md', '---\nname: s\ndescription: d\n---\n')
		write('plug/assets/ak795-shared.md', 'x\n')
		const named = (path: string, name: string) => write(path, `<!-- ail 1.0; depends: asset:${name} -->\n${body}`)
		for (const path of ['plug/skills/s/references/a.md', 'plug/references/r.md'])
			for (const name of ['ak795-shared.md', 'ak795-plug/ak795-shared.md'])
				expect([path, name, await run('check', named(path, name))]).toEqual([path, name, 0])
		expect(await run('check', named('outside.md', 'ak795-shared.md'))).toBe(1)
		expect(await run('check', named('plug/skills/s/references/b.md', 'ak795-gone.md'))).toBe(1)
	})
})

describe('front matter that writes a declaration twice (instruction-model/imports R5)', () => {
	it('E40: fails the check and says why, though the file also holds an opt-in comment (R5, R43)', async () => {
		for (const text of [twice(), twice(`<!-- ail 1.0 -->\n${body}`)]) {
			const file = write('AGENTS.md', text)
			for (const paths of [[file], [root]]) {
				expect(await run('check', ...paths)).toBe(1)
				expect(printed()).toMatch(/AGENTS\.md:5: error repeated-declaration: .*`ail\.imports\.ctl` twice/)
				expect(printed()).not.toContain('opt in')
			}
		}
	})

	it('E40: refuses it in every command that needs the model, names it, writes nothing, and none says it does not opt in (R5, R30)', async () => {
		const file = write('AGENTS.md', twice())
		const good = write('GOOD.md', `<!-- ail 1.0 -->\n\n${body}`)
		const plugin = dirname(write('plugin/plugin.json', '{"name":"plug"}'))
		for (const args of [
			['find', file, 'a'],
			['tree', file],
			['trace', file, 'a'],
			['trace', good, 'a', '--also', file],
			['rename', file, 'a', 'c'],
			['rename', good, 'a', 'c', '--also', file],
			['delete', file, 'a'],
			['delete', good, 'b', '--also', file],
			['move', good, 'a', '--to', 'b', '--also', file],
			['merge', good, 'a', 'b', '--also', file],
			['split', good, 'a', '--at', 'More', '--next-id', 'more', '--also', file],
			['move', file, 'a', '--to', good],
			['merge', file, 'a', 'b'],
			['annotate', file, 'a', 'sdd.state', 'draft'],
			['init', file],
			['explain', file],
			['judge', file, '--root', plugin],
			['enhance', file, '--root', plugin],
			['format', file],
			['format', '--check', file],
		]) {
			expect(await run(...args), args.join(' ')).toBe(1)
			const said = `${printed()}${errors()}`
			expect(said, args.join(' ')).toContain('`ail.imports.ctl` twice')
			expect(said, args.join(' ')).toContain('AGENTS.md:5: ')
			expect(said, args.join(' ')).not.toMatch(/not.opt/)
		}
		expect(readFileSync(file, 'utf8')).toBe(twice())
		expect(readFileSync(good, 'utf8')).toBe(`<!-- ail 1.0 -->\n\n${body}`)
	})

	it('E40: refuses it as a wording a comparison names by a section (R5)', () => {
		write('AGENTS.md', twice())
		expect(readWording('AGENTS.md#a', root)).toMatchObject({
			code: 'repeated-declaration',
			problem: expect.stringContaining('AGENTS.md:5: '),
		})
	})
})
