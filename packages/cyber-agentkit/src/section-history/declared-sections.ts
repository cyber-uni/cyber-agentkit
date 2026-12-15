import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, posix, resolve, sep } from 'node:path'
import { firstManifestOf, pluginManifestPaths } from '../plugins/plugin-manifest.js'

/** The reverse-DNS key under which a plugin's manifest declares its section folder. */
export const sectionsExtension = 'org.cyberuni.cyber-agentkit'

/** One section: its text, and its history text (empty when it has none). */
export type DeclaredSection = { text: string; history: string }

/** A plugin's sections: its name (the namespace) and each section by id path. */
export type DeclaredSections = { plugin: string; folder: string; sections: Map<string, DeclaredSection> }

export type DeclaredProblem = {
	code:
		| 'manifest-missing'
		| 'sections-undeclared'
		| 'sections-folder-missing'
		| 'sections-outside-root'
		| 'baseline-unreadable'
	problem: string
}

/** Where files are read from: the working folder, or a git ref. Paths are relative to the plugin root, with `/`. */
export type SectionSource = {
	read(path: string): string | undefined
	/** Every file under a folder, recursively, or `undefined` when it is no folder. */
	list(folder: string): string[] | undefined
}

/** The plugin root's own files. */
export function folderSource(root: string): SectionSource {
	const top = resolve(root)
	const walk = (dir: string, prefix: string): string[] =>
		readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
			entry.isDirectory()
				? walk(join(dir, entry.name), `${prefix}${entry.name}/`)
				: entry.isFile()
					? [`${prefix}${entry.name}`]
					: [],
		)
	return {
		read(path) {
			try {
				return readFileSync(join(top, ...path.split('/')), 'utf8')
			} catch {
				return undefined
			}
		},
		list(folder) {
			const dir = join(top, ...folder.split('/'))
			return existsSync(dir) && statSync(dir).isDirectory() ? walk(dir, '') : undefined
		},
	}
}

function git(root: string, args: string[]): string {
	return execFileSync('git', ['-C', root, ...args], {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe'],
		maxBuffer: 1 << 28,
	})
}

/** The plugin root's files as git ref `ref` holds them; a ref git cannot resolve is a `baseline-unreadable` problem. */
export function gitSource(root: string, ref: string): SectionSource | DeclaredProblem {
	const unreadable = (reason: string): DeclaredProblem => ({
		code: 'baseline-unreadable',
		problem: `the baseline ${ref} cannot be read: ${reason}`,
	})
	if (ref.startsWith('-') || ref === '') return unreadable('it is not a git ref')
	try {
		git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])
	} catch (error) {
		const reason = String((error as { stderr?: string }).stderr ?? '').trim()
		return unreadable(reason || `git does not know ${ref} in ${root}`)
	}
	return {
		read(path) {
			try {
				return git(root, ['show', `${ref}:./${path}`])
			} catch {
				return undefined
			}
		},
		list(folder) {
			try {
				const names = git(root, ['ls-tree', '-r', '--name-only', '-z', ref, '--', `${folder}/`])
					.split('\0')
					.filter(Boolean)
				return names.length ? names.map((name) => name.slice(folder.length + 1)) : undefined
			} catch {
				return undefined
			}
		},
	}
}

/** The declared folder, as a normalized path under the plugin root, or why it is not one. */
function declaredFolder(manifest: Record<string, unknown>): string | DeclaredProblem {
	const extensions = manifest['extensions']
	const own =
		typeof extensions === 'object' && extensions !== null
			? (extensions as Record<string, unknown>)[sectionsExtension]
			: undefined
	const sections = typeof own === 'object' && own !== null ? (own as Record<string, unknown>)['sections'] : undefined
	if (typeof sections !== 'string' || sections.trim() === '')
		return {
			code: 'sections-undeclared',
			problem: `the plugin manifest declares no sections folder at extensions["${sectionsExtension}"].sections`,
		}
	const folder = posix.normalize(sections.replaceAll(sep, '/'))
	if (posix.isAbsolute(folder) || folder === '..' || folder.startsWith('../') || folder === '.')
		return {
			code: 'sections-outside-root',
			problem: `the declared sections folder ${sections} is not inside the plugin root`,
		}
	return folder.replace(/\/$/, '')
}

/** Reads a plugin's sections from its declared folder in `source`. */
export function readDeclaredSections(source: SectionSource): DeclaredSections | DeclaredProblem {
	const manifest = firstManifestOf((path) => source.read(path))
	if (!manifest)
		return { code: 'manifest-missing', problem: 'the plugin root holds no plugin manifest that names the plugin' }
	const folder = declaredFolder(manifest)
	if (typeof folder !== 'string') return folder
	const files = source.list(folder)
	if (!files)
		return { code: 'sections-folder-missing', problem: `the declared sections folder ${folder} is not a folder` }
	const sections = new Map<string, DeclaredSection>()
	for (const file of [...files].sort()) {
		if (!file.endsWith('.md') || file.endsWith('.history.md')) continue
		const id = file.slice(0, -'.md'.length)
		sections.set(id, {
			text: source.read(`${folder}/${file}`) ?? '',
			history: source.read(`${folder}/${id}.history.md`) ?? '',
		})
	}
	return { plugin: manifest['name'] as string, folder, sections }
}

/**
 * The sections a baseline holds, for a check against it. A baseline with no manifest, a manifest with no sections
 * declaration, or a declared folder it does not hold holds no sections: every section now counts as new. A manifest
 * the baseline holds but that does not parse (or names no plugin), and a folder outside the root, are
 * `baseline-unreadable`.
 */
export function baselineSections(source: SectionSource, plugin: string): DeclaredSections | DeclaredProblem {
	const read = readDeclaredSections(source)
	if (!('code' in read)) return read
	const none: DeclaredSections = { plugin, folder: '', sections: new Map() }
	switch (read.code) {
		case 'manifest-missing':
			return pluginManifestPaths.some((path) => source.read(path) !== undefined)
				? { code: 'baseline-unreadable', problem: 'the plugin manifest does not parse or names no plugin' }
				: none
		case 'sections-undeclared':
		case 'sections-folder-missing':
			return none
		default:
			return read
	}
}
