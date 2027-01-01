import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { HarnessId } from '../harness/harness-id.js'
import { buildHookCommand, parseHookCommand } from './hook-command.js'
import { InstallError, type InstallRequest, installInstruction } from './install-instruction.js'
import { listInstalled, type UninstallRequest, uninstallInstruction } from './uninstall-instruction.js'

const rules = '# Rules\n\nIntro.\n\n## Retros\n\nCheck whether a retrospective is due.\n\n## Other\n\nUnrelated.\n'
const retros = '## Retros\n\nCheck whether a retrospective is due.\n'

const bases: string[] = []
afterEach(() => {
	for (const base of bases.splice(0)) rmSync(base, { recursive: true, force: true })
})

function write(path: string, text: string): string {
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return path
}

const read = (path: string) => readFileSync(path, 'utf8')
const json = (path: string) => JSON.parse(read(path))

function world() {
	const base = realpathSync(mkdtempSync(join(tmpdir(), 'uninstall-')))
	bases.push(base)
	const root = join(base, 'project')
	const home = join(base, 'home')
	mkdirSync(join(root, '.git'), { recursive: true })
	mkdirSync(home)
	return { root, home, source: write(join(base, 'plugin', 'rules.md'), rules) }
}

type World = ReturnType<typeof world>

function install(at: World, harness: HarnessId, more: Partial<InstallRequest> = {}) {
	return installInstruction({
		source: at.source,
		heading: 'Retros',
		as: 'hook',
		scope: 'project',
		harness,
		root: at.root,
		cwd: at.root,
		home: at.home,
		env: {},
		version: '9.9.9',
		...more,
	})
}

function uninstall(at: World, more: Partial<UninstallRequest> = {}) {
	return uninstallInstruction({
		name: 'retros',
		as: 'hook',
		scope: 'project',
		harness: 'claude-code',
		root: at.root,
		home: at.home,
		env: {},
		version: '9.9.9',
		...more,
	})
}

const list = (at: World, version = '9.9.9') =>
	listInstalled({ root: at.root, home: at.home, env: {}, version }).installed

const settings = (at: World) => join(at.root, '.claude/settings.json')
const copy = (base: string) => join(base, '.agents/instructions/retros.md')
const record = (base: string) => join(base, '.agents/instructions/retros.sections.json')
const ours = (more = '') =>
	`npx -y cyber-agentkit@3.2.0 instruction inject --name retros --harness claude-code --scope project${more}`

describe('the hook command', () => {
	it.each([
		{},
		{ source: 'docs/rules.md' },
		{ source: "docs/it's here.md", heading: 'Commit "Discipline" --heading x' },
	])('is read back as written: %o', (more) => {
		const parts = { version: '3.2.0', name: 'retros', harness: 'codex', scope: 'user', ...more } as const
		expect(parseHookCommand(buildHookCommand(parts))).toEqual(parts)
	})

	it.each([`${ours()} && echo mine`, `FOO=1 ${ours()}`, ours(' --extra')])(
		'is not one install wrote: %s',
		(command) => {
			expect(parseHookCommand(command)).toBeUndefined()
		},
	)
})

