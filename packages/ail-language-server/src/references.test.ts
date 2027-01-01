import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkInstructionFile } from 'cyber-agentkit/instruction-language'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DiagnosticSeverity, FileChangeType, type Location, type LocationLink } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'

const cli = join(
	dirname(createRequire(import.meta.url).resolve('cyber-agentkit/package.json')),
	'bin/cyber-agentkit.mjs',
)

let base: string
let root: string
let env: NodeJS.ProcessEnv
let client: Client
let uri: string
const at = (path: string) => join(root, path)
const put = (path: string, text: string) => {
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return path
}
const project = (name: string, text: string) => put(at(`.agents/references/${name}.md`), text)

/** A plugin the project depends on, whose guides are read whatever harness runs. */
function plugin(name: string, guides: Record<string, string>) {
	for (const [guide, text] of Object.entries(guides)) put(at(`node_modules/${name}/references/${guide}.md`), text)
	put(at(`node_modules/${name}/package.json`), JSON.stringify({ name, version: '1.0.0' }))
	put(at(`node_modules/${name}/plugin.json`), JSON.stringify({ name }))
}

beforeEach(async () => {
	base = mkdtempSync(join(realpathSync.native(tmpdir()), 'ail-refs-'))
	root = join(base, 'repo')
	mkdirSync(join(base, 'home'), { recursive: true })
	mkdirSync(join(base, 'bin'))
	// No harness of the machine that runs the tests, and nothing of its user.
	const git = process.platform === 'win32' ? [] : execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
	if (typeof git === 'string') put(join(base, 'bin/git'), `#!/bin/sh\nexec '${git}' "$@"\n`)
	chmodSync(join(base, 'bin/git'), 0o755)
	env = { PATH: join(base, 'bin'), HOME: join(base, 'home'), USERPROFILE: join(base, 'home') }

	put(at('package.json'), JSON.stringify({ name: 'repo', dependencies: { house: '1.0.0', extra: '1.0.0' } }))
	plugin('house', {
		'commit.message':
			'---\ndescription: How a commit message reads.\n---\n\n# Commit message\n\n## Scope\n\nOne.\n\n## Tone\n\nPlain.\n',
		'release.notes': '---\ndescription: What release notes hold.\n---\n\n# Release notes\n\n## Tone\n\nShort.\n',
		'recipe.interface':
			'---\ndescription: What a recipe holds.\ninterface:\n  version: 1\n---\n\n# Recipe\n\n## Steps\n\nList them.\n',
	})
	plugin('extra', { 'only.extra': '# Only extra\n' })
	project('release.notes', '<!-- ail 0.1 -->\n\n## Tone\n\nFriendly.\n')
	project('own.guide', '---\ndescription: The project has this alone.\n---\n\n# Own guide\n\n- **R1** One.\n')
	uri = pathToUri('AGENTS.md')
	client = await startClient(root, undefined, undefined, undefined, env)
})
afterEach(async () => {
	await client.stop()
	rmSync(base, { recursive: true, force: true })
})

const pathToUri = (path: string) => new URL(`file://${at(path)}`).href

type Row = { file?: string; path: string; outcome: string }
/** What `reference load --trace` says of a name, run in the project. */
function traced(name: string, args: string[] = [], harness: NodeJS.ProcessEnv = {}) {
	const output = execFileSync(
		process.execPath,
		[cli, 'reference', 'load', name, '--trace', '--format', 'json', ...args],
		{ cwd: root, env: { ...env, ...harness }, encoding: 'utf8' },
	)
	const [{ trace }] = JSON.parse(output) as [{ trace: { layers: Row[]; projectSections: Row[] } }]
	return [...trace.layers, ...trace.projectSections]
		.filter(({ file, outcome }) => file && !outcome.startsWith('not '))
		.map(({ path }) => path.replace(/^~/, join(base, 'home')))
}

