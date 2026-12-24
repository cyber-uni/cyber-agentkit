import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
	check,
	create,
	customize,
	fakeHome,
	json,
	lastError,
	list,
	load,
	managed,
	migrate,
	plugins,
	remove,
	stdout,
	tempDir,
	where,
	write,
	written,
} from './reference-command.fixtures.js'
import type { ReferenceWhereReport } from './reference-where.js'

function git(cwd: string, ...args: string[]): void {
	execFileSync('git', args, {
		cwd,
		stdio: 'ignore',
		env: {
			...process.env,
			GIT_CONFIG_GLOBAL: '/dev/null',
			GIT_CONFIG_SYSTEM: '/dev/null',
			GIT_AUTHOR_NAME: 'test',
			GIT_AUTHOR_EMAIL: 'test@example.invalid',
			GIT_COMMITTER_NAME: 'test',
			GIT_COMMITTER_EMAIL: 'test@example.invalid',
		},
	})
}

const inGit = '.git/cyber-agentkit/references'

/** A clone, with a function that writes a file of its local tier. */
function clone() {
	const root = join(realpathSync(tempDir()), 'clone')
	mkdirSync(root)
	git(root, 'init', '-q')
	const dir = join(root, inGit)
	return { root, dir, local: (name: string, content: string) => write(root, `${inGit}/${name}`, content) }
}

/** What the last run printed, and nothing of the runs before. */
async function output(run: () => Promise<number>): Promise<{ code: number; text: string }> {
	stdout.mockClear()
	const code = await run()
	return { code, text: written() }
}

const style = (text: string) => `## Style\n\n${text}\n`

