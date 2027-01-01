import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, isBuiltin } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { startClient } from 'ail-language-server/src/client.fixture.js'
import grammars from 'ail-textmate'
import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { languages } from './document-selector.js'

const require = createRequire(import.meta.url)
const files = unzipSync(readFileSync(new URL('../dist/vscode-ail.vsix', import.meta.url)))

type Grammar = { scopeName: string; path: string; injectTo: string[] }
type Manifest = {
	main: string
	browser: string
	activationEvents: string[]
	dependencies?: unknown
	contributes: { grammars: Grammar[]; commands: unknown[] }
}
const shipped = (path: string) => {
	const file = files[`extension/${path.replace(/^\.\//, '')}`]
	if (!file) throw new Error(`the .vsix holds no ${path}`)
	return strFromU8(file)
}
const manifest = () => JSON.parse(shipped('package.json')) as Manifest

describe('the built .vsix', () => {
	it('holds the bundles, the grammars, the documents, and the icon, and no source, test, or `node_modules` files', () => {
		expect(Object.keys(files).sort()).toEqual([
			'[Content_Types].xml',
			'extension.vsixmanifest',
			'extension/LICENSE.txt',
			'extension/ThirdPartyNotices.txt',
			'extension/changelog.md',
			'extension/dist/browser.js',
			'extension/dist/extension.js',
			'extension/dist/server.mjs',
			'extension/images/icon.png',
			'extension/package.json',
			'extension/readme.md',
			'extension/syntaxes/ail-frontmatter.tmLanguage.json',
			'extension/syntaxes/ail.tmLanguage.json',
		])
	})

	it('adds each grammar to Markdown, under the scope the grammar declares', () => {
		expect(manifest().contributes.grammars).toEqual(
			grammars.map(({ name, scopeName, injectTo }) => ({
				scopeName,
				path: `./syntaxes/${name}.tmLanguage.json`,
				injectTo,
			})),
		)
	})

	it.each(manifest().contributes.grammars)('holds $path as ail-textmate has it', ({ path }) => {
		expect(shipped(path)).toBe(readFileSync(require.resolve(`ail-textmate/${path.slice(2)}`), 'utf8'))
	})

	it('starts for each language the server is asked about', () => {
		expect(manifest().activationEvents).toEqual(languages.map((language) => `onLanguage:${language}`))
	})

	it('loads nothing but what Node and VS Code bring', () => {
		const loaded = ['dist/extension.js', 'dist/server.mjs'].flatMap((path) =>
			[...shipped(path).matchAll(/(?:\brequire\(|\bfrom ?|\bimport ?)(["'`])([\w@][\w@/.:-]*)\1/g)].map(
				(one) => one[2] ?? '',
			),
		)
		expect(loaded).toEqual(expect.arrayContaining(['vscode', 'node:fs']))
		expect(loaded.filter((name) => name !== 'vscode' && !isBuiltin(name))).toEqual([])
		expect(manifest().dependencies).toBeUndefined()
	})

	it('has an entry for VS Code for the web that loads only vscode, and registers the install command', async () => {
		const module = { exports: {} as { activate?: (context: { subscriptions: unknown[] }) => void } }
		const registered = new Map<string, () => Promise<void>>()
		const shown: string[] = []
		const vscode = {
			commands: { registerCommand: (name: string, run: () => Promise<void>) => registered.set(name, run) },
			workspace: { isTrusted: true },
			window: { showInformationMessage: async (message: string) => void shown.push(message) },
		}
		const load = (name: string) => {
			if (name !== 'vscode') throw new Error(`the web entry loads ${name}`)
			return vscode
		}
		// Nothing else is in reach: no `process` or other Node global, as in a web worker.
		runInNewContext(shipped(manifest().browser), { module, exports: module.exports, require: load })
		module.exports.activate?.({ subscriptions: [] })
		await registered.get('ail.installPlugin')?.()
		expect(shown).toEqual([expect.stringContaining('cannot install')])
	})

	it('turns the install command off in Restricted Mode', () => {
		expect(manifest().contributes.commands).toContainEqual(
			expect.objectContaining({ command: 'ail.installPlugin', enablement: 'isWorkspaceTrusted' }),
		)
	})

	it('names the packages whose code it carries', () => {
		const notices = shipped('ThirdPartyNotices.txt')
		for (const name of ['cross-spawn', 'vscode-languageclient', 'vscode-languageserver', 'micromark', 'yaml', 'semver'])
			expect(notices).toMatch(new RegExp(`^${name} \\d\\S* \\(\\w+\\)$`, 'm'))
	})
})

describe('the server in the .vsix, alone in a folder', () => {
	it('reports an error in text as typed, clears it when fixed, and says nothing of a file that does not opt in', async () => {
		const root = mkdtempSync(join(tmpdir(), 'vscode-ail-'))
		const server = join(root, 'server.mjs')
		writeFileSync(server, shipped('dist/server.mjs'))
		const client = await startClient(root, server)
		try {
			const plain = client.uriOf(join(root, 'README.md'))
			await client.open(plain, '# Title\n\nSee [#R9].\n\n<!-- ail depends: #nowhere -->\n')
			const uri = client.uriOf(join(root, 'AGENTS.md'))
			const text = '<!-- ail 0.1 -->\n\n# T\n\n- **R1** One.\n\nSee [#R1].\n'
			await client.open(uri, text)
			await client.change(uri, text.replace('[#R1]', '[#R9]'))
			expect(await client.diagnosticsAfter(0, uri)).toMatchObject([
				{ code: 'unresolved-mention', range: { start: { line: 6 } } },
			])
			const seen = client.published.length
			await client.change(uri, text)
			expect(await client.diagnosticsAfter(seen, uri)).toEqual([])
			expect(client.published.filter((one) => one.uri === plain)).toEqual([])
		} finally {
			await client.stop()
			rmSync(root, { recursive: true, force: true })
		}
	})
})
