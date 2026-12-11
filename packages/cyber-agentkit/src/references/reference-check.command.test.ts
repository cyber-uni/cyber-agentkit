import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceCheckReport } from './reference.command.js'
import {
	check,
	errors,
	failure,
	fakeHome,
	json,
	lastError,
	pluginsNoticed as plugins,
	plugins as pluginsBare,
	repo,
	skill,
	stdout,
	writeNoticed as write,
	write as writeBare,
	written,
} from './reference-command.fixtures.js'
import {
	githubCapabilities,
	recipeInterface,
	routingInterface,
	typescriptRecipe,
} from './reference-interface.fixtures.js'

describe('check', () => {
	it('gives only the failures and the count that pass', async () => {
		const root = repo()
		plugins(root, { repobuddy: { 'scaffold.recipe.interface': recipeInterface } })
		write(root, '.agents/references/scaffold.recipe.typescript-lib.md', typescriptRecipe)
		write(root, '.agents/references/scaffold.recipe.bad.md', '---\nimplements: scaffold.recipe@9\n---\n\n## Recipe\n')

		expect(await check(undefined, { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			failed: [{ name: 'scaffold.recipe.bad', failures: [{ check: 'version', message: 'unknown version 9' }] }],
			passed: 2,
		})
	})

	it('exits 0 when every check passes, and adds every entry under --trace', async () => {
		const root = repo()
		plugins(root, {
			repobuddy: {
				'project-tracker.capabilities.interface': (await import('./reference-interface.fixtures.js'))
					.capabilitiesInterface,
				'project-tracker.capabilities.github': githubCapabilities,
			},
		})

		expect(await check(['project-tracker.capabilities.github'], { root, trace: true })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			passed: 1,
			references: [
				{
					name: 'project-tracker.capabilities.github',
					kind: 'implementation',
					status: 'passed',
					unsupported: ['Retype'],
				},
			],
		})
	})

	it('fails a name not found with its status code, exit 0 with no error value (R43, E12)', async () => {
		const root = repo()

		expect(await check(['gone'], { root, format: 'text' })).toBe(0)
		expect(errors()).toBe('')
		expect(written()).not.toMatch(/^error:/m)

		stdout.mockClear()
		expect(await check(['gone'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>().failed).toEqual([
			{ name: 'gone', failures: [{ check: 'reference-missing', message: expect.any(String) }] },
		])
	})

	it('fails the compose check when composing raised a warning', async () => {
		const root = repo()
		plugins(root, { repobuddy: { 'project-tracker.routing.interface': routingInterface } })
		write(root, '.agents/references/project-tracker.routing.interface.md', '---\nmerge: patch\n---\n\nhigher\n')

		expect(await check(['project-tracker.routing.interface'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>().failed?.[0]?.failures.map(({ check }) => check)).toEqual(['compose'])
	})

	it('passes a plain document and fails one whose composing raised a defect (R116)', async () => {
		const root = repo()
		write(root, '.agents/references/notes.md', '## Notes\n')
		write(root, '.agents/references/commit-style.md', '---\nmerge: bogus\n---\n\n## Style\n')

		expect(await check(['notes'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({ passed: 1 })

		stdout.mockClear()
		expect(await check(undefined, { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			failed: [
				{ name: 'commit-style', failures: [{ check: 'compose', message: expect.stringContaining('merge-unknown') }] },
			],
			passed: 1,
		})
	})

	it('lists a name a remove turned off as passing, with its warnings under warned (R117)', async () => {
		const root = repo()
		write(root, '.agents/references/notes.md', '---\nmerge: remove\n---\n')
		write(fakeHome.value, '.agents/references/notes.md', '## User\n')

		expect(await check(undefined, { root, trace: true })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			warned: [{ name: 'notes', warnings: [expect.objectContaining({ code: 'repo-hides-user' })] }],
			passed: 1,
			references: [
				{
					name: 'notes',
					kind: 'none',
					status: 'missing',
					warnings: [expect.objectContaining({ code: 'repo-hides-user' })],
				},
			],
		})
	})

	it('lists a hidden user file under warned with no names, and still passes (J2, R112)', async () => {
		const root = repo()
		write(root, '.agents/references/notes.md', '---\nmerge: replace\n---\n\n## Repo\n')
		write(fakeHome.value, '.agents/references/notes.md', '## User\n')

		expect(await check(undefined, { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			warned: [
				{ name: 'notes', warnings: [{ code: 'repo-hides-user', message: expect.stringContaining('is hidden') }] },
			],
			passed: 1,
		})

		stdout.mockClear()
		expect(await check(undefined, { root, trace: true })).toBe(0)
		expect(json<ReferenceCheckReport>().references).toEqual([
			{
				name: 'notes',
				kind: 'none',
				status: 'passed',
				warnings: [expect.objectContaining({ code: 'repo-hides-user' })],
			},
		])
	})

	it('reports a thrown failure', async () => {
		failure.value = 'nope'
		expect(await check(['x'], { root: repo() })).toBe(1)
		expect(json()).toEqual({ error: 'Reference check failed.', code: 'error' })
	})
})

describe('check --plugin (#455)', () => {
	/** A plugin source folder in the repository, not installed: its manifest and its `references/`. */
	function source(root: string, name: string, documents: Record<string, string>): string {
		const folder = join(root, 'packages', name)
		write(folder, 'plugin.json', JSON.stringify({ name }))
		for (const [ref, content] of Object.entries(documents)) write(folder, `references/${ref}.md`, content)
		return folder
	}

	it('checks every reference a source folder ships, as <plugin>/<name>, though the plugin is not installed', async () => {
		const root = repo()
		const folder = source(root, 'civitas', {
			'civitas.spec-format': '## Format\n\nprose\n',
			'civitas.test-strategy': '## Strategy\n\nprose\n',
		})

		expect(await check(undefined, { root })).toBe(0)
		expect(json<ReferenceCheckReport>().passed).toBe(0)

		stdout.mockClear()
		expect(await check(undefined, { root, plugin: folder, trace: true })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			passed: 2,
			references: [
				{ name: 'civitas/civitas.spec-format', kind: 'none', status: 'passed' },
				{ name: 'civitas/civitas.test-strategy', kind: 'none', status: 'passed' },
			],
		})
	})

	it('checks only the names given, bare or qualified', async () => {
		const root = repo()
		const folder = source(root, 'civitas', { a: '## A\n', b: '## B\n' })

		expect(await check(['b', 'civitas/a'], { root, plugin: folder, trace: true })).toBe(0)
		expect(json<ReferenceCheckReport>().references?.map(({ name }) => name)).toEqual(['civitas/b', 'civitas/a'])
	})

	it("composes through the plugin's own stack: its extends and the interfaces other plugins hold", async () => {
		const root = repo()
		plugins(root, { repobuddy: { 'scaffold.recipe.interface': recipeInterface, base: '## Base\n\nbase\n' } })
		const folder = source(root, 'house', {
			'scaffold.recipe.typescript-lib': typescriptRecipe,
			'scaffold.recipe.bad': '---\nimplements: scaffold.recipe@9\n---\n\n## Recipe\n',
			base: '---\nextends: [repobuddy]\n---\n\n## Mine\n\nmine\n',
		})

		expect(await check(undefined, { root, plugin: folder })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			failed: [{ name: 'house/scaffold.recipe.bad', failures: [{ check: 'version', message: 'unknown version 9' }] }],
			passed: 2,
		})
	})

	it('checks the source in place of an installed copy, and no repo tier patches it', async () => {
		const root = repo()
		const bad = '---\nimplements: scaffold.recipe@9\n---\n\n## Recipe\n'
		plugins(root, { house: { 'scaffold.recipe.interface': recipeInterface, 'scaffold.recipe.x': bad } })
		write(root, '.agents/references/scaffold.recipe.x.md', `---\nmerge: replace\n${bad.slice(4)}`)
		const folder = source(root, 'house', {
			'scaffold.recipe.interface': recipeInterface,
			'scaffold.recipe.x': typescriptRecipe,
		})

		expect(await check(['scaffold.recipe.x'], { root, plugin: folder })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({ passed: 1 })
	})

	it("adds each of the plugin's skills' defaults as its skill loads the name", async () => {
		const root = repo()
		const folder = source(root, 'house', {
			'scaffold.recipe.interface': recipeInterface,
			'scaffold.recipe.lib': typescriptRecipe,
		})
		skill(folder, 'skills/scaffold', { 'scaffold.recipe.lib': '## Files\n\n- `tsconfig.json`\n' }, 'scaffold')

		expect(await check(undefined, { root, plugin: folder })).toBe(0)
		const report = json<ReferenceCheckReport>()
		expect(report.passed).toBe(2)
		expect(report.failed).toEqual([
			{
				name: 'scaffold.recipe.lib',
				loadedBy: 'scaffold',
				failures: [{ check: 'order', message: 'section Recipe comes after Files' }],
				warnings: [expect.objectContaining({ code: 'default-not-selected' })],
			},
		])
	})

	it('applies the aliases the folder declares: an older name checks as the document that took it over', async () => {
		const root = repo()
		const folder = source(root, 'house', { 'new-name': '---\naliases: [old-name]\n---\n\n## A\n\nnew\n' })

		expect(await check(['old-name'], { root, plugin: folder })).toBe(0)
		const report = json<ReferenceCheckReport>()
		expect(report.passed).toBe(1)
		expect(report.warned?.[0]?.warnings).toEqual([expect.objectContaining({ code: 'reference-renamed' })])
	})

	it('refuses a folder with no plugin manifest, or one outside the repository', async () => {
		const root = repo()
		expect(await check(undefined, { root, plugin: join(root, 'plain'), format: 'text' })).toBe(1)
		expect(lastError()).toMatchObject({ code: 'folder-invalid', error: expect.stringMatching(/no plugin manifest/) })
		expect(await check(undefined, { root, plugin: source(repo(), 'out', {}), format: 'text' })).toBe(1)
		expect(lastError()).toMatchObject({
			code: 'folder-invalid',
			error: expect.stringMatching(/outside the repository/),
		})
	})
})

describe('check: the notice (#589)', () => {
	it('warns notice-missing on a file without a notice, naming it, and still passes', async () => {
		const root = repo()
		const path = writeBare(root, '.agents/references/name.md', '---\ndescription: d\n---\n\n## A\n\na\n')

		expect(await check(['name'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({
			warned: [
				{
					name: 'name',
					warnings: [{ code: 'notice-missing', message: expect.stringContaining(path) }],
				},
			],
			passed: 1,
		})
	})

	it('warns on each used file layer lacking it, a plugin file as well as a repo one', async () => {
		const root = repo()
		pluginsBare(root, { a: { name: '## A\n\nplugin\n' } })
		writeBare(root, '.agents/references/name.md', '## A\n\nrepo\n')

		expect(await check(['name'], { root })).toBe(0)
		const [warned] = json<ReferenceCheckReport>().warned ?? []
		expect(warned?.warnings.map(({ code }) => code)).toEqual(['notice-missing', 'notice-missing'])
	})

	it('does not warn on a file that carries it', async () => {
		const root = repo()
		writeBare(root, '.agents/references/name.md', '---\ndescription: d\nnotice: n\n---\n\n## A\n\na\n')

		expect(await check(['name'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({ passed: 1 })
	})

	it('does not warn on a project section, which holds none', async () => {
		const root = repo()
		writeBare(root, '.agents/references/name.md', '---\nnotice: n\n---\n\n## A\n\nroot\n')
		writeBare(root, 'app/.agents/references/name.md', '## A\n\nnear\n')

		expect(await check(['name'], { root })).toBe(0)
		expect(json<ReferenceCheckReport>()).toEqual({ passed: 1 })
	})

	it('counts as a warning of the environment: no failure and no failing exit', async () => {
		const root = repo()
		writeBare(root, '.agents/references/a.md', '## A\n')
		writeBare(root, '.agents/references/b.md', '## B\n')

		expect(await check(undefined, { root })).toBe(0)
		const report = json<ReferenceCheckReport>()
		expect(report.failed).toBeUndefined()
		expect(report.warned?.map(({ name }) => name)).toEqual(['a', 'b'])
	})
})
