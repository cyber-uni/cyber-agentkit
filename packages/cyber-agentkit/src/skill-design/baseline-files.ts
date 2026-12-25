import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { readSkill } from './skill-files.js'
import { evalFolders, skillsFolders } from './skill-plugin.js'

/**
 * Which files of the plugin count for a case's baseline key (#869): those every run loads, and those its baseline runs
 * opened. When a component runs a plugin file, or it cannot be told what a run opened, every file counts.
 */

/** The folders a plugin copy leaves out, as `copyPlugin` does. */
export const skippedFolders = new Set(['node_modules', '.git'])

/** The results an eval folder keeps, which a run of any skill writes and no run reads. */
export const isResultFile = (path: string) =>
	/(^|\/)evals\/(.*\/)?(expected\.json|labels\.yaml)$/.test(path) || /(^|\/)evals\/(.*\/)?accepted\//.test(path)

/** Folders at the plugin root that hold what builds or tests it, never what a run loads (#562). */
export const rootFolders = new Set(['src', 'test', 'tests', '__tests__', 'coverage'])

/** Folders, at any depth, of build caches and tests (#562). */
export const cacheFolders = new Set(['.turbo', '.changeset', '__tests__'])

/** Files, at any depth, that build, test, or lock a plugin, never what a run loads (#562). */
export const isUnloadedFile = (name: string) =>
	/\.(test|spec)\.[cm]?[jt]sx?$/.test(name) ||
	/^(pnpm-lock\.yaml|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|bun\.lockb?)$/.test(name) ||
	/^tsconfig(\..*)?\.json$/.test(name) ||
	/^(vitest|vite|tsdown|tsup|rollup|esbuild|eslint|prettier)\.config\.[cm]?[jt]s$/.test(name) ||
	/^(biome\.jsonc?|turbo\.json|\.npmignore|\.gitignore)$/.test(name)

/** The plugin root's own documents, which no harness loads into a run (#562). */
export const rootDocuments = /^(readme|changelog|contributing)(\.[a-z]+)?$/i

/** The `package.json` fields Node reads when a run's script loads a module from the plugin (#562). */
const packageFields = ['name', 'type', 'main', 'exports', 'imports']

/**
 * What the run sees of a JSON manifest (#562): a `package.json` keeps the fields Node reads, and a `plugin.json` all
 * but its `version`, which a release bumps and no run reads. A file that does not parse is taken whole.
 */
export function seenManifest(name: string, bytes: Buffer): Buffer | string {
	if (name !== 'package.json' && name !== 'plugin.json') return bytes
	try {
		const json = JSON.parse(bytes.toString('utf8')) as Record<string, unknown>
		const kept =
			name === 'package.json'
				? Object.fromEntries(packageFields.filter((field) => field in json).map((field) => [field, json[field]]))
				: Object.fromEntries(Object.entries(json).filter(([field]) => field !== 'version'))
		return JSON.stringify(kept)
	} catch {
		return bytes
	}
}

/** The entry among a case's opened paths that stands for every file of the plugin. */
export const everyFile = '*'

/** What a case's baseline key covers of the plugin's own files (#869), as its expected entry records it. */
export type BaselineFileRecord = {
	/** The paths the baseline runs opened, from the plugin root in lower case, or `*` for every file. */
	opened: string[]
	/** The hash of each file that counts, by its path from the root; `none` for an opened path that holds no file. */
	files: Record<string, string>
}

/** The manifests a harness reads, or a build writes for one. */
const manifests = [
	'plugin.json',
	'.plugin/plugin.json',
	'.claude-plugin/plugin.json',
	'.codex-plugin/plugin.json',
	'.cursor-plugin/plugin.json',
]

/**
 * Where a harness finds a component that no manifest field names (research: E-CC-D24). `bin/` is put on the path of a
 * run's shell; `rules/` and the undotted `mcp.json` and `hooks.json` are counted for any harness, though unverified.
 */
const componentPaths = [
	'commands',
	'agents',
	'hooks',
	'output-styles',
	'workflows',
	'themes',
	'monitors',
	'rules',
	'bin',
	'.mcp.json',
	'mcp.json',
	'.lsp.json',
	'settings.json',
	'hooks.json',
]

/** The manifest fields that name components; `skills` is counted on its own (research: E-CC-D24). */
const componentFields = [
	'commands',
	'agents',
	'hooks',
	'mcpServers',
	'lspServers',
	'outputStyles',
	'workflows',
	'themes',
	'monitors',
	'rules',
]