/** The files offered with the cursor in `mark` of the document, each as its path, with the line when it is not the first. */
async function offered(text: string, mark: string, of = uri) {
	await client.open(of, text)
	const before = text.slice(0, text.indexOf(mark) + 1).split('\n')
	const found = ((await client.define(of, before.length - 1, (before.at(-1) as string).length)) ?? []) as Location[]
	return found.map(({ uri, range }) => {
		const path = fileURLToPath(uri)
		return range.start.line === 0 ? path : `${path}:${range.start.line + 1}`
	})
}

const house = (name: string) => at(`node_modules/house/references/${name}.md`)
const own = (name: string) => at(`.agents/references/${name}.md`)

describe('go to definition', () => {
	it("opens a plugin's guide, a project's guide, and both files of an override, the project's first", async () => {
		const text = '<!-- ail 0.1; depends: ref:commit.message, ref:own.guide, ref:release.notes -->\n'
		expect(await offered(text, 'commit.message')).toEqual([house('commit.message')])
		expect(await offered(text, 'own.guide')).toEqual([own('own.guide')])
		expect(await offered(text, 'release.notes')).toEqual([own('release.notes'), house('release.notes')])
	})

	it('offers the files `reference load --trace` reports, in its order', async () => {
		put(join(base, 'home/.agents/references/release.notes.md'), '## Mine\n\nMore.\n')
		put(at('packages/app/.agents/references/release.notes.md'), '## App\n\nMore.\n')
		put(at('packages/app/package.json'), '{}')
		// It takes the place of the plugin's whole text, and the trace still tells of both.
		project('commit.message', '---\nmerge: replace\n---\n\n# Ours\n')
		for (const name of ['release.notes', 'commit.message', 'own.guide', 'house/release.notes', 'nothing']) {
			const files = await offered(`<!-- ail 0.1; depends: ref:${name} -->\n`, name)
			expect(files).toEqual(traced(name))
			expect(files).toHaveLength({ 'own.guide': 1, 'commit.message': 2, nothing: 0 }[name] ?? 4)
		}
	})

	it('follows an id and a guide named beside each other, each to its own place', async () => {
		const rules = put(at('rules.md'), '<!-- ail 0.1 -->\n\n# Rules\n\n- **R1** One.\n')
		const text = '<!-- ail 0.1; depends: rules.md#R1, ref:own.guide -->\n\n# Top\n\nSee [#top].\n'
		await client.open(uri, text)
		const ids = (await client.define(uri, 0, text.indexOf('#R1') + 1)) as LocationLink[]
		expect(ids.map(({ targetUri, targetRange }) => [fileURLToPath(targetUri), targetRange.start.line])).toEqual([
			[rules, 4],
		])
		expect(await offered(text, 'own.guide')).toEqual([own('own.guide')])
		expect(await client.define(uri, 4, 1)).toBeNull()
	})

	it("reads a skill's file with the default the skill ships, as `--default` does", async () => {
		put(at('skills/draft/SKILL.md'), '---\nname: draft\n---\n')
		const shipped = put(at('skills/draft/references/draft.style.default.md'), '# Style\n')
		const text = '<!-- ail 0.1; depends: ref:draft.style -->\n'
		expect(await offered(text, 'draft.style', pathToUri('skills/draft/references/more.md'))).toEqual([shipped])
		expect(traced('draft.style', ['--default', 'skills/draft'])).toEqual([shipped])
		expect(await offered(text, 'draft.style')).toEqual([])
	})

	it.skipIf(process.platform === 'win32')(
		'reads the plugins of a harness on the machine, as that harness does, when the editor runs in none',
		async () => {
			const installed = join(base, 'installed')
			const guide = put(join(installed, 'references/team.rules.md'), '# Team rules\n')
			put(join(installed, '.claude-plugin/plugin.json'), JSON.stringify({ name: 'team', version: '1.0.0' }))
			const claude = join(base, 'home/.claude')
			put(join(claude, 'settings.json'), JSON.stringify({ enabledPlugins: { 'team@shop': true } }))
			put(
				join(claude, 'plugins/installed_plugins.json'),
				JSON.stringify({
					version: 2,
					plugins: { 'team@shop': [{ scope: 'user', installPath: installed, version: '1.0.0' }] },
				}),
			)
			const text = '<!-- ail 0.1; depends: ref:team.rules -->\n'
			expect(await offered(text, 'team.rules')).toEqual([])

			chmodSync(put(join(base, 'bin/claude'), '#!/bin/sh\n'), 0o755)
			await client.stop()
			client = await startClient(root, undefined, undefined, undefined, env)
			expect(await offered(text, 'team.rules')).toEqual([guide])
			expect(traced('team.rules', [], { CLAUDECODE: '1', CLAUDE_CODE_CHILD_SESSION: '1' })).toEqual([guide])
		},
	)

	it('lands on the section an address names, in each file that holds it', async () => {
		const text = [
			'<!-- ail 0.1; imports.notes: ref:release.notes; depends: ref:commit.message#tone, ref:commit.message#gone -->',
			'',
			'See [ref:release.notes#scope], [notes#tone], and [ref:own.guide#{R1, own-guide}].',
			'',
		].join('\n')
		expect(await offered(text, 'message#tone')).toEqual([`${house('commit.message')}:11`])
		expect(await offered(text, 'notes#tone')).toEqual([`${own('release.notes')}:3`, `${house('release.notes')}:7`])
		expect(await offered(text, 'R1, own')).toEqual([`${own('own.guide')}:7`])
		expect(await offered(text, 'own-guide}')).toEqual([`${own('own.guide')}:5`])
		// A section no file holds leaves the files themselves.
		expect(await offered(text, 'message#gone')).toEqual([house('commit.message')])
	})

	it('works for a name in front matter, on a page with Windows line ends and a byte order mark', async () => {
		const text =
			'\uFEFF---\r\nmetadata:\r\n  ail: "0.1"\r\n  ail.extends: "ref:release.notes"\r\n  ail.depends: [ref:own.guide]\r\n  ail.implements.recipe: ref:recipe@1\r\n---\r\n\r\n# T\r\n'
		expect(await offered(text, 'release.notes')).toEqual([own('release.notes'), house('release.notes')])
		expect(await offered(text, 'own.guide')).toEqual([own('own.guide')])
		expect(await offered(text, 'ref:recipe@1')).toEqual([house('recipe.interface')])
	})

	it('follows a guide that is added on disk', async () => {
		const text = '<!-- ail 0.1; depends: ref:later -->\n'
		expect(await offered(text, 'later')).toEqual([])
		const path = project('later', '# Later\n')
		await client.changedOnDisk([{ uri: pathToUri('.agents/references/later.md'), type: FileChangeType.Created }])
		expect(await offered(text, 'later')).toEqual([path])
	})

	it('offers nothing elsewhere, or in a file that does not opt in', async () => {
		expect(await offered('<!-- ail 0.1 -->\n\nSay ref:own.guide.\n', 'own.guide')).toEqual([])
		expect(await offered('<!-- ail depends: ref:own.guide -->\n', 'own.guide')).toEqual([])
	})
})

