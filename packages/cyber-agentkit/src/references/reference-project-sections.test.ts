import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceLayer, ReferenceLayers } from './reference-layers.js'
import { projectSectionNames } from './reference-project-sections.js'
import { type ProjectFolderCache, projectFolders } from './reference-projects.js'
import { resolveReference } from './resolve-reference.js'

function tempDir(prefix = 'project-sections-'): string {
	return mkdtempSync(join(tmpdir(), prefix))
}

function write(root: string, relPath: string, content: string): string {
	const path = join(root, relPath)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
	return path
}

function git(root: string, ...args: string[]): void {
	execFileSync('git', args, { cwd: root, stdio: 'ignore' })
}

/** A folder outside git: every project folder below it is read. */
function plainRoot(): string {
	return tempDir()
}

function gitRoot(): string {
	const root = tempDir()
	git(root, 'init', '-q')
	return root
}

function layersAt(
	root: string,
	extra: ReferenceLayer[] = [],
	projects: ProjectFolderCache = new Map(),
): ReferenceLayers {
	return {
		layers: [
			...extra.filter(({ tier }) => tier === 'managed'),
			{ tier: 'repo', dir: join(root, '.agents', 'references') },
			...extra.filter(({ tier }) => tier !== 'managed'),
		],
		root,
		projects,
		harnesses: [],
	}
}

function managedLayer(documents: Record<string, string>): ReferenceLayer {
	const dir = tempDir('project-sections-managed-')
	for (const [file, content] of Object.entries(documents)) write(dir, file, content)
	return { tier: 'managed', dir }
}

function pluginLayer(name: string, documents: Record<string, string>): ReferenceLayer {
	const dir = tempDir('project-sections-plugin-')
	for (const [file, content] of Object.entries(documents)) write(dir, file, content)
	return { tier: 'plugin', dir, plugin: name }
}

const codes = (resolved: ReturnType<typeof resolveReference>) => resolved.warnings.map(({ code }) => code)

