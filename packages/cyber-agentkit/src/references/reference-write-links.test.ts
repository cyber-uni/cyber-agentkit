import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { holds } from '../assets/link-location.js'
import { editFrontmatter } from './create-reference.js'
import { bundleDefaults } from './reference-bundle.js'
import { customizeReference } from './reference-customize.js'
import type { ReferenceLayers } from './reference-layers.js'
import { migrateReferences } from './reference-migrate.js'
import { referenceNotice } from './reference-notice.js'
import { createReference, deleteReference } from './write-reference.js'

function tempDir(): string {
	return mkdtempSync(join(tmpdir(), 'reference-links-'))
}

function write(root: string, relPath: string, content: string): string {
	const path = join(root, relPath)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
	return path
}

function link(target: string, root: string, relPath: string): string {
	const path = join(root, relPath)
	mkdirSync(dirname(path), { recursive: true })
	symlinkSync(target, path)
	return path
}

/** Every file, folder, and link below a folder, with each file's text. */
function snapshot(dir: string): string[] {
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.map((entry) => {
			const path = join(entry.parentPath, entry.name)
			return entry.isFile() ? `${path}: ${readFileSync(path, 'utf8')}` : path
		})
		.sort()
}

/** A repository, a folder outside it, and a home. */
function setup() {
	const root = tempDir()
	mkdirSync(join(root, '.git'))
	const outside = tempDir()
	const home = tempDir()
	write(root, 'request.txt', 'say more\n')
	write(root, 'body.md', '## Overview\n\nmore\n')
	const options = { root, cwd: root, home, env: {} }
	const generated = { request: 'request.txt', body: 'body.md' }
	return { root, outside, home, options, generated }
}

type Setup = ReturnType<typeof setup>

/** Refused for a dry run and a real run, leaving the repository and the outside folder as they were. */
async function expectRefused({ root, outside }: Setup, run: (dryRun: boolean) => Promise<unknown>): Promise<void> {
	const before = [snapshot(root), snapshot(outside)]
	for (const dryRun of [true, false]) {
		await expect(run(dryRun)).rejects.toMatchObject({ code: 'link-refused', usage: false })
	}
	expect([snapshot(root), snapshot(outside)]).toEqual(before)
}

const held = '---\ndescription: held\n---\n\n## Overview\n\nold\n'

/** Ways a repo-tier `<name>.md` can be led where it may not be written. */
const escapes: [string, (s: Setup, rel: string) => void][] = [
	['a file link to a file outside', (s, rel) => link(write(s.outside, 'other.md', '## Other\n'), s.root, rel)],
	['a file link to nothing outside', (s, rel) => link(join(s.outside, 'new.md'), s.root, rel)],
	['a file link to nothing inside', (s, rel) => link(join(s.root, 'new.md'), s.root, rel)],
	['a looping link', (s, rel) => link(join(s.root, rel), s.root, rel)],
	['a link into .git', (s, rel) => link(write(s.root, '.git/config', 'x\n'), s.root, rel)],
	['a link into node_modules', (s, rel) => link(write(s.root, 'node_modules/p/a.md', 'x\n'), s.root, rel)],
	['an .agents folder linked outside', (s) => link(s.outside, s.root, '.agents')],
	['a references folder linked outside', (s) => link(s.outside, s.root, '.agents/references')],
	['a references folder linked to nothing', (s) => link(join(s.root, 'nowhere'), s.root, '.agents/references')],
]