describe('hints', () => {
	const text =
		'<!-- ail 0.1; imports.gone: ref:no.such; depends: ref:comit.message#tone, ref:own.guide, gone#x -->\n\n[ref:nope#{R1, R2}]\n'

	it('marks a name that resolves to nothing, and a fixed one no more', async () => {
		await client.open(uri, text)
		const hints = await client.diagnosticsAfter(0, uri)
		const line = (at: number) => text.split('\n')[at] as string
		expect(
			hints
				.map(({ range: { start, end }, ...rest }) => ({
					...rest,
					text: line(start.line).slice(start.character, end.character),
				}))
				.sort((a, b) => a.text.localeCompare(b.text)),
		).toEqual(
			['comit.message', 'no.such', 'nope'].map((name) => ({
				text: `ref:${name}`,
				severity: DiagnosticSeverity.Hint,
				code: 'unresolved-reference',
				source: 'ail',
				message: expect.stringContaining(`\`ref:${name}\` stands for no guide here`),
			})),
		)
		const seen = client.published.length
		await client.change(uri, text.replace('ref:comit.message', 'ref:commit.message'))
		const [one, two, ...more] = await client.diagnosticsAfter(seen, uri)
		expect([one?.message, two?.message].join()).not.toContain('commit.message')
		expect(more).toEqual([])
	})

	it('does not keep what the check finds waiting for the names', async () => {
		await client.open(uri, '<!-- ail 0.1; depends: ref:no.such -->\n\n[#R9]\n')
		const codes = (found: { code?: unknown }[]) => found.map(({ code }) => code)
		expect(codes(await client.diagnosticsAfter(0, uri))).toEqual(['unresolved-mention'])
		expect(codes(await client.diagnosticsAfter(1, uri))).toEqual(['unresolved-mention', 'unresolved-reference'])
	})

	it('says why, when a guide is there and cannot be used', async () => {
		project('commit.message', '---\nmerge: remove\n---\n')
		await client.open(uri, '<!-- ail 0.1; depends: ref:commit.message -->\n')
		const [hint] = await client.diagnosticsAfter(0, uri)
		expect(hint?.message).toMatch(/stands for no guide here: "commit\.message" is turned off by repo /)
	})

	it('leaves `instruction check` as it was: no name is looked up', () => {
		expect(checkInstructionFile(text, at('AGENTS.md'), () => undefined)).toEqual({
			optedIn: true,
			failing: [],
			warnings: [],
		})
	})
})