describe('project sections (R99)', () => {
	it('delivers each project section after the main document, in path order, a folder before the folders inside it', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '# Main\n\nmain\n')
		for (const folder of ['b', 'a-b', 'a/c', 'a', 'B']) {
			write(root, `${folder}/.agents/references/name.md`, `## In ${folder}\n\n${folder}\n`)
		}

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved.status).toBe('found')
		expect(resolved.content).toBe('# Main\n\nmain\n')
		expect(resolved.projectSections.map(({ folder }) => folder)).toEqual(['B', 'a', 'a/c', 'a-b', 'b'])
		expect(resolved.projectSections[2]).toEqual({
			folder: 'a/c',
			path: join(root, 'a', 'c', '.agents', 'references', 'name.md'),
			content: '## In a/c\n\na/c\n',
			metadata: {},
		})
		expect(resolved.trace.projectSections.map(({ folder, outcome }) => [folder, outcome])).toEqual([
			['B', 'used'],
			['a', 'used'],
			['a/c', 'used'],
			['a-b', 'used'],
			['b', 'used'],
		])
	})

	it('reads <name>/README.md as a project section, and ignores it with a warning beside <name>.md (UC1.6)', () => {
		const root = plainRoot()
		write(root, 'app/.agents/references/name/README.md', '## Readme\n\nreadme\n')
		write(root, 'web/.agents/references/name.md', '## File\n\nfile\n')
		write(root, 'web/.agents/references/name/README.md', '## Readme\n\nreadme\n')

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved.projectSections.map(({ folder, content }) => [folder, content])).toEqual([
			['app', '## Readme\n\nreadme\n'],
			['web', '## File\n\nfile\n'],
		])
		expect(codes(resolved)).toEqual(['file-ignored'])
	})

	it('keeps the section heading levels as written', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Main\n\nmain\n')
		write(root, 'app/.agents/references/name.md', '# Top\n\ntop\n\n### Deep\n\ndeep\n')

		expect(resolveReference('name', layersAt(root)).projectSections[0]?.content).toBe(
			'# Top\n\ntop\n\n### Deep\n\ndeep\n',
		)
	})

	it('is found with only its project sections when no tier holds a main document (UC1.16)', () => {
		const root = plainRoot()
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved).toMatchObject({ status: 'found', content: '', format: 'markdown' })
		expect(resolved.code).toBeUndefined()
		expect(resolved.projectSections.map(({ folder }) => folder)).toEqual(['app'])
	})

	it('is found with its project sections when a repo remove turned the main document off (R49)', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '---\nmerge: remove\n---\n')
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')

		const resolved = resolveReference('name', layersAt(root, [pluginLayer('a', { 'name.md': '## A\n\na\n' })]))

		expect(resolved).toMatchObject({ status: 'found', content: '' })
		expect(resolved.projectSections.map(({ folder }) => folder)).toEqual(['app'])
	})

	it('ignores merge, extends, implements, and aliases in a project section with a warning, still delivering it (UC1.19, R110)', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Main\n\nmain\n')
		write(
			root,
			'app/.agents/references/name.md',
			'---\nmerge: replace\nextends: [a]\nimplements: x.interface@1\naliases: [old]\ndescription: app rules\n---\n\n## App\n\napp\n',
		)

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved.content).toBe('## Main\n\nmain\n')
		expect(resolved.projectSections).toEqual([
			expect.objectContaining({ folder: 'app', content: '## App\n\napp\n', metadata: { description: 'app rules' } }),
		])
		const ignored = resolved.warnings.filter(({ code }) => code === 'project-section-key-ignored')
		expect(ignored.map(({ message }) => message.match(/`(\w+)`/)?.[1])).toEqual([
			'merge',
			'extends',
			'implements',
			'aliases',
		])
		expect(ignored.every(({ message }) => message.includes('for app'))).toBe(true)
		expect(resolved.trace.projectSections[0]?.frontmatter).toMatchObject({ merge: 'replace', extends: ['a'] })
	})

	it('delivers no project section for a name whose main document is not Markdown, warning for each (UC1.17, UC13.8)', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.json', '{"a": 1}\n')
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')
		write(root, 'web/.agents/references/name.json', '{"b": 2}\n')

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved).toMatchObject({ status: 'found', format: 'json', content: '{"a": 1}\n' })
		expect(resolved.projectSections).toEqual([])
		expect(codes(resolved)).toEqual(['project-section-not-markdown', 'project-section-not-markdown'])
		expect(resolved.trace.projectSections.map(({ folder, outcome }) => [folder, outcome])).toEqual([
			['app', 'not used (format differs from json)'],
		])
	})

	it('never delivers a non-Markdown file in a project folder, warning (R99)', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Main\n\nmain\n')
		write(root, 'app/.agents/references/name.yaml', 'a: 1\n')

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved.projectSections).toEqual([])
		expect(codes(resolved)).toEqual(['project-section-not-markdown'])
	})

	it('reads no project section for an interface document, which is never composed', () => {
		const root = plainRoot()
		write(root, '.agents/references/x.interface.md', '# X\n')
		write(root, 'app/.agents/references/x.interface.md', '# App\n')

		expect(resolveReference('x.interface', layersAt(root)).projectSections).toEqual([])
	})

	it('reads no project section from a list of layers with no root', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Main\n\nmain\n')
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')

		expect(resolveReference('name', layersAt(root).layers).projectSections).toEqual([])
	})
})