describe('a repo write that links lead elsewhere', () => {
	it.each(escapes)('create refuses %s', async (_, arrange) => {
		const s = setup()
		arrange(s, '.agents/references/name.md')
		await expectRefused(s, (dryRun) => createReference('name', { ...s.options, dryRun }))
	})

	it.each(escapes)('customize refuses %s', async (_, arrange) => {
		const s = setup()
		arrange(s, '.agents/references/name.md')
		await expectRefused(s, (dryRun) => customizeReference('name', { ...s.options, ...s.generated, dryRun }))
	})

	it.each(escapes)('delete refuses %s', async (_, arrange) => {
		const s = setup()
		arrange(s, '.agents/references/name.md')
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, dryRun }))
	})

	it('customize refuses to delete a file whose picks were all it held', async () => {
		const s = setup()
		link(write(s.outside, 'name.md', '---\nextends: [default]\n---\n'), s.root, '.agents/references/name.md')
		await expectRefused(s, (dryRun) => customizeReference('name', { ...s.options, extends: ['none'], dryRun }))
	})

	it.each(['name.json', 'name.meta.md'])('customize refuses %s linked outside', async (linked) => {
		const s = setup()
		write(s.root, '.agents/references/name.json', '{}\n')
		write(s.root, '.agents/references/name.meta.md', '---\nrequest: old\n---\n')
		const path = join(s.root, '.agents/references', linked)
		const target = write(s.outside, linked, readFileSync(path, 'utf8'))
		rmSync(path)
		symlinkSync(target, path)
		write(s.root, 'body.json', '{"a":1}\n')
		const args = { request: 'request.txt', body: 'body.json' }
		await expectRefused(s, (dryRun) => customizeReference('name', { ...s.options, ...args, dryRun }))
	})

	it('delete refuses a metadata file linked outside, and keeps the data file', async () => {
		const s = setup()
		write(s.root, '.agents/references/name.json', '{}\n')
		link(write(s.outside, 'name.meta.md', 'x\n'), s.root, '.agents/references/name.meta.md')
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, dryRun }))
	})
})

describe('a project section or a source folder that links lead elsewhere', () => {
	const places: [string, string, Record<string, string>, string][] = [
		['--in', 'app/.agents/references', { in: 'app' }, 'name.md'],
		['--plugin', 'plug/references', { pluginFolder: 'plug' }, 'name.md'],
		['--default', 'skill/references', { default: 'skill' }, 'name.default.md'],
	]

	function arranged(): Setup {
		const s = setup()
		mkdirSync(join(s.root, 'app'))
		write(s.root, 'plug/plugin.json', '{"name":"plug"}')
		write(s.root, 'skill/SKILL.md', '---\nname: skill\ndescription: d\n---\n')
		return s
	}

	it.each(places)('%s: create and delete refuse a folder linked outside', async (_, dir, place) => {
		const s = arranged()
		link(s.outside, s.root, dir)
		await expectRefused(s, (dryRun) => createReference('name', { ...s.options, ...place, dryRun }))
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, ...place, dryRun }))
	})

	it.each(places)('%s: create and delete refuse a file linked outside', async (_, dir, place, file) => {
		const s = arranged()
		link(write(s.outside, 'o.md', held), s.root, `${dir}/${file}`)
		await expectRefused(s, (dryRun) => createReference('name', { ...s.options, ...place, dryRun }))
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, ...place, dryRun }))
	})

	it('--in: customize refuses a file linked outside', async () => {
		const s = arranged()
		link(write(s.outside, 'o.md', ''), s.root, 'app/.agents/references/name.md')
		await expectRefused(s, (dryRun) => customizeReference('name', { ...s.options, ...s.generated, in: 'app', dryRun }))
	})

	it('--in: delete refuses a folder that is a link out of the root', async () => {
		const s = setup()
		write(s.outside, '.agents/references/name.md', 'x\n')
		link(s.outside, s.root, 'app')
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, in: 'app', dryRun }))
	})
})

describe('links that stay inside the repository', () => {
	it('are written through, and deleted as the link', async () => {
		const s = setup()
		const shared = write(s.root, 'docs/name.md', '')
		const path = link(shared, s.root, '.agents/references/name.md')

		await createReference('name', s.options)
		expect(readFileSync(shared, 'utf8')).toContain('## Overview')
		await deleteReference('name', s.options)
		expect(existsSync(path)).toBe(false)
		expect(existsSync(shared)).toBe(true)
	})

	it('include a references folder linked to another folder of the repository', async () => {
		const s = setup()
		mkdirSync(join(s.root, 'docs'))
		link(join(s.root, 'docs'), s.root, '.agents/references')

		await createReference('name', s.options)
		expect(existsSync(join(s.root, 'docs/name.md'))).toBe(true)
	})

	it('include a link to a shared folder from a package of the repository given as the root', async () => {
		const s = setup()
		const workspace = join(s.root, 'packages/a')
		write(workspace, 'package.json', '{}')
		const shared = write(s.root, 'shared/name.md', '')
		link(shared, workspace, '.agents/references/name.md')

		await createReference('name', { ...s.options, root: workspace, cwd: workspace })
		expect(readFileSync(shared, 'utf8')).toContain('## Overview')
	})

	it('are judged the same under a root given as a link', async () => {
		const s = setup()
		const root = link(s.root, tempDir(), 'repo-link')
		const options = { ...s.options, root, cwd: root }

		await createReference('name', options)
		expect(existsSync(join(s.root, '.agents/references/name.md'))).toBe(true)

		link(join(s.outside, 'x.md'), s.root, '.agents/references/away.md')
		await expectRefused(s, (dryRun) => createReference('away', { ...options, dryRun }))
	})
})