describe('the local tier (#805)', () => {
	it('applies over the repo tier, and under the managed one', async () => {
		const { root, local } = clone()
		write(root, '.agents/references/name.md', `${style('repo')}\n## Repo\n\nkept\n`)
		write(fakeHome.value, '.agents/references/name.md', `${style('user')}\n## User\n\nkept\n`)
		local('name.md', `${style('local')}\n## Local\n\nkept\n`)
		const first = await output(() => load(['name'], { root }))
		expect(first.text).toContain('## Style\n\nlocal')
		for (const heading of ['Repo', 'User', 'Local']) expect(first.text).toContain(`## ${heading}\n\nkept`)

		managed({ name: style('managed') })
		expect((await output(() => load(['name'], { root }))).text).toContain('## Style\n\nmanaged')
	})

	it('is shared by the worktrees of a clone, and git never lists its files', async () => {
		const { root, dir } = clone()
		git(root, 'commit', '-q', '--allow-empty', '-m', 'first')
		const linked = join(root, '..', 'linked')
		git(root, 'worktree', 'add', '-q', linked)
		expect(await create('name', { root: linked, scope: 'local' })).toBe(0)
		expect(existsSync(join(dir, 'name.md'))).toBe(true)
		for (const folder of [root, linked]) {
			const status = execFileSync('git', ['status', '--porcelain', '--ignored'], { cwd: folder, encoding: 'utf8' })
			expect(status).toBe('')
			expect((await output(() => load(['name'], { root: folder }))).text).toContain('## Overview')
		}
	})

	it('builds the stack before the repo and the user extends', async () => {
		const { root, local } = clone()
		plugins(root, { a: { name: style('a') }, b: { name: style('b') } })
		write(root, '.agents/references/name.md', '---\nextends: [a]\n---\n')
		local('name.md', '---\nextends: [b]\n---\n')
		const { text } = await output(() => load(['name'], { root, trace: true, format: 'json' }))
		const [entry] = JSON.parse(text) as [
			{ content: string; trace: { stack: string[]; layers: { tier: string }[] }; warnings: object[] },
		]
		expect(entry.content).toBe(style('b'))
		expect(entry.trace.stack).toEqual(['b'])
		expect(entry.trace.layers.map(({ tier }) => tier).slice(0, 4)).toEqual(['managed', 'local', 'repo', 'user'])
		// A customizer has not decided about `a`, and the fix names the tier that picks.
		expect(JSON.stringify(entry.warnings)).toContain('reference customize name --scope local --extends b a')
	})

	it('leaves project sections after the main document', async () => {
		const { root, local } = clone()
		local('name.md', style('local'))
		write(root, 'packages/x/.agents/references/name.md', style('x'))
		const { text } = await output(() => load(['name'], { root }))
		expect(text).toBe(`${style('local')}\n<project folder="packages/x">\n${style('x')}</project>\n`)
	})

	it('is created, picked for, listed, and deleted with --scope local', async () => {
		const { root, dir } = clone()
		plugins(root, { a: { name: style('a') } })
		expect(await customize('name', { root, scope: 'local', extends: ['a'] })).toBe(0)
		expect(readFileSync(join(dir, 'name.md'), 'utf8')).toContain('extends:')
		expect(existsSync(join(root, '.agents'))).toBe(false)
		expect(await create('name', { root, scope: 'local' })).toBe(0)
		await output(() => list({ root, trace: true }))
		expect(written()).toContain('"tier":"local"')
		expect(await remove('name', { root, scope: 'local' })).toBe(0)
		expect(existsSync(join(dir, 'name.md'))).toBe(false)
	})

	it('gives the generator the repo and the user text for a local file, and keeps local text out of shared and user files', async () => {
		const { root, local } = clone()
		write(root, '.agents/references/name.md', '## Repo\n\nrepo text\n')
		write(fakeHome.value, '.agents/references/name.md', '## User\n\nuser text\n')
		local('name.md', '## Local\n\nlocal text\n')
		const base = async (args: object) => (await output(() => customize('name', { root, base: true, ...args }))).text
		const own = await base({ scope: 'local' })
		expect(own).toContain('repo text')
		expect(own).toContain('user text')
		expect(own).not.toContain('local text')
		mkdirSync(join(root, 'x'))
		for (const args of [{}, { scope: 'user' }, { in: join(root, 'x') }])
			expect(await base(args)).not.toContain('local text')
	})

	it('goes stale as a repo document does', async () => {
		const { root, local } = clone()
		plugins(root, { a: { name: style('a') } })
		local(
			'name.md',
			`---\nextends: [a]\nsources:\n  - plugin: a\n    version: 0.9.0\nrequest: say more\n---\n\n${style('more')}`,
		)
		const { text } = await output(() => load(['name'], { root, format: 'json' }))
		expect(text).toContain('reference-stale')
	})

	it('is a file `where` gives, with who it reaches, and marks the files it hides', async () => {
		const { root, local } = clone()
		const report = async () => {
			await output(() => where('name', { root }))
			return json<ReferenceWhereReport>().files
		}
		write(root, '.agents/references/name.md', style('repo'))
		const path = join(root, inGit, 'name.md')
		expect((await report()).find(({ scope }) => scope === 'local')).toEqual({
			scope: 'local',
			path,
			reaches: 'only you, in every worktree of this repository',
		})
		local('name.md', `---\nmerge: replace\n---\n\n${style('local')}`)
		expect((await report()).filter(({ hiddenBy }) => hiddenBy).map(({ scope }) => scope)).toEqual(['repo', 'user'])
		await output(() => check(['name'], { root }))
		expect(written()).toContain('reference-hidden')
	})

	it('is migrated, saying that no git history restores it', async () => {
		const { root, local } = clone()
		const path = local('name.md', `---\nmerge: first-wins\n---\n\n${style('local')}`)
		const plan = await output(() => migrate(undefined, { root }))
		expect(plan.text).toContain('a local file, which no git history restores')
		expect(await migrate(undefined, { root, write: true })).toBe(0)
		expect(readFileSync(path, 'utf8')).toContain('merge: replace')
	})

	it('reads a repository folder that only links to it as the local tier', async () => {
		const { root, dir, local } = clone()
		local('name.md', `---\nmerge: first-wins\n---\n\n${style('local')}`)
		mkdirSync(join(root, '.agents'))
		symlinkSync(dir, join(root, '.agents/references'))
		expect((await output(() => migrate(undefined, { root, format: 'json' }))).text).not.toContain('"repo"')
		expect(written()).toContain('"local"')
	})
})

