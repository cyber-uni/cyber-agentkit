import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceLayer } from './reference-layers.js'
import { whereReference } from './reference-where.js'
import { resolveReference } from './resolve-reference.js'

function tempDir(): string {
	return mkdtempSync(join(tmpdir(), 'reference-where-'))
}

function write(dir: string, file: string, content: string): void {
	mkdirSync(dir, { recursive: true })
	writeFileSync(join(dir, file), content)
}

function setup() {
	const root = tempDir()
	const home = tempDir()
	const plugin = tempDir()
	const layers: ReferenceLayer[] = [
		{ tier: 'repo', dir: join(root, '.agents', 'references') },
		{ tier: 'user', dir: join(home, '.agents', 'references') },
		{ tier: 'plugin', dir: plugin, plugin: 'a' },
	]
	return { root, home, plugin, layers }
}

describe('whereReference', () => {
	it('R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used', () => {
		const { root, home, plugin, layers } = setup()
		write(plugin, 'guide.md', '## Setup\n\n### Steps\n\n## Usage\n')
		write(join(home, '.agents', 'references'), 'guide.md', '## Extra\n')

		const report = whereReference('guide', layers, { root })

		expect(report.status).toBe('found')
		expect(report.files).toEqual([
			{
				scope: 'repo',
				path: join('.agents', 'references', 'guide.md'),
				reaches: 'everyone working in this repository',
			},
			{
				scope: 'user',
				path: join(home, '.agents', 'references', 'guide.md'),
				reaches: 'only you, in every repository',
			},
		])
		expect(report.headings).toEqual(['Setup', 'Setup > Steps', 'Usage', 'Extra'])
		expect(report.used).toEqual(['a'])
		expect(report.layers.map(({ tier }) => tier)).toEqual(['repo', 'user', 'plugin'])
	})

	it('R209: tells two files of one plugin in the stack apart, bottom first', () => {
		const { root, plugin, layers } = setup()
		write(plugin, 'guide.md', '## Setup\n')
		write(plugin, 'strict.md', '## Strict\n')
		write(join(root, '.agents', 'references'), 'guide.md', '<!-- ail 0.1; extends: ref:a/strict, ref:a/guide -->\n')

		const report = whereReference('guide', layers, { root })

		expect(report.used).toEqual(['a/strict', 'a'])
		expect(report.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
	})

	it('R209: gives the default the stack uses in its place among the plugins', () => {
		const { root, plugin, layers } = setup()
		const own = tempDir()
		write(plugin, 'guide.md', '## Setup\n')
		write(own, 'guide.default.md', '## Own\n')
		const all: ReferenceLayer[] = [...layers, { tier: 'default', dir: own, skill: 'ship' }]
		for (const [steps, used] of [
			['default, a', ['default', 'a']],
			['a, default', ['a', 'default']],
		] as const) {
			write(join(root, '.agents', 'references'), 'guide.md', `---\nextends: [${steps}]\n---\n`)
			expect(whereReference('guide', all, { root }).used).toEqual(used)
		}
	})

	it('R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins', () => {
		const { root, layers } = setup()
		const other = tempDir()
		write(layers[2]?.dir as string, 'guide.md', '## A\n')
		write(other, 'guide.md', '## B\n')

		const report = whereReference('guide', [...layers, { tier: 'plugin', dir: other, plugin: 'b' }], { root })

		expect(report.status).toBe('ambiguous')
		expect(report.options).toEqual(['a/guide', 'b/guide'])
		expect(report.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
		expect(report.headings).toEqual([])
	})

	it('R212: marks a file hidden by a replace above it, file there or not, naming the contribution', () => {
		const { root, layers } = setup()
		write(join(root, '.agents', 'references'), 'guide.md', '---\nmerge: replace\n---\n\n## Repo\n')

		const report = whereReference('guide', layers, { root })

		expect(report.files[0]?.hiddenBy).toBeUndefined()
		expect(report.files[1]).toMatchObject({
			scope: 'user',
			hiddenBy: `repo ${join(root, '.agents', 'references', 'guide.md')} (replace)`,
		})
	})

	it('R203: gives the path of the file that answers in another form', () => {
		const { root, layers } = setup()
		write(join(root, '.agents', 'references', 'guide'), 'README.md', '## Folder\n')

		expect(whereReference('guide', layers, { root }).files[0]?.path).toBe(
			join('.agents', 'references', 'guide', 'README.md'),
		)
	})

	it('R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root', () => {
		const { root, layers } = setup()

		const report = whereReference('guide', layers, { root, in: join(root, 'packages', 'app') })
		expect(report.files[2]).toEqual({
			scope: 'packages/app',
			path: join('packages', 'app', '.agents', 'references', 'guide.md'),
			reaches: 'everyone working in packages/app',
		})
		expect(() => whereReference('guide', layers, { root, in: root })).toThrow(
			expect.objectContaining({ code: 'in-not-below-root' }),
		)
	})

	it('R211: gives no files for an invalid name', () => {
		const { root, layers } = setup()

		expect(whereReference('a/b/c', layers, { root })).toMatchObject({ status: 'invalid', files: [] })
	})

	it('R203, R207: gives the files a write creates, and no heading paths, for a missing name', () => {
		const { root, layers } = setup()

		const report = whereReference('guide', layers, { root })

		expect(report.status).toBe('missing')
		expect(report.files[0]?.path).toBe(join('.agents', 'references', 'guide.md'))
		expect(report.headings).toEqual([])
	})

	it('R207: gives no heading paths for a name whose main document is not Markdown', () => {
		const { root, layers } = setup()
		write(join(root, '.agents', 'references'), 'guide.json', '{"a": 1}')

		const report = whereReference('guide', layers, { root })

		expect(report).toMatchObject({ status: 'found', headings: [] })
	})

	it('R212: does not mark a file hidden by a replace with no body', () => {
		const { root, plugin, layers } = setup()
		write(plugin, 'guide.md', '## Setup\n')
		write(join(root, '.agents', 'references'), 'guide.md', '---\nmerge: replace\n---\n')

		expect(whereReference('guide', layers, { root }).files[1]?.hiddenBy).toBeUndefined()
	})

	it('R213: does not mark a project section file hidden by a repo replace, only a managed one', () => {
		const { root, layers } = setup()
		write(join(root, '.agents', 'references'), 'guide.md', '---\nmerge: replace\n---\n\n## Repo\n')

		const report = whereReference('guide', layers, { root, in: join(root, 'packages', 'app') })

		expect(report.files[2]?.hiddenBy).toBeUndefined()
	})

	describe('a reference that is not Markdown (R203, R204, R220)', () => {
		const documents = [
			['guide.json', '{"a": 1}', '{"b": 2}'],
			['guide.yaml', 'a: 1\n', 'b: 2\n'],
			['guide.yml', 'a: 1\n', 'b: 2\n'],
			['guide.toml', 'a = 1\n', 'b = 2\n'],
			['guide.txt', 'one\n', 'two\n'],
		] as const

		it.each(documents)(
			'R203: suggests a file like %s, and loading reads each one once written',
			(file, held, written) => {
				const { root, plugin, layers } = setup()
				write(plugin, file, held)

				const { files } = whereReference('guide', layers, { root })

				expect(files.map(({ path }) => basename(path))).toEqual([file, file])
				for (const { path } of files) {
					const absolute = resolve(root, path)
					write(dirname(absolute), basename(absolute), written)
					expect(resolveReference('guide', layers).content).toBe(written)
					rmSync(absolute)
				}
			},
		)

		it('R203: suggests a file like the one that answers now, not like the one below it', () => {
			const { root, plugin, home, layers } = setup()
			write(plugin, 'guide.md', '## A\n')
			write(join(home, '.agents', 'references'), 'guide.toml', 'a = 1\n')

			expect(whereReference('guide', layers, { root }).files.map(({ path }) => basename(path))).toEqual([
				'guide.toml',
				'guide.toml',
			])
		})

		it('R220: leaves out a place where a Markdown file answers first, with why', () => {
			const { root, plugin, layers } = setup()
			write(plugin, 'guide.json', '{"a": 1}')
			write(join(root, '.agents', 'references'), 'guide.md', '## Mine\n')

			const report = whereReference('guide', layers, { root })

			expect(report.files.map(({ scope }) => scope)).toEqual(['user'])
			expect(report.omitted).toEqual([
				{ scope: 'repo', reason: expect.stringContaining(join('.agents', 'references', 'guide.md')) },
			])
			// A data file beside it is not read either.
			write(join(root, '.agents', 'references'), 'guide.json', '{"b": 2}')
			expect(resolveReference('guide', layers).content).toBe('{"a": 1}')
		})

		it('R204, R220: leaves out the --in folder, which has no project section', () => {
			const { root, plugin, layers } = setup()
			write(plugin, 'guide.json', '{"a": 1}')

			const report = whereReference('guide', layers, { root, in: join(root, 'app') })

			expect(report.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
			expect(report.omitted).toEqual([
				{ scope: 'app', reason: 'the main document is json, which has no project sections' },
			])
		})
	})

	it('R203: suggests a Markdown selection for an ambiguous name, and loading reads it', () => {
		const { root, plugin, layers } = setup()
		const other = tempDir()
		write(plugin, 'guide.json', '{"a": 1}')
		write(other, 'guide.json', '{"b": 2}')
		const all: ReferenceLayer[] = [...layers, { tier: 'plugin', dir: other, plugin: 'b' }]

		const [file] = whereReference('guide', all, { root }).files

		expect(file?.path).toBe(join('.agents', 'references', 'guide.md'))
		write(join(root, '.agents', 'references'), 'guide.md', '---\nextends: [b]\n---\n')
		expect(resolveReference('guide', all).content).toBe('{"b": 2}')
	})

	it('R204: gives the Markdown file of a project folder that holds only a data file, which is never read', () => {
		const { root, plugin, layers } = setup()
		write(plugin, 'guide.md', '## A\n')
		write(join(root, 'app', '.agents', 'references'), 'guide.json', '{"a": 1}')

		expect(whereReference('guide', layers, { root, in: join(root, 'app') }).files[2]?.path).toBe(
			join('app', '.agents', 'references', 'guide.md'),
		)
	})

	it('R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not', () => {
		const { root, plugin, layers } = setup()
		const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'ignore' })
		git('init', '-q')
		write(root, '.gitignore', 'build/\nvendor/\n')
		write(plugin, 'guide.md', '## A\n')
		write(join(root, 'vendor', '.agents', 'references'), 'guide.md', '## V\n')
		git('add', '-f', 'vendor/.agents/references/guide.md')

		for (const folder of ['build', 'vendor']) {
			const report = whereReference('guide', layers, { root, in: join(root, folder) })
			expect(report.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
			expect(report.omitted).toEqual([{ scope: folder, reason: expect.stringContaining('git ignores') }])
		}
		expect(whereReference('guide', layers, { root, in: join(root, 'app') }).omitted).toBeUndefined()
	})

	const repoDir = (root: string) => join(root, '.agents', 'references')
	const paths = (report: { files: { path: string }[] }) => report.files.map(({ path }) => path)

	it('R203: keeps giving a Markdown selection that loading reads, after it settles an ambiguous data name', () => {
		const { root, plugin, layers } = setup()
		const other = tempDir()
		write(plugin, 'guide.json', '{"a": 1}')
		write(other, 'guide.json', '{"b": 2}')
		write(repoDir(root), 'guide.md', '---\nextends: [b]\ndeclined: [a]\n---\n')

		const report = whereReference('guide', [...layers, { tier: 'plugin', dir: other, plugin: 'b' }], { root })

		expect(report.status).toBe('found')
		expect(report.files[0]?.path).toBe(join('.agents', 'references', 'guide.md'))
		expect(report.omitted).toBeUndefined()
	})

	it('R212: marks a Markdown file a data file above it hides, and does not leave it out', () => {
		const { root, home, plugin, layers } = setup()
		write(plugin, 'guide.md', '## A\n')
		write(join(home, '.agents', 'references'), 'guide.md', '## Mine\n')
		write(repoDir(root), 'guide.json', '{"a": 1}')

		const report = whereReference('guide', layers, { root })

		expect(report.omitted).toBeUndefined()
		expect(report.files[1]).toMatchObject({
			scope: 'user',
			path: join(home, '.agents', 'references', 'guide.md'),
			hiddenBy: `repo ${join(repoDir(root), 'guide.json')} (replace)`,
		})
	})

	it('R220: leaves out every place above the document of an interface, and any project folder', () => {
		const { root, plugin, home, layers } = setup()
		const at = { root, in: join(root, 'app') }

		// Nothing holds it: each tier file answers, and a folder's never does.
		const free = whereReference('x.interface', layers, at)
		expect(free.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
		expect(free.omitted?.map(({ scope }) => scope)).toEqual(['app'])

		// The lowest answers, so a user file rules out the repo one.
		write(join(home, '.agents', 'references'), 'x.interface.md', '## U\n')
		expect(whereReference('x.interface', layers, at).files.map(({ scope }) => scope)).toEqual(['user'])

		write(plugin, 'x.interface.md', '## P\n')
		const held = whereReference('x.interface', layers, at)
		expect(held.files).toEqual([])
		expect(held.omitted?.map(({ scope }) => scope)).toEqual(['repo', 'user', 'app'])
		write(repoDir(root), 'x.interface.md', '## R\n')
		expect(resolveReference('x.interface', layers).content).toBe('## P\n')
	})

	it('R203: gives the file under the new name when asked for an older name', () => {
		const { root, plugin, layers } = setup()
		write(plugin, 'new.md', '---\naliases: [old]\n---\n\n## A\n')

		expect(paths(whereReference('old', layers, { root, in: join(root, 'app') })).map((path) => basename(path))).toEqual(
			['new.md', 'new.md', 'new.md'],
		)
	})

	it('R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold', () => {
		const { root, plugin, layers } = setup()
		const other = tempDir()
		write(plugin, 'guide.md', '## A\n')
		write(other, 'guide.md', '## B\n')

		const report = whereReference('guide', [...layers, { tier: 'plugin', dir: other, plugin: 'b' }], {
			root,
			in: join(root, 'app'),
		})

		expect(report.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
		expect(report.omitted).toEqual([{ scope: 'app', reason: expect.stringContaining('ambiguous') }])
	})

	it('R204: gives the README.md loading reads when git ignores only the <name>.md beside it', () => {
		const { root, plugin, layers } = setup()
		execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' })
		write(plugin, 'guide.md', '## A\n')
		write(join(root, 'app'), '.gitignore', 'guide.md\n')
		write(repoDir(join(root, 'app')), 'guide.md', '## Ignored\n')
		write(join(repoDir(join(root, 'app')), 'guide'), 'README.md', '## Read\n')

		const report = whereReference('guide', layers, { root, in: join(root, 'app') })

		expect(report.files[2]?.path).toBe(join('app', '.agents', 'references', 'guide', 'README.md'))
	})

	it.each([true, false])('R204, R220: leaves out a folder in another repository (root in git: %s)', (inGit) => {
		const { root, plugin, layers } = setup()
		const nest = join(root, 'nest')
		mkdirSync(join(nest, 'app'), { recursive: true })
		for (const cwd of [...(inGit ? [root] : []), nest]) execFileSync('git', ['init', '-q'], { cwd, stdio: 'ignore' })
		write(plugin, 'guide.md', '## A\n')
		write(repoDir(join(nest, 'app')), 'guide.md', '## N\n')

		for (const folder of [nest, join(nest, 'app')]) {
			const report = whereReference('guide', layers, { root, in: folder })
			expect(report.files.map(({ scope }) => scope)).toEqual(['repo', 'user'])
			expect(report.omitted?.[0]?.reason).toContain('nest is a repository of its own')
		}
		expect(resolveReference('guide', { layers, root, harnesses: [] }).projectSections ?? []).toEqual([])
	})

	it.skipIf(process.platform === 'win32')('R204, R220: judges a linked --in folder by where it leads', () => {
		const { root, plugin, layers } = setup()
		execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' })
		write(root, '.gitignore', 'build/\n')
		write(plugin, 'guide.md', '## A\n')
		for (const folder of ['build', 'app']) mkdirSync(join(root, folder))
		symlinkSync(join(root, 'build'), join(root, 'to-ignored'))
		symlinkSync(join(root, 'app'), join(root, 'to-app'))
		symlinkSync(tempDir(), join(root, 'to-outside'))
		const omitted = (folder: string) => whereReference('guide', layers, { root, in: join(root, folder) }).omitted

		expect(omitted('to-app')).toBeUndefined()
		expect(omitted('to-ignored')?.[0]?.reason).toContain('git ignores')
		expect(omitted('to-outside')?.[0]?.reason).toContain('not below the root')
	})
})