describe('uninstall a hook', () => {
	it('keeps the other hooks of the event and of the matcher group, and every other setting in order', () => {
		const at = world()
		const mine = { type: 'command', command: 'echo mine' }
		const theirs = { matcher: 'resume', hooks: [{ type: 'command', command: 'echo theirs' }] }
		const other = { type: 'command', command: ours().replace('--name retros', '--name other') }
		const before = {
			model: 'opus',
			hooks: {
				Stop: [{ hooks: [mine] }],
				SessionStart: [theirs, { matcher: 'startup', hooks: [mine, { type: 'command', command: ours() }, other] }],
			},
			permissions: { allow: ['Read'] },
		}
		write(settings(at), `${JSON.stringify(before, null, '\t')}\n`)
		expect(uninstall(at).status).toBe('removed')
		const after = {
			...before,
			hooks: { ...before.hooks, SessionStart: [theirs, { matcher: 'startup', hooks: [mine, other] }] },
		}
		expect(read(settings(at))).toBe(`${JSON.stringify(after, null, '\t')}\n`)
	})

	it('restores the settings install changed, in the indentation the repository asks for', () => {
		const at = world()
		write(join(at.root, '.editorconfig'), 'root = true\n[*]\nindent_style = space\nindent_size = 2\n')
		const before = `${JSON.stringify({ env: { A: '1' }, hooks: { Stop: [] } }, null, 2)}\n`
		write(settings(at), before)
		install(at, 'claude-code')
		uninstall(at)
		expect(read(settings(at))).toBe(before)
		expect(existsSync(copy(at.root))).toBe(false)
	})

	it.each(['not json', '[]', '{"hooks":{"SessionStart":{}}}', '// comment\n{}'])(
		'refuses a settings file that does not parse, and leaves it: %s',
		(text) => {
			const at = world()
			write(settings(at), text)
			expect(() => uninstall(at)).toThrow(InstallError)
			expect(read(settings(at))).toBe(text)
		},
	)

	it('changes no harness when one of all has a settings file that does not parse', () => {
		const at = world()
		install(at, 'claude-code')
		const before = read(settings(at))
		write(join(at.root, '.codex/hooks.json'), 'nope')
		expect(() => uninstall(at, { harness: 'all' })).toThrow(InstallError)
		expect(read(settings(at))).toBe(before)
	})

	it('keeps the copy when another harness has a settings file that cannot be read', () => {
		const at = world()
		install(at, 'claude-code')
		write(join(at.root, '.codex/hooks.json'), 'nope')
		expect(uninstall(at).notes.join(' ')).toContain('is kept')
		expect(existsSync(copy(at.root))).toBe(true)
	})

	it('removes one harness, and the copy only with the last', () => {
		const at = world()
		for (const harness of ['claude-code', 'codex', 'copilot-cli'] as const) install(at, harness)
		uninstall(at)
		expect(existsSync(copy(at.root))).toBe(true)
		expect(json(join(at.root, '.codex/hooks.json')).hooks.SessionStart).toHaveLength(1)
		uninstall(at, { harness: 'codex' })
		expect(existsSync(copy(at.root))).toBe(true)
		expect(uninstall(at, { harness: 'copilot-cli' }).removed).toContain(copy(at.root))
		expect(existsSync(copy(at.root))).toBe(false)
		expect(existsSync(join(at.root, '.github/hooks/agentkit-retros.json'))).toBe(false)
	})

	it('removes every harness at once, at one scope only', () => {
		const at = world()
		for (const harness of ['claude-code', 'codex', 'copilot-cli'] as const) {
			install(at, harness)
			install(at, harness, { scope: 'user' })
		}
		uninstall(at, { harness: 'all', scope: 'user' })
		expect(list(at).map((one) => one.scope)).toEqual(['project', 'project', 'project'])
		expect(existsSync(copy(at.home))).toBe(false)
		expect(existsSync(copy(at.root))).toBe(true)
		uninstall(at, { harness: 'all' })
		expect(list(at)).toEqual([])
		expect(json(settings(at))).toEqual({})
	})

	it('tells apart the scopes that share a file in the home folder', () => {
		const at = world()
		const home = { ...at, root: at.home }
		install(home, 'claude-code', { scope: 'user' })
		expect(uninstall(home).status).toBe('not-installed')
		expect(uninstall(home, { scope: 'user' }).status).toBe('removed')
	})

	it('reports an edited hook and leaves it unless forced', () => {
		const at = world()
		const text = JSON.stringify({
			hooks: { SessionStart: [{ hooks: [{ type: 'command', command: `${ours()}; echo` }] }] },
		})
		write(settings(at), text)
		expect(uninstall(at)).toMatchObject({ status: 'kept', removed: [] })
		expect(read(settings(at))).toBe(text)
		expect(uninstall(at, { force: true }).status).toBe('removed')
		expect(json(settings(at))).toEqual({})
	})

	it('removes a hook an older version wrote, with a quoted live source', () => {
		const at = world()
		write(
			settings(at),
			JSON.stringify({
				hooks: {
					SessionStart: [{ hooks: [{ type: 'command', command: ours(" --source 'my rules.md' --heading Retros") }] }],
				},
			}),
		)
		write(copy(at.root), 'not this hook’s')
		expect(list(at)).toMatchObject([{ version: '3.2.0', outdated: true, state: 'present' }])
		expect(uninstall(at).removed).toEqual([settings(at)])
		expect(existsSync(copy(at.root))).toBe(true)
	})

	it('changes nothing for a name that is not installed, and on a second run', () => {
		const at = world()
		install(at, 'claude-code')
		const before = read(settings(at))
		expect(uninstall(at, { name: 'nope' })).toMatchObject({ status: 'not-installed', removed: [] })
		expect(read(settings(at))).toBe(before)
		uninstall(at)
		expect(uninstall(at)).toMatchObject({ status: 'not-installed', removed: [] })
	})

	it('writes nothing without `as`', () => {
		const at = world()
		install(at, 'claude-code')
		const before = read(settings(at))
		expect(uninstall(at, { as: undefined })).toMatchObject({ status: 'planned', found: [{ as: 'hook' }] })
		expect(read(settings(at))).toBe(before)
	})

	it('says where else the name is installed', () => {
		const at = world()
		install(at, 'codex')
		expect(uninstall(at).notes.join(' ')).toContain('also installed as a hook for codex')
	})

	it('refuses a name that is not one', () => {
		expect(() => uninstall(world(), { name: '../x' })).toThrow(InstallError)
	})

	it('needs a harness to remove a hook when none is detected', () => {
		const at = world()
		install(at, 'claude-code')
		expect(() => uninstall(at, { harness: 'unknown' })).toThrow(/--harness all/)
	})
})

