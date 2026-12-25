import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { readCatalog } from './catalog.js'
import { type Catalog, vsCodeTarget } from './vscode-target.js'

const git = (args: string[]) => promisify(execFile)('git', args)

const host = (
	entries: { name?: string; source: string }[],
	catalogs: Record<string, Catalog>,
	opened: unknown[] = [],
	installed: string[] = [],
) =>
	vsCodeTarget({
		configured: () => entries,
		catalog: async (source) => catalogs[source],
		installedFrom: async () => installed,
		open: async (query) => void opened.push(query),
	})

describe('Copilot in VS Code', () => {
	it('searches the marketplaces its settings hold, and names the ones it cannot read', async () => {
		const target = host([{ source: 'corp/plugins' }, { source: 'corp/plugins' }, { source: 'gone/plugins' }], {
			'corp/plugins': { name: 'corp', plugins: [{ name: 'cyber-agentkit' }] },
		})
		expect(await target.inspect()).toEqual({
			marketplaces: [
				{ name: 'corp', source: 'corp/plugins', listsPlugin: true, installed: false },
				{ name: 'gone/plugins', source: 'gone/plugins', listsPlugin: false, installed: false },
			],
			unreadable: ['gone/plugins'],
		})
	})

	it('says which marketplace it holds the plugin from', async () => {
		const catalog = { name: 'ours', plugins: [{ name: 'cyber-agentkit' }] }
		const target = host([], { 'cyber-uni/marketplace': catalog }, [], ['https://github.com/cyber-uni/marketplace.git'])
		expect(await target.add('cyber-uni/marketplace')).toMatchObject({ installed: true })
	})

	it('opens the install link for the chosen source', async () => {
		const opened: unknown[] = []
		const target = host([], { 'acme/p': { name: 'acme', plugins: [] } }, opened)
		const added = await target.add('acme/p')
		expect(opened).toEqual([])
		expect(added).toMatchObject({ name: 'acme', listsPlugin: false })
		await target.install(added)
		expect(opened).toEqual([{ source: 'acme/p', plugin: 'cyber-agentkit', harness: 'vscode' }])
	})

	it('refuses an SSH URL that VS Code would not take', async () => {
		await expect(host([], {}).add('git@git.example.com:team/plugins')).rejects.toThrow('.git')
	})
})

describe('reading a catalog', () => {
	it('clones the source, at its ref, into a folder it removes', async () => {
		const calls: string[][] = []
		await readCatalog('github/awesome-copilot#marketplace', async (args) => {
			calls.push(args)
			const root = args.at(-1) as string
			mkdirSync(join(root, '.claude-plugin'), { recursive: true })
			writeFileSync(join(root, '.claude-plugin', 'marketplace.json'), '{"name":"a"}')
		}).then((catalog) => expect(catalog).toEqual({ name: 'a' }))
		expect(calls[0]?.slice(0, -1)).toEqual([
			'clone',
			'--depth=1',
			'--quiet',
			'--branch',
			'marketplace',
			'--',
			'https://github.com/github/awesome-copilot.git',
		])
	})

	it('reads a local marketplace without git, and runs git for no other kind of source', async () => {
		const root = mkdtempSync(join(tmpdir(), 'ail-catalog-test-'))
		try {
			writeFileSync(join(root, 'marketplace.json'), '{"name":"local"}')
			expect(await readCatalog(pathToFileURL(root).href, git)).toEqual({ name: 'local' })
			const never = async () => {
				throw new Error('ran git')
			}
			expect(await readCatalog('ext::sh -c id', never)).toBeUndefined()
			expect(await readCatalog('--upload-pack=id', never)).toBeUndefined()
		} finally {
			rmSync(root, { recursive: true, force: true })
		}
	})
})