/** The default places of a component that runs a command. */
const commandConfigs = [
	'hooks/hooks.json',
	'hooks.json',
	'.mcp.json',
	'mcp.json',
	'.lsp.json',
	'settings.json',
	'monitors/monitors.json',
]

/** The manifest fields whose value is a command's configuration, or a file that holds one. */
const commandFields = ['hooks', 'mcpServers', 'lspServers', 'monitors']

const toPosix = (path: string) => path.split(sep).join('/')

/** Whether a Markdown component runs a command or includes a plugin file as it loads, which no tool call records. */
export function runsOnLoad(file: string): boolean {
	try {
		return /(^|\s)!`[^`]+`|^```!|@\$\{?CLAUDE_PLUGIN_ROOT|^hooks:/m.test(readFileSync(file, 'utf8'))
	} catch {
		return false
	}
}

function readJson(file: string): Record<string, unknown> | undefined {
	try {
		const value = JSON.parse(readFileSync(file, 'utf8')) as unknown
		return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined
	} catch {
		return undefined
	}
}

const strings = (value: unknown): string[] =>
	typeof value === 'string'
		? [value]
		: value && typeof value === 'object'
			? Object.values(value as Record<string, unknown>).flatMap(strings)
			: []

/** The values the manifests give `fields`, `experimental`'s beside the top-level ones. */
function componentValues(root: string, fields: readonly string[]): unknown[] {
	return manifests.flatMap((file) => {
		const manifest = readJson(join(root, file))
		if (!manifest) return []
		const experimental = (manifest['experimental'] ?? {}) as Record<string, unknown>
		return fields.flatMap((field) => [manifest[field], experimental[field]]).filter((value) => value !== undefined)
	})
}

/** The path inside the plugin, from its root, that a string names; undefined when it names nothing there. */
function namedPath(root: string, value: string): string | undefined {
	if (!value || value.length > 300 || value.includes('\n')) return undefined
	const at = resolve(root, value.replace(/^\$\{?(CLAUDE_|CURSOR_)?PLUGIN_ROOT\}?\/?/, ''))
	const name = toPosix(relative(root, at))
	return !name.startsWith('..') && existsSync(at) ? name || '.' : undefined
}

/**
 * Whether a component's command runs a file of the plugin: it names the plugin's root, a path inside the plugin, or an
 * executable of `bin/`. Such a file runs with every run, and what it reads cannot be told.
 */
