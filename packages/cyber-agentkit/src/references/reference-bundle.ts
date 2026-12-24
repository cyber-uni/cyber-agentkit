import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { holds, linkLocation, within } from '../assets/link-location.js'
import { gitFolder, intoToolFolder, isHome } from '../assets/project-location.js'
import { pluginManifestName } from '../plugins/plugin-manifest.js'
import { consumerPaths } from './reference-consumer-files.js'
import { frontmatterPattern, withoutMark } from './reference-document.js'
import { ReferenceFailure } from './reference-error.js'
import { dataExtensions } from './reference-format.js'
import { consumerLoads, knownBy, skillEntry } from './reference-loads.js'
import { withNoticeText } from './reference-notice.js'
import { guardLinks } from './reference-write-location.js'

/**
 * A folder that loads references, such as a skill, ships a copy of each plugin reference it loads, at
 * `references/<name>.default.<ext>`, since an installed copy of it gets only its own folder. This module
 * writes those copies from the plugin's canonical `references/<name>.<ext>` and checks them. A Markdown
 * reference is `.md`; a data reference is `.json`, `.yaml`, `.yml`, `.toml`, or `.txt`, copied byte for
 * byte, and its metadata file `<name>.meta.md` is copied as `<name>.default.meta.md`.
 */

/** The extensions a canonical reference and its copy may carry, in the order they answer a name. */
const bundleExtensions: readonly string[] = ['.md', ...dataExtensions.map(({ extension }) => extension)]

/** The extension of the plugin's canonical file for a name, if the plugin holds one. */
function canonicalExtension(pluginRoot: string, name: string): string | undefined {
	return bundleExtensions.find((extension) => existsSync(join(pluginRoot, 'references', `${name}${extension}`)))
}

/** The extensions of the copies a folder holds for a name, as `<name>.default.<ext>`. */
function copyExtensions(refs: string, name: string): string[] {
	return bundleExtensions.filter((extension) => existsSync(join(refs, `${name}.default${extension}`)))
}

/** The name a `<name>.default.<ext>` or `<name>.default.meta.md` file holds a copy of. */
function parseDefaultFile(file: string): { name: string; extension: string } | undefined {
	if (file.endsWith('.default.meta.md'))
		return { name: file.slice(0, -'.default.meta.md'.length), extension: '.meta.md' }
	const extension = bundleExtensions.find((item) => file.endsWith(`.default${item}`))
	return extension ? { name: file.slice(0, -`.default${extension}`.length), extension } : undefined
}

export type BundleState =
	/** The copy matches what the canonical reference renders to. */
	| 'current'
	/** The copy is missing or differs from the canonical; `defaults` without `--check` writes it. */
	| 'missing'
	| 'stale'
	/** The folder loads the name and holds its copy under the wrong file name, such as `<name>.md`. */
	| 'misnamed'
	/** A `<name>.default.<ext>` the folder no longer loads. Never deleted: the author decides. */
	| 'orphan'
	/** The folder loads the name, but the plugin does not ship a canonical reference to copy. Not a failure. */
	| 'unbundled'

export type BundleEntry = {
	name: string
	state: BundleState
	/** The copy, relative to the folder. */
	file: string
	/** Set on `written` results when the copy was created or rewritten by this run. */
	written?: boolean
}

export type BundleReport = {
	/** The folder whose copies were compared. */
	folder: string
	pluginRoot: string
	entries: BundleEntry[]
	/** True when every entry is `current` or `unbundled`. */
	ok: boolean
}

/**
 * The reference names the text in a folder loads, bundled default copies left out: the lists its `SKILL.md`
 * declares under `metadata`, else what `reference uses` reads from its text, where a name is known when the
 * plugin holds it at `references/<name>.<ext>` or the folder ships its default `<name>.default.<ext>`. An interface it loads is named
 * `<id>.interface`, the name its document is held under.
 */
export function loadedNames(folder: string, pluginRoot?: string): string[] {
	const held = (name: string) =>
		copyExtensions(join(folder, 'references'), name).length > 0 ||
		(pluginRoot !== undefined && canonicalExtension(pluginRoot, name) !== undefined)
	const texts = consumerPaths([folder], folder)
		.flatMap((consumer) => consumer.files)
		.map((file) => readFileSync(file.absolute, 'utf8'))
	const { names: found, interfaces } = consumerLoads(skillEntry(folder), texts, knownBy(held))
	return [...new Set([...found, ...interfaces.map((id) => `${id}.interface`)])].sort()
}

/**
 * The text a bundled copy holds: the canonical reference with `default` taken out of its `extends`. A
 * copy names what the plugin builds on, so the default it replaces is not repeated. The body is kept as
 * the canonical has it, a blank line after the frontmatter included; when no frontmatter is left, the
 * blank line that separated it goes with it. It carries the notice for `name` (#589), whether or not the canonical does.
 */