describe('the managed contribution over each project section (K27, UC10)', () => {
	it('applies over the main document and each project section with its merge operation (UC1)', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Rules\n\nmain rules\n\n## Style\n\nmain style\n')
		write(root, 'app/.agents/references/name.md', '## Rules\n\napp rules\n')
		const managed = managedLayer({ 'name.md': '## Rules\n\nmanaged rules\n' })

		const resolved = resolveReference('name', layersAt(root, [managed]))

		expect(resolved.content).toBe('## Rules\n\nmanaged rules\n\n## Style\n\nmain style\n')
		expect(resolved.projectSections[0]?.content).toBe('## Rules\n\nmanaged rules\n')
		expect(resolved.trace.projectSections[0]?.sections).toEqual([
			{
				path: 'Rules',
				contributions: [{ contribution: `managed ${join(managed.dir, 'name.md')}`, operation: 'patch' }],
			},
		])
	})

	it('combines over a project section when the managed contribution says combine', () => {
		const root = plainRoot()
		write(root, 'app/.agents/references/name.md', '## Rules\n\napp rules\n')
		const managed = managedLayer({ 'name.md': '---\nmerge: combine\n---\n\n## Rules\n\nmanaged rules\n' })

		const resolved = resolveReference('name', layersAt(root, [managed]))

		expect(resolved.projectSections[0]?.content).toContain('app rules\n\nmanaged rules\n')
	})

	const optIns = [
		['front matter', '---\nmetadata:\n  ail: "1.0"\n---\n'],
		['a comment', '<!-- ail 1.0 -->\n\n'],
	]
	const loose = '## Steps\n\n- **R1** item\n\n  <!--ail   id: run-->\n\n## Rules\n\napp rules\n'
	const underManaged = (project: string, managed: string) => {
		const root = plainRoot()
		write(root, 'app/.agents/references/name.md', project)
		return resolveReference('name', layersAt(root, [managedLayer({ 'name.md': managed })])).projectSections[0]?.content
	}

	it.each(optIns)('R221: a managed opt-in alone leaves a project section spaced as written: %s', (_, optIn) => {
		const content = underManaged(loose, `${optIn}## Rules\n\nmanaged rules\n`)

		expect(content).toContain('- **R1** item\n\n  <!--ail   id: run-->\n')
		expect(content).toContain('managed rules')
	})

	it.each(optIns)(
		'R221: a project section that opts in itself is canonical once managed changes it: %s',
		(_, optIn) => {
			const content = underManaged(`${optIn}${loose}`, '## Rules\n\nmanaged rules\n')

			expect(content).not.toContain('<!--ail   id: run-->')
			expect(content).toContain('managed rules')
		},
	)

	it('adds no managed section that matches none of a project section, leaving it as written (UC10.3, R99)', () => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Rules\n\nmain\n')
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')
		const managed = managedLayer({ 'name.md': '## Security\n\n<!-- merge: replace -->\n\nmanaged\n' })

		const resolved = resolveReference('name', layersAt(root, [managed]))

		expect(resolved.content).toBe('## Rules\n\nmain\n\n## Security\n\nmanaged\n')
		expect(resolved.projectSections[0]?.content).toBe('## App\n\napp\n')
		expect(resolved.trace.projectSections[0]?.sections).toBeUndefined()
		// The main document warns of the unmatched marker; the project section does not.
		expect(codes(resolved)).toEqual(['marker-unmatched'])
	})

	it.each([
		['replace', '---\nmerge: replace\n---\n\n## Managed\n\nonly\n'],
		['remove', '---\nmerge: remove\n---\n'],
	])('drops every project section under a managed %s (UC10.4)', (operation, managedText) => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', '## Rules\n\nmain\n')
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')
		write(root, 'web/.agents/references/name.md', '## Web\n\nweb\n')
		const managed = managedLayer({ 'name.md': managedText })

		const resolved = resolveReference('name', layersAt(root, [managed]))

		expect(resolved.projectSections).toEqual([])
		const by = `shadowed by managed ${join(managed.dir, 'name.md')} (${operation})`
		expect(resolved.trace.projectSections.map(({ outcome }) => outcome)).toEqual([by, by])
		if (operation === 'remove') expect(resolved).toMatchObject({ status: 'missing', code: 'reference-removed' })
		else expect(resolved.content).toBe('## Managed\n\nonly\n')
	})

	it('keeps project sections under a managed replace with no body, which changes nothing (R50)', () => {
		const root = plainRoot()
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')
		write(root, '.agents/references/name.md', '## Rules\n\nmain\n')
		const managed = managedLayer({ 'name.md': '---\nmerge: replace\n---\n' })

		expect(resolveReference('name', layersAt(root, [managed])).projectSections).toHaveLength(1)
	})
})