describe('a tool folder behind the links', () => {
	it('refuses a link into a node_modules that is itself a link', async () => {
		const s = setup()
		write(s.root, 'vendor/p/name.md', 'x\n')
		link(join(s.root, 'vendor'), s.root, 'node_modules')
		link(join(s.root, 'node_modules/p/name.md'), s.root, '.agents/references/name.md')
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, dryRun }))
	})

	it('refuses a link into what a .git that is itself a link names', async () => {
		const s = setup()
		rmSync(join(s.root, '.git'), { recursive: true })
		write(s.root, 'store/config', 'x\n')
		link(join(s.root, 'store'), s.root, '.git')
		link(join(s.root, '.git/config'), s.root, '.agents/references/name.md')
		await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, dryRun }))
	})

	it.each(['packages/a/node_modules/p/a.md', 'modules/sub/.git/config'])(
		'refuses a references file linked into %s',
		async (target) => {
			const s = setup()
			link(write(s.root, target, 'x\n'), s.root, '.agents/references/name.md')
			await expectRefused(s, (dryRun) => createReference('name', { ...s.options, dryRun }))
			await expectRefused(s, (dryRun) => deleteReference('name', { ...s.options, dryRun }))
		},
	)

	it.each([
		['pnpm-workspace.yaml', 'packages: []\n'],
		['package.json', '{"workspaces":[]}'],
	])('follows a link to a shared folder from a nested workspace root holding %s', async (file, text) => {
		const s = setup()
		const workspace = join(s.root, 'nested')
		write(workspace, file, text)
		const shared = write(s.root, 'shared/name.md', '')
		link(shared, workspace, '.agents/references/name.md')

		await createReference('name', { ...s.options, root: workspace, cwd: workspace })
		expect(readFileSync(shared, 'utf8')).toContain('## Overview')
	})
})

describe('a project section or a source folder under a home folder used as the root', () => {
	it.each([
		['--in', 'app/.agents/references', { in: 'app' }],
		['--plugin', 'plug/references', { pluginFolder: 'plug' }],
	])('%s keeps the project rule', async (_, dir, place) => {
		const s = setup()
		mkdirSync(join(s.home, 'app'))
		write(s.home, 'plug/plugin.json', '{"name":"plug"}')
		link(s.outside, s.home, dir)
		const options = { ...s.options, root: s.home, cwd: s.home, ...place }
		const at = { ...s, root: s.home }
		await expectRefused(at, (dryRun) => createReference('name', { ...options, dryRun }))
		await expectRefused(at, (dryRun) => deleteReference('name', { ...options, dryRun }))
	})
})

describe('a references folder linked to a folder above .git and node_modules', () => {
	it('reaches neither, since neither is a reference name', async () => {
		const s = setup()
		write(s.root, 'node_modules/README.md', '---\nmerge: first-wins\n---\n')
		link(s.root, s.root, '.agents/references')
		// Only the two folders: a walk of the root would go round through the link.
		const tools = () => ['.git', 'node_modules'].flatMap((name) => snapshot(join(s.root, name)))
		const before = tools()

		for (const name of ['node_modules', '.git']) {
			await expect(deleteReference(name, s.options)).rejects.toMatchObject({ code: 'name-invalid' })
		}
		const layers: ReferenceLayers = { layers: [], root: s.root, projects: new Map(), harnesses: [] }
		migrateReferences(layers, { root: s.root, home: s.home, write: true })
		expect(readFileSync(join(s.root, 'node_modules/README.md'), 'utf8')).toContain('first-wins')
		expect(tools()).toEqual(before)
	})
})