describe('uninstall a section', () => {
	const agents = (at: World) => join(at.root, 'AGENTS.md')
	const section = (at: World, more: Partial<InstallRequest> = {}) => install(at, 'codex', { as: 'section', ...more })
	const remove = (at: World, more: Partial<UninstallRequest> = {}) =>
		uninstall(at, { as: 'section', harness: 'codex', ...more })

	it.each(['# Mine\n\nKeep.\n', '# Mine\n\nKeep.\n\n', '# Mine\n\nKeep.', '# Mine\r\n\r\nKeep.\r\n', ''])(
		'restores the file as it was: %j',
		(before) => {
			const at = world()
			write(agents(at), before)
			section(at)
			expect(remove(at).status).toBe('removed')
			expect(read(agents(at))).toBe(before)
			expect(existsSync(record(at.root))).toBe(false)
		},
	)

	it('deletes a file install created, and does nothing the second time', () => {
		const at = world()
		section(at)
		remove(at)
		expect(existsSync(agents(at))).toBe(false)
		expect(remove(at)).toMatchObject({ status: 'not-installed', removed: [] })
	})

	it('keeps what follows, and sections installed after it', () => {
		const at = world()
		write(agents(at), '# Mine\n')
		section(at)
		section(at, { heading: 'Other' })
		write(agents(at), `${read(agents(at))}\n## Later\n\nMine.\n`)
		remove(at, { name: 'other' })
		remove(at)
		expect(read(agents(at))).toBe('# Mine\n\n## Later\n\nMine.\n')
	})

	it('counts a deeper section another install added as no edit', () => {
		const at = world()
		section(at)
		section(at, {
			source: write(join(at.root, '../deeper.md'), '### Deeper\n\nMore.\n'),
			heading: undefined,
			name: 'deeper',
		})
		expect(remove(at).status).toBe('removed')
		expect(read(agents(at))).toBe('### Deeper\n\nMore.\n')
	})

	it.each([
		['an annotated heading', (text: string) => text.replace('## Retros', '## Retros <!-- ail id: r -->')],
		['changed words', (text: string) => text.replace('due', 'late')],
		['an added paragraph', (text: string) => `${text}\nMy own rule.\n`],
		['an added line', (text: string) => `${text}My own rule.\n`],
	])('leaves a section with %s, unless forced', (_, edit) => {
		const at = world()
		write(agents(at), '# Mine\n')
		section(at)
		const edited = `${edit(read(agents(at)))}\n## Later\n\nMine.\n`
		write(agents(at), edited)
		expect(list(at)).toMatchObject([{ as: 'section', state: 'edited' }])
		expect(remove(at)).toMatchObject({ status: 'kept', removed: [] })
		expect(read(agents(at))).toBe(edited)
		expect(remove(at, { force: true }).status).toBe('removed')
		expect(read(agents(at))).toBe('# Mine\n\n## Later\n\nMine.\n')
	})

	it('leaves the file when the text is no longer found, and forgets the record only when forced', () => {
		const at = world()
		section(at)
		write(agents(at), '## Renamed\n')
		expect(remove(at).status).toBe('kept')
		expect(existsSync(record(at.root))).toBe(true)
		remove(at, { force: true })
		expect(read(agents(at))).toBe('## Renamed\n')
		expect(existsSync(record(at.root))).toBe(false)
	})

	it('does not remove a section install found already there', () => {
		const at = world()
		write(agents(at), retros)
		section(at)
		expect(remove(at).status).toBe('not-installed')
		expect(read(agents(at))).toBe(retros)
	})

	it('removes one harness’s global file at user scope', () => {
		const at = world()
		section(at, { scope: 'user' })
		install(at, 'claude-code', { as: 'section', scope: 'user' })
		remove(at, { scope: 'user' })
		expect(existsSync(join(at.home, '.codex/AGENTS.md'))).toBe(false)
		expect(read(join(at.home, '.claude/CLAUDE.md'))).toBe(retros)
		remove(at, { scope: 'user', harness: 'all' })
		expect(existsSync(record(at.home))).toBe(false)
	})

	it('refuses a record that does not parse, and leaves the file', () => {
		const at = world()
		section(at)
		write(record(at.root), 'nope')
		expect(() => remove(at)).toThrow(InstallError)
		expect(read(agents(at))).toBe(retros)
	})
})