describe('completion', () => {
	const complete = async (text: string) => {
		const [start = '', rest = ''] = text.split('|')
		await client.open(uri, start + rest)
		const before = start.split('\n')
		return client.complete(uri, before.length - 1, (before.at(-1) as string).length)
	}

	it('suggests the guides `reference list` has, each with its description', async () => {
		put(at('packages/app/.agents/references/app.guide.md'), '# App\n')
		const list = (cwd: string) =>
			(
				JSON.parse(
					execFileSync(process.execPath, [cli, 'reference', 'list', '--format', 'json'], {
						cwd,
						env,
						encoding: 'utf8',
					}),
				) as { references: { name: string; description?: string }[] }
			).references
		const bare = join(base, 'bare')
		mkdirSync(join(bare, '.git'), { recursive: true })
		// The command also has the guides of its own plugin, which the editor does not run.
		const shipped = list(bare).map(({ name }) => name)
		const expected = list(root).filter(({ name }) => !shipped.includes(name))

		const items = await complete('<!-- ail 0.1; depends: ref:| -->\n')
		expect(items.map(({ label, detail }) => ({ name: label, description: detail ?? '' }))).toEqual(
			expected.map(({ name, description = '' }) => ({ name, description })),
		)
		expect(items.map(({ label }) => label)).toEqual([
			'app.guide',
			'commit.message',
			'only.extra',
			'own.guide',
			'recipe.interface',
			'release.notes',
		])
		expect(items[1]?.detail).toBe('How a commit message reads.')
	})

	it.each([
		['<!-- ail 0.1; depends: ref:own|', 'own.guide -->'],
		['<!-- ail 0.1 -->\n\n<!-- ail depends: ref:|>\n', 'own.guide -->'],
		['<!-- ail 0.1; depends: ref:own|.old#x -->', 'own.guide'],
		['<!-- ail 0.1 -->\n\nSee [ref:|', 'own.guide'],
		['---\nmetadata:\n  ail: "0.1"\n  ail.extends: ref:|\n---\n', 'own.guide'],
		['---\nmetadata:\n  ail: "0.1"\n  ail.depends: "ref:|\n---\n', 'own.guide"'],
		['---\nmetadata:\n  ail: "0.1"\n  ail.imports.a: ref:|\n---\n', 'own.guide'],
	])('suggests them in %j', async (text, written) => {
		const item = (await complete(text)).find(({ label }) => label === 'own.guide')
		expect(item?.textEdit?.newText).toBe(written)
		// The `>` an editor pairs with `<` is taken out with it.
		if (text.endsWith('|>\n')) expect(item?.textEdit).toMatchObject({ range: { end: { line: 2, character: 23 } } })
	})

	it.each(['<!-- ail 0.1 -->\n\nSay ref:|', '<!-- ail depends: ref:| -->\n', '<!-- ail 0.1; depends: asset:| -->\n'])(
		'suggests none in %j',
		async (text) => {
			expect(await complete(text)).toEqual([])
		},
	)
})