describe('the user tier', () => {
	it('follows the person’s own links, to a folder and to a file', async () => {
		const s = setup()
		link(s.outside, s.home, '.agents/references')
		await createReference('name', { ...s.options, scope: 'user' })
		expect(existsSync(join(s.outside, 'name.md'))).toBe(true)

		const target = write(tempDir(), 'other.md', '')
		symlinkSync(target, join(s.outside, 'other.md'))
		await customizeReference('other', { ...s.options, ...s.generated, scope: 'user' })
		expect(readFileSync(target, 'utf8')).toContain('more')
		expect(lstatSync(join(s.outside, 'other.md')).isSymbolicLink()).toBe(true)
	})

	it.each(['.agents/references/name.md', '.agents/references'])(
		'refuses a dangling link at %s with a code',
		async (rel) => {
			const s = setup()
			link(join(s.outside, 'gone', 'x'), s.home, rel)
			const options = { ...s.options, scope: 'user' }
			// The home folder stands in for the repository in the snapshot: it holds the link.
			const at = { ...s, root: s.home }
			await expectRefused(at, (dryRun) => createReference('name', { ...options, dryRun }))
			await expectRefused(at, (dryRun) => customizeReference('name', { ...options, ...s.generated, dryRun }))
			await expectRefused(at, (dryRun) => deleteReference('name', { ...options, dryRun }))
		},
	)

	it('covers the repo scope when the home folder is the project folder, given as itself or as a link', async () => {
		const s = setup()
		link(s.outside, s.home, '.agents/references')
		const at = link(s.home, tempDir(), 'home-link')
		for (const [root, name] of [
			[s.home, 'first'],
			[at, 'second'],
		] as const) {
			await createReference(name, { ...s.options, root, cwd: root })
			expect(existsSync(join(s.outside, `${name}.md`))).toBe(true)
		}
	})
})