function runsPluginFiles(root: string): boolean {
	const configs: unknown[] = commandConfigs.map((file) => readJson(join(root, file)))
	for (const value of componentValues(root, commandFields))
		for (const item of Array.isArray(value) ? value : [value]) {
			const named = typeof item === 'string' ? namedPath(root, item) : undefined
			configs.push(named?.endsWith('.json') ? readJson(join(root, named)) : item)
		}
	let bins: string[] = []
	try {
		bins = readdirSync(join(root, 'bin'))
	} catch {}
	const runs = (token: string) =>
		/^\.\.?\//.test(token) || bins.includes(token) || (/[./]/.test(token) && !!namedPath(root, token))
	return configs.flatMap(strings).some((text) => /PLUGIN_ROOT/.test(text) || text.split(/[\s'"`;|&()<>=]+/).some(runs))
}

/** Whether a command of the plugin runs or includes something as it loads. */
function commandsRunOnLoad(root: string): boolean {
	const walk = (path: string): boolean => {
		if (!existsSync(path)) return false
		if (!statSync(path).isDirectory()) return runsOnLoad(path)
		return readdirSync(path).some((name) => walk(join(path, name)))
	}
	return ['commands', ...componentValues(root, ['commands']).flatMap(strings)].some((value) => {
		const named = namedPath(root, value)
		return !!named && named !== '.' && walk(join(root, named))
	})
}

type Walk = {
	root: string
	/** Folders left out whole: the skill under test and every skill's eval folder. */
	skip: Set<string>
	/** Each other skill's folder to the name it is listed by. */
	listed: Map<string, string>
	files: Map<string, string>
}

const fileHash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex').slice(0, 16)

/** What a run that opened a file sees of it: all of it, but a `plugin.json`'s version. */
function openedContent(name: string, bytes: Buffer): Buffer | string {
	if (name !== 'plugin.json') return bytes
	try {
		const { version: _version, ...kept } = JSON.parse(bytes.toString('utf8')) as Record<string, unknown>
		return JSON.stringify(kept)
	} catch {
		return bytes
	}
}

/** What every run sees of a file it did not open: of a manifest, nothing only a build reads either (#869). */
function loadedContent(name: string, bytes: Buffer): Buffer | string {
	const seen = seenManifest(name, bytes)
	if (name !== 'plugin.json') return seen
	try {
		const json = JSON.parse(seen.toString()) as { extensions?: Record<string, Record<string, unknown> | undefined> }
		const build = json.extensions?.['org.cyberuni.universal-plugin']
		if (build) {
			delete build['scripts']
			delete build['harnesses']
		}
		return JSON.stringify(json)
	} catch {
		return seen
	}
}

/**
 * Adds the file or folder at `path` to the walk's files: as a run that loads it sees it, leaving out what no run loads
 * (#562), or, with `opened`, as a run that opened it does, leaving out nothing the run's copy holds. Another skill's
 * folder is its name and description alone (#566): what a run opened of it, the `skills` part covers.
 */
function add(walk: Walk, path: string, opened: boolean): void {
	const { root } = walk
	if (walk.skip.has(path) || !existsSync(path)) return
	const name = toPosix(relative(root, path))
	const entry = name.slice(name.lastIndexOf('/') + 1)
	const atRoot = resolve(path, '..') === root
	const stat = statSync(path)
	if (stat.isDirectory()) {
		if (skippedFolders.has(entry)) return
		const listed = walk.listed.get(path)
		if (listed !== undefined) {
			const front = readSkill(path)?.frontmatter
			const shown = { name: front?.name ?? listed, description: front?.description ?? null }
			walk.files.set(`${name}/SKILL.md`, fileHash(JSON.stringify(shown)))
			return
		}
		if (!opened && (cacheFolders.has(entry) || (atRoot && rootFolders.has(entry)))) return
		for (const child of readdirSync(path)) add(walk, join(path, child), opened)
	} else if (stat.isFile()) {
		if (isResultFile(name)) return
		if (!opened && (isUnloadedFile(entry) || (atRoot && rootDocuments.test(entry)))) return
		// A file both opened and loaded counts as opened, which sees more of it; opened paths are added first.
		if (!opened && walk.files.has(name)) return
		const bytes = readFileSync(path)
		walk.files.set(name, fileHash(opened ? openedContent(entry, bytes) : loadedContent(entry, bytes)))
	}
}

/** The files and folders under `root` whose path, in lower case, is `wanted`. */
function findPath(root: string, wanted: string): string[] {
	let found = [root]
	for (const part of wanted.split('/'))
		found = found.flatMap((folder) => {
			try {
				return readdirSync(folder)
					.filter((name) => name.toLowerCase() === part)
					.map((name) => join(folder, name))
			} catch {
				return []
			}
		})
	return found
}

/**
 * What a case's baseline key covers of the plugin's own files (#869), for runs that opened `opened`: the manifests,
 * the components, what is in a skills folder outside any skill, each other skill's name and description, and the
 * opened files. Every file a run can load counts when `opened` holds `*`, or a component runs a plugin file.
 */
export function baselineFiles(
	root: string,
	skill: string,
	others: Map<string, string>,
	opened: readonly string[],
): BaselineFileRecord {
	const walk: Walk = {
		root,
		skip: new Set([skill, ...evalFolders(root)]),
		listed: new Map([...others].map(([name, folder]) => [folder, name])),
		files: new Map(),
	}
	const every = opened.includes(everyFile) || runsPluginFiles(root) || commandsRunOnLoad(root)
	const paths = every ? [everyFile] : [...new Set(opened)].sort()
	if (every) add(walk, root, false)
	else {
		for (const path of paths) {
			const found = findPath(root, path)
			for (const at of found) add(walk, at, true)
			// A path opened and not found counts once something is there.
			if (!found.length) walk.files.set(path, 'none')
		}
		const manifest = readJson(join(root, '.claude-plugin', 'plugin.json')) ?? {}
		const named = componentValues(root, componentFields)
			.flatMap(strings)
			.flatMap((value) => namedPath(root, value) ?? [])
		const skills = skillsFolders(root, manifest).map((folder) => toPosix(relative(root, folder)) || '.')
		for (const path of [...manifests, ...componentPaths, ...named, ...skills, ...others.values()])
			add(walk, resolve(root, path), false)
	}
	return { opened: paths, files: Object.fromEntries([...walk.files].sort(([a], [b]) => (a < b ? -1 : 1))) }
}
