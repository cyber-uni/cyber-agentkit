// Reads a marketplace's catalog with git, into a folder that is removed again, so reading one adds nothing.
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Catalog } from './vscode-target.js'

/** Where VS Code looks for a catalog, in the order it looks. */
const paths = [
	'marketplace.json',
	'.plugin/marketplace.json',
	'.github/plugin/marketplace.json',
	'.claude-plugin/marketplace.json',
]

const readFrom = async (root: string): Promise<Catalog | undefined> => {
	for (const path of paths) {
		try {
			return JSON.parse(await readFile(join(root, path), 'utf8')) as Catalog
		} catch {}
	}
	return undefined
}

/**
 * `source` is a marketplace setting of VS Code: `org/repo`, a Git URL, or a `file:` URL, each with an optional `#ref`.
 * `git` runs git with the given arguments, and rejects when it fails.
 */
export async function readCatalog(
	source: string,
	git: (args: string[]) => Promise<unknown>,
): Promise<Catalog | undefined> {
	const [location = '', ref] = source.split('#')
	if (location.startsWith('file:')) return readFrom(fileURLToPath(location))
	const url = /^[\w.-]+\/[\w.-]+$/.test(location) ? `https://github.com/${location}.git` : location
	// Nothing that git would take as an option or a remote helper.
	if (!/^(https?:\/\/|ssh:\/\/|[\w.-]+@[\w.-]+:)/.test(url) || ref?.startsWith('-')) return undefined
	const root = await mkdtemp(join(tmpdir(), 'ail-marketplace-'))
	try {
		await git(['clone', '--depth=1', '--quiet', ...(ref ? ['--branch', ref] : []), '--', url, root])
		return await readFrom(root)
	} catch {
		return undefined
	} finally {
		await rm(root, { recursive: true, force: true })
	}
}