describe('migrate and links', () => {
	const legacy = '---\nmerge: first-wins\n---\n\n## Overview\n\nold\n'

	function migrate(s: Setup, args: { write?: boolean; plugin?: string; default?: string; root?: string } = {}) {
		const root = args.root ?? s.root
		const layers: ReferenceLayers = {
			layers: [
				{
					tier: 'plugin',
					plugin: 'acme',
					dir: join(s.home, 'acme/references'),
				},
			],
			root,
			projects: new Map(),
			harnesses: [],
		}
		return migrateReferences(layers, { ...args, root, home: s.home })
	}

	/** Every row on `path` is manual, and neither a dry run nor a real one changes either folder. */
	function expectManual(s: Setup, path: string, args: { plugin?: string; default?: string } = {}) {
		const before = [snapshot(s.root), snapshot(s.outside)]
		const plan = migrate(s, args)
		const rows = plan.rows.filter((row) => row.path === path)
		expect(rows.length).toBeGreaterThan(0)
		for (const row of rows) {
			expect(row.manual).toMatch(/link/)
			expect(row.to).toBeUndefined()
		}
		const applied = migrate(s, { ...args, write: true })
		expect(applied.rows).toEqual(plan.rows)
		expect([snapshot(s.root), snapshot(s.outside)]).toEqual(before)
		return applied
	}

	it.each(escapes.filter(([label]) => !/looping|nothing/.test(label)))('leaves %s to a person', (label, arrange) => {
		const s = setup()
		if (label.includes('folder')) write(s.outside, label.includes('.agents') ? 'references/name.md' : 'name.md', legacy)
		arrange(s, '.agents/references/name.md')
		const path = join(s.root, '.agents/references/name.md')
		if (!label.includes('folder')) writeFileSync(path, legacy)
		expect(expectManual(s, path).written).toBe(false)
	})

	it.each(['outside', 'inside'])('never creates what a link to nothing %s names', (where) => {
		const s = setup()
		const path = link(join(where === 'inside' ? s.root : s.outside, 'new.md'), s.root, '.agents/references/name.md')
		expectManual(s, path)
	})

	it('still changes the other files of the plan', () => {
		const s = setup()
		const away = write(s.outside, 'name.md', legacy)
		link(away, s.root, '.agents/references/name.md')
		const own = write(s.root, '.agents/references/own.md', legacy)

		expect(migrate(s, { write: true }).written).toBe(true)
		expect(readFileSync(own, 'utf8')).toContain('merge: replace')
		expect(readFileSync(away, 'utf8')).toBe(legacy)
	})

	it('moves neither a data file nor its metadata file when one is linked outside', () => {
		const s = setup()
		write(s.home, 'acme/references/_renames.yaml', 'old: new\n')
		const data = write(s.root, '.agents/references/old.json', '{}\n')
		link(write(s.outside, 'old.meta.md', 'x\n'), s.root, '.agents/references/old.meta.md')
		expectManual(s, data)
	})

	it('moves a file to a name that a file linked outside does not take', () => {
		const s = setup()
		write(s.home, 'acme/references/_renames.yaml', 'old1: new\nold2: new\n')
		link(write(s.outside, 'old1.md', legacy), s.root, '.agents/references/old1.md')
		const own = write(s.root, '.agents/references/old2.md', legacy)

		const rows = migrate(s, { write: true }).rows.filter((row) => row.path === own)
		expect(rows.filter((row) => row.manual !== undefined)).toEqual([])
		expect(readFileSync(join(s.root, '.agents/references/new.md'), 'utf8')).toContain('merge: replace')
	})

	it('reads once a folder that two places lead to', () => {
		const s = setup()
		write(s.home, 'acme/references/_renames.yaml', 'old: new\n')
		write(s.root, '.agents/references/old.md', legacy)
		link(join(s.root, '.agents/references'), s.root, 'pkg/.agents/references')
		write(s.root, 'pkg/package.json', '{}')

		const plan = migrate(s, { write: true })
		expect(plan.rows.filter((row) => row.form === 'renamed')).toHaveLength(1)
		expect(existsSync(join(s.root, '.agents/references/new.md'))).toBe(true)
	})

	it('reads as the user’s own a folder the repository only links to', () => {
		const s = setup()
		const own = write(s.home, '.agents/references/name.md', legacy)
		link(dirname(own), s.root, '.agents/references')

		const plan = migrate(s, { write: true })
		expect(plan.rows.filter((row) => row.manual !== undefined)).toEqual([])
		expect(readFileSync(own, 'utf8')).toContain('merge: replace')
	})

	it.each([
		['a file', 'old.md', 'old.md'],
		['a link', 'old.md', 'shared.md'],
	])('leaves to a person a link that leads by %s the plan moves', (_, first, last) => {
		const s = setup()
		write(s.home, 'acme/references/_renames.yaml', 'old: new\n')
		const file = write(s.root, `.agents/references/${last}`, legacy)
		if (first !== last) link(file, s.root, `.agents/references/${first}`)
		const via = link(join(s.root, '.agents/references', first), s.root, '.agents/references/z.md')

		const rows = migrate(s, { write: true }).rows.filter((row) => row.path === via)
		expect(rows.length).toBeGreaterThan(0)
		expect(rows.every((row) => row.manual !== undefined)).toBe(true)
		expect(existsSync(join(s.root, '.agents/references/old.md'))).toBe(false)
		expect(existsSync(join(s.root, '.agents/references/new.md'))).toBe(true)
	})

	/**
	 * What links, a taken name, and a second file do to the renaming of `old` to `new` (R227). `old` is a
	 * data file and its metadata file, which holds the content change; `old2` is another such pair that
	 * `new` is renamed from too. `k`, renamed to `k2`, is what a link to a moved file leads to.
	 */
	const plans = [
		// block, new name taken, second pair, `old` moves, `old2` moves, `old`'s content is written
		['nothing', false, false, true, false, true],
		['nothing', false, true, true, false, true],
		['nothing', true, false, false, false, true],
		['nothing', true, true, false, false, true],
		['its own file linked out', false, false, false, false, false],
		['its own file linked out', false, true, false, true, false],
		['its own file linked out', true, false, false, false, false],
		['its own file linked out', true, true, false, false, false],
		['its sibling linked out', false, false, false, false, true],
		['its sibling linked out', false, true, false, true, true],
		['its sibling linked out', true, false, false, false, true],
		['its sibling linked out', true, true, false, false, true],
		['a link to a moved file', false, false, false, false, false],
		['a link to a moved file', false, true, false, true, false],
		['a link to a moved file', true, false, false, false, false],
		['a link to a moved file', true, true, false, false, false],
	] as const

	describe.each([true, false])('with a content change: %s', (change) => {
		it.each(plans)('%s, name taken %s, second pair %s', (block, taken, second, moves, secondMoves, written) => {
			const s = setup()
			const dir = join(s.root, '.agents/references')
			const current = (name: string) => editFrontmatter('', { notice: referenceNotice(name) })
			const meta = change ? '---\ndescription: held\n---\n' : current('old')
			write(s.home, 'acme/references/_renames.yaml', 'old: new\nold2: new\nk: k2\n')
			const put = (file: string, text: string, linked: boolean) =>
				linked ? link(write(s.outside, file, text), dir, file) : write(dir, file, text)
			put('old.json', '1\n', block === 'its sibling linked out')
			if (block === 'a link to a moved file') link(write(dir, 'k.md', meta), dir, 'old.meta.md')
			else put('old.meta.md', meta, block === 'its own file linked out')
			if (taken) write(dir, 'new.json', '0\n')
			if (second) {
				write(dir, 'old2.json', '2\n')
				write(dir, 'old2.meta.md', current('old2'))
			}
			const outside = snapshot(s.outside)

			const plan = migrate(s)
			const applied = migrate(s, { write: true })

			expect(applied.rows).toEqual(plan.rows)
			expect(snapshot(s.outside)).toEqual(outside)
			const at = (file: string) => holds(join(dir, file))
			expect([at('old.json'), at('old.meta.md')]).toEqual([!moves, !moves])
			expect([at('old2.json'), at('old2.meta.md')]).toEqual([second && !secondMoves, second && !secondMoves])
			const data = moves ? '1\n' : secondMoves ? '2\n' : taken ? '0\n' : undefined
			expect(at('new.json') ? readFileSync(join(dir, 'new.json'), 'utf8') : undefined).toBe(data)
			// The link stays as it was for a person to fix, and there may be nothing left to read through it.
			if (block === 'a link to a moved file') expect(readlinkSync(join(dir, 'old.meta.md'))).toBe(join(dir, 'k.md'))
			else {
				const held = readFileSync(join(dir, moves ? 'new.meta.md' : 'old.meta.md'), 'utf8')
				expect(held.includes('notice:')).toBe(!change || written)
			}
			const renames = plan.rows.filter((row) => row.form === 'renamed' && /^old\./.test(row.from))
			expect(renames.map((row) => row.manual === undefined)).toEqual([moves, moves])
		})
	})

	it('gives the new name to another file when the one a link to a moved file holds stays', () => {
		const s = setup()
		const dir = join(s.root, '.agents/references')
		write(s.home, 'acme/references/_renames.yaml', 'old: new\nold2: new\nk: k2\n')
		link(write(dir, 'k.md', legacy), dir, 'old.md')
		write(dir, 'old2.md', legacy)

		const rows = migrate(s, { write: true }).rows
		expect(rows.filter((row) => row.manual?.includes('already has'))).toEqual([])
		expect(['old.md', 'old2.md', 'new.md', 'k2.md'].map((file) => holds(join(dir, file)))).toEqual([
			true,
			false,
			true,
			true,
		])
	})

	it('keeps a file’s own change when a sibling linked out keeps its name from moving', () => {
		const s = setup()
		const dir = join(s.root, '.agents/references')
		write(s.home, 'acme/references/_renames.yaml', 'old: new\n')
		const own = write(dir, 'old.md', legacy)
		link(write(s.outside, 'old.json', '{}\n'), dir, 'old.json')
		write(dir, 'new.md', legacy)

		migrate(s, { write: true })
		expect(readFileSync(own, 'utf8')).toContain('merge: replace')
	})

	it('does not move a file onto a link to nothing', () => {
		const s = setup()
		write(s.home, 'acme/references/_renames.yaml', 'old: new\n')
		const path = write(s.root, '.agents/references/old.md', legacy)
		const away = link(join(s.outside, 'new.md'), s.root, '.agents/references/new.md')

		const rows = migrate(s, { write: true }).rows
		expect(rows.find((row) => row.form === 'renamed')?.manual).toMatch(/link/)
		expect(readFileSync(path, 'utf8')).toContain('merge: replace')
		expect(lstatSync(away).isSymbolicLink()).toBe(true)
		expect(snapshot(s.outside)).toEqual([])
	})

	it('does not move a qualified override out of a folder linked outside', () => {
		const s = setup()
		write(s.outside, 'acme/name.md', '## Overview\n')
		link(s.outside, s.root, '.agents/references')
		expectManual(s, join(s.root, '.agents/references/acme/name.md'))
	})

	it('writes a folder-form file only where its README leads inside', () => {
		const s = setup()
		const path = link(write(s.outside, 'README.md', legacy), s.root, '.agents/references/name/README.md')
		expectManual(s, path)
	})

	it('leaves a project section linked outside to a person', () => {
		const s = setup()
		const path = link(write(s.outside, 'name.md', legacy), s.root, 'app/.agents/references/name.md')
		expectManual(s, path)
	})

	it.each([
		['plugin', 'name.md'],
		['default', 'name.default.md'],
	] as const)('leaves a --%s folder linked outside to a person', (flag, file) => {
		const s = setup()
		write(s.root, 'src/plugin.json', '{"name":"src"}')
		write(s.root, 'src/SKILL.md', '---\nname: src\ndescription: d\n---\n')
		write(s.outside, file, legacy)
		link(s.outside, s.root, 'src/references')
		expectManual(s, join(s.root, 'src/references', file), { [flag]: join(s.root, 'src') })
	})

	it('follows the person’s own links in the user tier, and leaves one to nothing to them', () => {
		const s = setup()
		const target = write(s.outside, 'name.md', legacy)
		link(target, s.home, '.agents/references/name.md')
		const gone = link(join(s.outside, 'gone.md'), s.home, '.agents/references/gone.md')

		const plan = migrate(s, { write: true })
		expect(readFileSync(target, 'utf8')).toContain('merge: replace')
		expect(existsSync(join(s.outside, 'gone.md'))).toBe(false)
		expect(plan.rows.filter((row) => row.path === gone).every((row) => row.manual !== undefined)).toBe(true)
	})

	it('follows them when the home folder is the project folder', () => {
		const s = setup()
		const target = write(s.outside, 'name.md', legacy)
		link(target, s.home, '.agents/references/name.md')

		migrate(s, { root: s.home, write: true })
		expect(readFileSync(target, 'utf8')).toContain('merge: replace')
	})

	it('writes through a link that stays inside the repository', () => {
		const s = setup()
		const shared = write(s.root, 'docs/name.md', legacy)
		link(shared, s.root, '.agents/references/name.md')

		migrate(s, { write: true })
		expect(readFileSync(shared, 'utf8')).toContain('merge: replace')
	})
})