describe('project sections in a git repository (R12, R9, UC2.9)', () => {
	it('reads no project section in a folder git ignores, and the trace says not read (ignored)', () => {
		const root = gitRoot()
		write(root, '.gitignore', 'build/\nsecret.md\n')
		write(root, '.agents/references/name.md', '## Main\n\nmain\n')
		write(root, 'build/.agents/references/name.md', '## Build\n\nbuild\n')
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')
		write(root, 'app/.agents/references/secret.md', '## Secret\n\nsecret\n')

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved.projectSections.map(({ folder }) => folder)).toEqual(['app'])
		expect(resolved.trace.projectSections).toEqual([
			expect.objectContaining({ folder: 'app', outcome: 'used' }),
			{ folder: 'build', path: join(root, 'build', '.agents', 'references'), outcome: 'not read (ignored)' },
		])
		const secret = resolveReference('secret', layersAt(root))
		expect(secret.status).toBe('missing')
		expect(secret.trace.projectSections).toEqual([
			{ folder: 'app', path: join(root, 'app', '.agents', 'references'), outcome: 'not read (ignored)' },
		])
	})

	it('reads a tracked file an ignore file ignores as ignored too', () => {
		const root = gitRoot()
		write(root, '.gitignore', 'vendor/\n')
		write(root, 'vendor/.agents/references/name.md', '## Vendor\n\nvendor\n')
		git(root, 'add', '-f', 'vendor/.agents/references/name.md')

		const resolved = resolveReference('name', layersAt(root))

		expect(resolved.status).toBe('missing')
		expect(resolved.trace.projectSections.map(({ folder, outcome }) => [folder, outcome])).toEqual([
			['vendor', 'not read (ignored)'],
		])
	})

	it('asks git once per run when the cache is passed', () => {
		const root = gitRoot()
		write(root, 'app/.agents/references/name.md', '## App\n\napp\n')
		const cache: ProjectFolderCache = new Map()
		const layers = layersAt(root, [], cache)

		resolveReference('name', layers)
		write(root, 'later/.agents/references/name.md', '## Later\n\nlater\n')
		const again = resolveReference('name', layers)

		expect(again.projectSections.map(({ folder }) => folder)).toEqual(['app'])
		expect(cache.size).toBe(1)
		expect(projectFolders(root).folders.map(({ folder }) => folder)).toEqual(['app', 'later'])
	})

	it('names every Markdown name a project section answers, leaving out ignored and non-Markdown files', () => {
		const root = gitRoot()
		write(root, '.gitignore', 'secret.md\nbuild/\n')
		write(root, 'app/.agents/references/name.md', 'x\n')
		write(root, 'app/.agents/references/other/README.md', 'x\n')
		write(root, 'app/.agents/references/secret.md', 'x\n')
		write(root, 'app/.agents/references/data.json', '{}\n')
		write(root, 'build/.agents/references/built.md', 'x\n')

		expect(projectSectionNames(root).sort()).toEqual(['name', 'other'])
	})
})