export function bundledCopy(canonical: string, name: string): string {
	return withNoticeText(strippedCopy(withoutMark(canonical)), name, frontmatterPattern)
}

function strippedCopy(canonical: string): string {
	const match = frontmatterPattern.exec(canonical)
	if (!match) return canonical
	const kept = (items: string[]) =>
		items.map((item) => item.trim()).filter((item) => item && !/^['"]?default['"]?$/.test(item))
	let frontmatter = match[1] as string
	frontmatter = frontmatter.replace(/^extends:[ \t]*\[([^\]]*)\][ \t]*$/m, (_line, list: string) => {
		const items = kept(list.split(','))
		return items.length ? `extends: [${items.join(', ')}]` : ''
	})
	frontmatter = frontmatter.replace(/^extends:[ \t]*\n((?:[ \t]+-[^\n]*\n?)+)/m, (_block, list: string) => {
		const items = kept(list.split('\n').map((line) => line.replace(/^[ \t]*-/, '')))
		return items.length ? `extends:\n${items.map((item) => `  - ${item}`).join('\n')}\n` : ''
	})
	frontmatter = frontmatter
		.split('\n')
		.filter((line) => line.trim() !== '')
		.join('\n')
	const body = canonical.slice(match[0].length)
	if (frontmatter === '') return body.startsWith('\n') ? body.slice(1) : body
	return `---\n${frontmatter}\n---\n${body}`
}

/**
 * Whether the file of `folder`, a path relative to it, is a copy `defaults` writes and `defaults --check` calls
 * `current`: `references/<name>.default.md`, or a data reference's `<name>.default.meta.md`, holding what the plugin's
 * canonical `<name>` renders to. A copy that has drifted, or one the plugin owns no reference for, is not one.
 */
export function isCurrentCopy(folder: string, file: string, pluginRoot: string): boolean {
	const parsed = /^references\/([^/]+)$/.exec(file)
	const copy = parsed && parseDefaultFile(parsed[1] as string)
	if (!copy) return false
	const extension = canonicalExtension(pluginRoot, copy.name)
	const isMeta = copy.extension === '.meta.md'
	// A Markdown copy comes from a Markdown reference; a metadata copy from the metadata file beside a data reference.
	if (extension === undefined || (isMeta ? extension === '.md' : copy.extension !== '.md' || extension !== '.md'))
		return false
	const canonical = join(pluginRoot, 'references', `${copy.name}${isMeta ? '.meta.md' : '.md'}`)
	if (!existsSync(canonical)) return false
	return readFileSync(join(folder, file), 'utf8') === bundledCopy(readFileSync(canonical, 'utf8'), copy.name)
}

/** The plugin root of a folder: the nearest folder at or above it that carries a plugin manifest. */
export function pluginRootOf(folder: string): string | undefined {
	let dir = resolve(folder)
	for (;;) {
		if (pluginManifestName(dir)) return dir
		const parent = dirname(dir)
		if (parent === dir) return undefined
		dir = parent
	}
}

export type BundleOptions = {
	/** The folder that loads references and holds their copies under `references/`. */
	folder: string
	pluginRoot: string
	/** Writes the missing and stale copies. Without it, nothing is written. */
	write: boolean
	/** The home folder, whose own repository does not bound a link sitting in it. */
	home?: string | undefined
}

/**
 * Compares, and with `write` brings up to date, each copy the folder's loaded names need. No copy is
 * written when links keep any of them off its file (`link-refused`).
 */
export function bundleDefaults(options: BundleOptions): BundleReport {
	if (options.write) {
		const written = plannedCopies(options).filter(({ state }) => state === 'missing' || state === 'stale')
		if (written.length) guardFolder(options)
		guardLinks(
			written.map(({ file }) => join(options.folder, file)),
			'project',
			boundary(options),
		)
	}
	return compareCopies(options)
}

/**
 * The folder the copies' links are judged from: the folder itself, which finds its repository, or with
 * no `.git` above it the plugin root it is below, so that the plugin's own shared folders count as inside.
 */
function boundary({ folder, pluginRoot }: BundleOptions): string {
	const at = linkLocation(folder)
	const plugin = linkLocation(pluginRoot)
	const below = at && plugin && !gitFolder(at.real) && within(plugin.real, at.real)
	return below ? pluginRoot : folder
}

/**
 * Refuses a folder that a link sitting in a repository leads out of it, or into a `.git` or
 * `node_modules` folder, since the copies would be judged from where it leads. A link outside any
 * repository, or in the home folder's own, is a person's own.
 */
function guardFolder({ folder, home = homedir() }: BundleOptions): void {
	const location = linkLocation(folder)
	for (const link of location?.followed ?? []) {
		const repository = gitFolder(dirname(link))
		if (!location || !repository || isHome(repository, home)) continue
		if (!within(repository, location.real) || intoToolFolder(location, repository)) {
			throw new ReferenceFailure(
				'link-refused',
				`${link} is a link that leads ${folder} out of its repository or into a .git or node_modules folder. Nothing is changed.`,
				{ details: { path: folder } },
			)
		}
	}
}

/**
 * What a write would do. A link in the folder that names nothing, or loops, cannot be read to plan
 * it, so the write is refused (`link-refused`).
 */
function plannedCopies(options: BundleOptions): BundleEntry[] {
	try {
		return compareCopies({ ...options, write: false }).entries
	} catch (error) {
		const { code, path } = error as NodeJS.ErrnoException
		if ((code === 'ENOENT' || code === 'ELOOP') && path !== undefined && holds(path)) {
			guardFolder(options)
			guardLinks([path], 'project', boundary(options))
		}
		throw error
	}
}

function compareCopies({ folder, pluginRoot, write }: BundleOptions): BundleReport {
	const refs = join(folder, 'references')
	const loaded = loadedNames(folder, pluginRoot)
	const entries: BundleEntry[] = []
	for (const name of loaded) {
		const extension = canonicalExtension(pluginRoot, name)
		if (extension === undefined) {
			const held = copyExtensions(refs, name)[0] ?? '.md'
			entries.push({ name, state: 'unbundled', file: `references/${name}.default${held}` })
			continue
		}
		const copy = `references/${name}.default${extension}`
		const canonical = readFileSync(join(pluginRoot, 'references', `${name}${extension}`), 'utf8')
		if (extension !== '.md') {
			const meta = join(pluginRoot, 'references', `${name}.meta.md`)
			const expectedMeta = existsSync(meta) ? bundledCopy(readFileSync(meta, 'utf8'), name) : ''
			if (expectedMeta.trim() !== '') {
				entries.push(compareCopy(write, folder, name, `references/${name}.default.meta.md`, expectedMeta))
			}
		}
		const expected = extension === '.md' ? bundledCopy(canonical, name) : canonical
		const copyPath = join(folder, copy)
		if (existsSync(copyPath)) {
			entries.push(compareCopy(write, folder, name, copy, expected))
			continue
		}
		const wrong =
			copyExtensions(refs, name).map((item) => `${name}.default${item}`)[0] ??
			bundleExtensions.map((item) => `${name}${item}`).find((file) => existsSync(join(refs, file)))
		if (wrong !== undefined) {
			entries.push({ name, state: 'misnamed', file: `references/${wrong}` })
			continue
		}
		entries.push(writeEntry(write, name, 'missing', copy, copyPath, expected))
	}
	for (const file of existingDefaults(refs)) {
		const parsed = parseDefaultFile(file)
		if (parsed && !loaded.includes(parsed.name))
			entries.push({ name: parsed.name, state: 'orphan', file: `references/${file}` })
	}
	entries.sort((a, b) => a.name.localeCompare(b.name) || a.file.localeCompare(b.file))
	return {
		folder,
		pluginRoot,
		entries,
		ok: entries.every(({ state }) => state === 'current' || state === 'unbundled'),
	}
}

/** A copy that may exist: `current` when it matches, `stale` or `missing` (written in `write` mode) when not. */
function compareCopy(write: boolean, folder: string, name: string, file: string, expected: string): BundleEntry {
	const path = join(folder, file)
	if (!existsSync(path)) return writeEntry(write, name, 'missing', file, path, expected)
	if (readFileSync(path, 'utf8') === expected) return { name, state: 'current', file }
	return writeEntry(write, name, 'stale', file, path, expected)
}

function writeEntry(
	write: boolean,
	name: string,
	state: 'missing' | 'stale',
	file: string,
	path: string,
	text: string,
): BundleEntry {
	if (!write) return { name, state, file }
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return { name, state: 'current', file, written: true }
}

function existingDefaults(refs: string): string[] {
	if (!existsSync(refs)) return []
	return readdirSync(refs)
		.filter((file) => parseDefaultFile(file) !== undefined)
		.sort()
}

/** The refusal `defaults` gives when a folder has no plugin to copy from. */
export function noPluginFailure(folder: string): ReferenceFailure {
	return new ReferenceFailure(
		'plugin-not-found',
		`${folder} has no plugin manifest at or above it, so there is no canonical reference to copy; give the plugin's folder with --plugin.`,
		{ details: { folder } },
	)
}

/** The refusal `defaults --check` gives when any copy is out of date. */
export function outOfDateFailure(report: BundleReport): ReferenceFailure {
	const bad = report.entries.filter(({ state }) => state !== 'current' && state !== 'unbundled')
	return new ReferenceFailure(
		'bundle-out-of-date',
		`${bad.length} bundled default ${bad.length === 1 ? 'copy is' : 'copies are'} out of date in ${report.folder}; run \`defaults\` without --check to write the missing and stale copies.`,
		{
			details: {
				folder: report.folder,
				entries: bad.map(({ name, state, file }) => `${state}: ${name} (${file})`),
			},
		},
	)
}