describe('defaults and links', () => {
	/** A plugin with two references and a skill in it that loads both. */
	function arranged() {
		const s = setup()
		const pluginRoot = join(s.root, 'plug')
		const folder = join(pluginRoot, 'skills/use')
		write(pluginRoot, 'plugin.json', '{"name":"plug"}')
		write(pluginRoot, 'references/a.md', '## A\n')
		write(pluginRoot, 'references/b.md', '## B\n')
		write(folder, 'SKILL.md', '---\nname: use\nmetadata:\n  references: "a b"\n---\n')
		return { ...s, pluginRoot, folder }
	}

	function expectNothingWritten(s: ReturnType<typeof arranged>) {
		const before = [snapshot(s.root), snapshot(s.outside)]
		expect(() => bundleDefaults({ folder: s.folder, pluginRoot: s.pluginRoot, write: true })).toThrow(
			expect.objectContaining({ code: 'link-refused' }),
		)
		expect([snapshot(s.root), snapshot(s.outside)]).toEqual(before)
	}

	it.each([
		['a stale copy linked outside', (s: Setup) => write(s.outside, 'b.md', 'old\n')],
		['a copy linked to nothing', (s: Setup) => join(s.outside, 'new.md')],
	])('writes no copy at all when one is %s', (_, target) => {
		const s = arranged()
		link(target(s), s.folder, 'references/b.default.md')
		expectNothingWritten(s)
	})

	it.each(['references/other.md', 'notes.md'])('refuses with a code when %s is a link to nothing', (at) => {
		const s = arranged()
		link(join(s.root, 'nowhere.md'), s.folder, at)
		expectNothingWritten(s)
	})

	it('refuses with a code when a link in the folder loops', () => {
		const s = arranged()
		link(join(s.folder, 'notes.md'), s.folder, 'notes.md')
		expectNothingWritten(s)
	})

	it('writes nothing into a references folder linked outside', () => {
		const s = arranged()
		link(s.outside, s.folder, 'references')
		expectNothingWritten(s)
	})

	it.each([
		['the folder', 'skills/use'],
		['the plugin', ''],
	])('writes nothing when %s is a link in the repository to a folder outside', (_, at) => {
		const s = arranged()
		const linked = join(s.pluginRoot, at)
		const away = join(s.outside, 'away')
		renameSync(linked, away)
		symlinkSync(away, linked)
		expectNothingWritten(s)
	})

	it('writes nothing when a link in the repository leads the folder into node_modules', () => {
		const s = arranged()
		const away = join(s.pluginRoot, 'node_modules/use')
		mkdirSync(dirname(away), { recursive: true })
		renameSync(s.folder, away)
		symlinkSync(away, s.folder)
		expectNothingWritten(s)
	})

	it('writes through a bridge to the skill folder inside the repository', () => {
		const s = arranged()
		const folder = link(s.folder, s.root, '.claude/skills/use')

		expect(bundleDefaults({ folder, pluginRoot: s.pluginRoot, write: true }).ok).toBe(true)
		expect(existsSync(join(s.folder, 'references/a.default.md'))).toBe(true)
	})

	it('follows a person’s own link to the folder, which sits outside any repository', () => {
		const s = arranged()
		const folder = link(s.folder, tempDir(), 'skills/use')

		expect(bundleDefaults({ folder, pluginRoot: s.pluginRoot, write: true }).ok).toBe(true)
		expect(existsSync(join(s.folder, 'references/a.default.md'))).toBe(true)
	})

	it('follows a link that sits in the home folder’s own repository', () => {
		const s = arranged()
		mkdirSync(join(s.home, '.git'))
		const folder = link(s.folder, s.home, '.claude/skills/use')

		expect(bundleDefaults({ folder, pluginRoot: s.pluginRoot, write: true, home: s.home }).ok).toBe(true)
		expect(existsSync(join(s.folder, 'references/a.default.md'))).toBe(true)
	})

	it('refuses a link out of a clone below a home folder that is a repository', () => {
		const s = arranged()
		mkdirSync(join(s.home, '.git'))
		const clone = join(s.home, 'code/clone')
		mkdirSync(join(clone, '.git'), { recursive: true })
		const folder = link(s.folder, clone, 'skills/use')
		const before = snapshot(s.root)

		expect(() => bundleDefaults({ folder, pluginRoot: s.pluginRoot, write: true, home: s.home })).toThrow(
			expect.objectContaining({ code: 'link-refused' }),
		)
		expect(snapshot(s.root)).toEqual(before)
	})

	it('with no .git, keeps the plugin root as the boundary of a folder below it', () => {
		const s = arranged()
		rmSync(join(s.root, '.git'), { recursive: true })
		mkdirSync(join(s.pluginRoot, 'shared'))
		link('../../shared', s.folder, 'references')

		expect(bundleDefaults({ folder: s.folder, pluginRoot: s.pluginRoot, write: true }).ok).toBe(true)
		expect(existsSync(join(s.pluginRoot, 'shared/a.default.md'))).toBe(true)

		rmSync(join(s.folder, 'references'))
		symlinkSync(s.outside, join(s.folder, 'references'))
		expectNothingWritten(s)
	})

	it('writes through a link that stays inside the repository', () => {
		const s = arranged()
		const shared = write(s.root, 'docs/b.md', 'old\n')
		link(shared, s.folder, 'references/b.default.md')

		expect(bundleDefaults({ folder: s.folder, pluginRoot: s.pluginRoot, write: true }).ok).toBe(true)
		expect(readFileSync(shared, 'utf8')).toContain('## B')
	})
})