describe('a local write outside a git repository (#805)', () => {
	it('is refused with a clear message, while loading passes over the tier', async () => {
		const root = tempDir()
		write(root, '.agents/references/name.md', style('repo'))
		expect((await output(() => load(['name'], { root }))).code).toBe(0)
		expect(written()).toBe(style('repo'))
		for (const run of [
			() => create('other', { root, scope: 'local' }),
			() => customize('name', { root, scope: 'local', base: true }),
			() => remove('name', { root, scope: 'local' }),
		]) {
			expect((await output(run)).code).toBe(1)
			expect(lastError().code).toBe('local-outside-repository')
			expect(lastError().error).toContain('is not in a git repository')
		}
		await output(() => where('name', { root }))
		expect(json<ReferenceWhereReport>().files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
	})
})

describe('a local write that links lead elsewhere (#805)', () => {
	const cases: [string, (root: string, outside: string) => void][] = [
		['a file linked into another part of .git', (root) => symlinkSync(join(root, '.git/config'), at(root, 'name.md'))],
		['a file linked into the working tree', (root) => symlinkSync(write(root, 'a.md', 'a\n'), at(root, 'name.md'))],
		['a file linked outside', (root, out) => symlinkSync(write(out, 'a.md', 'a\n'), at(root, 'name.md'))],
		['a link to nothing', (root) => symlinkSync(join(root, inGit, 'none.md'), at(root, 'name.md'))],
		['a loop', (root) => symlinkSync(at(root, 'name.md'), join(root, inGit, 'name.md'))],
	]
	function at(root: string, file: string): string {
		mkdirSync(join(root, inGit), { recursive: true })
		return join(root, inGit, file)
	}

	it.each(cases)('is refused for %s', async (_, arrange) => {
		const { root } = clone()
		const outside = tempDir()
		arrange(root, outside)
		const config = readFileSync(join(root, '.git/config'), 'utf8')
		for (const run of [create, remove]) {
			expect((await output(() => run('name', { root, scope: 'local' }))).code).toBe(1)
			expect(lastError().code).toBe('link-refused')
		}
		expect(readFileSync(join(root, '.git/config'), 'utf8')).toBe(config)
		expect(lstatSync(join(root, inGit, 'name.md')).isSymbolicLink()).toBe(true)
	})

	it.each(['cyber-agentkit', 'cyber-agentkit/references'])('is refused where %s is a link', async (folder) => {
		const { root } = clone()
		const target = join(root, '.git/hooks')
		mkdirSync(target, { recursive: true })
		mkdirSync(join(root, '.git', folder, '..'), { recursive: true })
		symlinkSync(target, join(root, '.git', folder))
		expect(await create('name', { root, scope: 'local' })).toBe(1)
		expect(lastError().code).toBe('link-refused')
	})

	it('still refuses a repo write linked into the local folder', async () => {
		const { root, dir } = clone()
		mkdirSync(dir, { recursive: true })
		mkdirSync(join(root, '.agents'))
		symlinkSync(dir, join(root, '.agents/references'))
		expect(await create('name', { root })).toBe(1)
		expect(lastError().code).toBe('link-refused')
	})

	it('follows a link that stays in the folder', async () => {
		const { root, dir, local } = clone()
		local('real.md', '---\ndescription: held\nextends: [a]\n---\n')
		symlinkSync('real.md', join(dir, 'name.md'))
		expect(await create('name', { root, scope: 'local' })).toBe(0)
		expect(readFileSync(join(dir, 'real.md'), 'utf8')).toContain('## Overview')
	})
})