describe('project sections and statement overrides (statement-override R259, R264, R265, R295)', () => {
	const ail = '<!-- ail 1.0 -->\n\n'
	const resolved = (main: string, section: string, managed?: string) => {
		const root = plainRoot()
		write(root, '.agents/references/name.md', main)
		write(root, 'app/.agents/references/name.md', section)
		const plugin = pluginLayer('acme', { 'name.md': `${ail}## Release\n\n- **R1** Test.\n- **R2** Email.\n` })
		const found = resolveReference(
			'name',
			layersAt(root, [plugin, ...(managed ? [managedLayer({ 'name.md': managed })] : [])]),
		)
		return {
			section: found.projectSections[0]?.content,
			codes: found.warnings.map(({ code }) => code),
			messages: found.warnings.map(({ message }) => message).join('\n'),
		}
	}

	it('reference R2: a load pinned to a plugin still has the project section and the managed file over it', () => {
		const root = plainRoot()
		write(root, 'app/.agents/references/name.md', `${ail}## App\n\n- **A1** App.\n`)
		const found = resolveReference(
			'acme/name',
			layersAt(root, [
				pluginLayer('acme', { 'name.md': `${ail}## Release\n\n- **R1** Test.\n- **R2** Email.\n` }),
				pluginLayer('other', { 'name.md': `${ail}## Release\n\n- **R1** Theirs.\n` }),
				managedLayer({ 'name.md': `${ail}## Release\n\n- **R2** Post.\n` }),
			]),
		)
		expect(found.content).toBe(`${ail}## Release\n\n- **R1** Test.\n- **R2** Post.\n`)
		expect(found.projectSections.map(({ content }) => content)).toEqual([`${ail}## App\n\n- **A1** App.\n`])
	})

	it('R259: an extends, a remove, or an over in one changes nothing, and each warns', () => {
		const made = resolved(
			`${ail}## Mine\n\nm\n`,
			'<!-- ail 1.0; extends: ref:acme/name -->\n\n## Release\n\n<!-- ail remove: #R1 -->\n\n- **R2** Ours.\n  <!-- ail over: 00000000 -->\n',
		)
		expect(made.codes).toEqual(Array(3).fill('project-section-key-ignored'))
		expect(made.section).toBe(`${ail}## Release\n\n- **R2** Ours.\n`)
	})

	it('R264: its citation of the main document names it there, and one of its own text stays', () => {
		const made = resolved(
			`${ail}## Mine\n\nm\n`,
			'<!-- ail 1.0; imports.base: ref:acme/name -->\n\n## App\n\n- **R2** Ours, with [base#R1] and [#R2].\n',
		)
		expect(made.section).toContain('Ours, with [#R1] and [#R2].')
		expect(made.codes).toEqual([])
	})

	it('R265: a citation of a removed statement in one warns', () => {
		const made = resolved(
			`${ail}## Release\n\n<!-- ail remove: #R1 -->\n`,
			'<!-- ail 1.0; imports.base: ref:acme/name -->\n\n## App\n\n- **A1** See [base#R1].\n',
		)
		expect(made.codes).toEqual(['citation-removed'])
		expect(made.messages).toContain('app')
		expect(made.section).toContain('[base#R1]')
	})

	it('R295: a managed file merges with one statement by statement, and says nothing of what it does not hold', () => {
		const made = resolved(
			`${ail}## Release\n\n- **R9** x\n`,
			`${ail}## Release\n\n- **A1** App.\n- **R2** Ours.\n`,
			`${ail}## Release\n\n<!-- ail remove: #R1 -->\n\n- **R2** Theirs.\n  <!-- ail over: 00000000 -->\n\n## Other\n\n- **O1** o\n`,
		)
		expect(made.section).toBe(`${ail}## Release\n\n- **A1** App.\n- **R2** Theirs.\n`)
		// The main document says what it changes there; the project section adds no warning of its own.
		expect(made.codes).toEqual(['statement-changed'])
		const removed = resolved(
			`${ail}## Mine\n\nm\n`,
			`${ail}## Release\n\n- **A1** App.\n- **R1** Ours.\n`,
			`${ail}## Release\n\n<!-- ail remove: #R1 -->\n`,
		)
		expect(removed.section).toBe(`${ail}## Release\n\n- **A1** App.\n`)
	})
})
