import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, posix, resolve, sep } from 'node:path'
import { parse } from 'yaml'
import { parseAnnotation } from '../instruction-language/annotations.js'
import { firstManifestOf, pluginManifestPaths } from '../plugins/plugin-manifest.js'
import { isSectionIdPath } from './history-key.js'

/** The reverse-DNS key under which a plugin's manifest declares its section folder. */
export const sectionsExtension = 'org.cyberuni.cyber-agentkit'

/** The front-matter key that marks a file as a section, and its version (instruction-enhance#R33). */
export const sectionMarker = 'instruction-section'

/** Where a plugin section belongs (instruction-enhance K6): the global agent instructions file or the repository's `AGENTS.md`. */
export type SectionDestination = 'global' | 'repository'

/**
 * A section's metadata, read from its front matter and never part of its wording (instruction-enhance#R31, R42, R43):
 * `destination` (`global` or `repository`; it is also the plugin's "where it belongs" guidance), `covered-when` (the
 * coverage test, K7), and `stale-when`.
 */
export type SectionMetadata = {
	destination?: SectionDestination
	/** The reason the destination's value gives in prose after the destination (instruction-enhance#R42, K6). */
	destinationReason?: string
	/** The destination's value when it is neither `global` nor `repository`, as written (instruction-enhance#R42). */
	invalidDestination?: string
	coveredWhen?: string
	staleWhen?: string
}

/** One section: its body (the file without its front matter), its history text (empty when it has none), and its metadata. */
export type DeclaredSection = { text: string; history: string; meta?: SectionMetadata }

/**
 * A plugin's sections: its name (the namespace), each section by id path, and the ids whose history sits beside an
 * `<id>.md` that lacks the marker (history#R35).
 */
export type DeclaredSections = {
	plugin: string
	folder: string
	sections: Map<string, DeclaredSection>
	lostMarkers: string[]
	/** The sections whose body breaks a body rule (instruction-enhance#R34); they are still in `sections`. */
	malformed: MalformedSection[]
	/** The ids of marked files whose id path `retire` would refuse (instruction-enhance#R39); they are no section. */
	invalidIds: string[]
	/** The sections whose destination is neither `global` nor `repository` (instruction-enhance#R42); they are still in `sections`. */
	invalidDestinations: InvalidDestination[]
}

/** A section whose front matter names a destination that is neither `global` nor `repository`. */
export type InvalidDestination = { id: string; value: string }

/** A section whose body does not open with a heading line (`no-heading`), or holds an id comment (`id-comment`). */
export type MalformedSection = { id: string; rule: 'no-heading' | 'sibling-heading' | 'id-comment' }

/** Why a body is malformed, as a message names it. */
export const malformedReason: Record<MalformedSection['rule'], string> = {
	'no-heading': 'its body does not begin with a heading line (`#` to `######` and a space)',
	'sibling-heading':
		'it holds a later heading at the same or a higher level than its first heading, so it is more than one section',
	'id-comment':
		"its body holds the section's own claim (`<!-- ail plugin: ... -->` right after its heading), which `enhance` writes in the user's file, not in the section",
}

/** The text with fenced code blocks removed (instruction-enhance#R34). */
const outsideFences = (body: string): string =>
	body.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*$|(?![\s\S]))/gm, '')

/** The text with fenced code blocks and inline code spans removed (instruction-enhance#R34). */
const outsideCode = (body: string): string => outsideFences(body).replace(/(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g, '')

/** The rule a section body breaks (instruction-enhance#R34), or `undefined` when it holds. */
export function bodyRuleBroken(body: string): MalformedSection['rule'] | undefined {
	const first = body.split(/\r?\n/).find((line) => line.trim() !== '')
	const level = first === undefined ? undefined : /^ {0,3}(#{1,6})[ \t]/.exec(first)?.[1]?.length
	if (first === undefined || level === undefined) return 'no-heading'
	const lines = outsideFences(body).split(/\r?\n/)
	const firstAt = lines.findIndex((line) => line.trim() !== '')
	for (const line of lines.slice(firstAt + 1)) {
		const depth = /^ {0,3}(#{1,6})[ \t]/.exec(line)?.[1]?.length
		if (depth !== undefined && depth <= level) return 'sibling-heading'
	}
	// Only the section's own id comment is refused: a comment in the lead right after the heading (blank lines and comments
	// only), which would give the heading its id. An id annotation on a paragraph or list item further down is an entry's.
	const code = outsideCode(body)
	const afterHeading = code.slice(code.indexOf('\n', code.search(/\S/)) + 1 || code.length)
	for (const [comment] of afterHeading.match(/^(?:\s|<!--[\s\S]*?-->)*/)?.[0].matchAll(/<!--[\s\S]*?-->/g) ?? [])
		if (parseAnnotation(comment)?.keys.some((part) => part.key === 'plugin' || part.key === 'id')) return 'id-comment'
	return undefined
}

/** A git read that failed for a reason other than the path being absent. */
export class SourceReadError extends Error {}

/** A file's text with a leading BOM removed and CRLF read as LF, so a checkout's line endings are no change (R26). */
export const normalizeText = (text: string): string => text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')

/**
 * Splits a file into its front matter and body. A file is a section only when its front matter parses to a map holding
 * `instruction-section: 1` (instruction-enhance#R31, R33); then the body is what follows the front matter.
 */
export function sectionBody(file: string): string | undefined {
	return parseSectionFile(file)?.body
}

const metaText = (value: unknown): string | undefined =>
	typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined

/** The metadata a section file's front matter holds besides the marker (instruction-enhance#R42, R43). */
export function sectionMetadata(meta: Record<string, unknown>): SectionMetadata {
	const destination = meta['destination']
	const out: SectionMetadata = {}
	if (destination !== undefined && destination !== null) {
		// `global` or `repository`, optionally followed by the reason in prose (instruction-enhance#R42, K6)
		const named =
			typeof destination === 'string'
				? /^(global|repository)(?:\s*[:,;—–]\s*|\s+|$)([\s\S]*)$/.exec(destination.trim())
				: null
		if (named) {
			out.destination = named[1] as SectionDestination
			const reason = (named[2] ?? '').trim()
			if (reason !== '') out.destinationReason = reason
		} else if (typeof destination !== 'string' || destination.trim() !== '')
			out.invalidDestination = String(destination).trim()
	}
	const coveredWhen = metaText(meta['covered-when'])
	if (coveredWhen !== undefined) out.coveredWhen = coveredWhen
	const staleWhen = metaText(meta['stale-when'])
	if (staleWhen !== undefined) out.staleWhen = staleWhen
	return out
}

/** A section file split into its body and its metadata, or `undefined` when the file is no section (E9). */
export function parseSectionFile(file: string): { body: string; meta: SectionMetadata } | undefined {
	const match = /^---[ \t]*\r?\n([\s\S]*?)(?:\r?\n)?^---[ \t]*(?:\r?\n|$)/m.exec(file)
	if (match?.index !== 0) return undefined
	let meta: unknown
	try {
		meta = parse(match[1] ?? '')
	} catch {
		return undefined
	}
	if (typeof meta !== 'object' || meta === null || (meta as Record<string, unknown>)[sectionMarker] !== 1)
		return undefined
	return { body: file.slice(match[0].length), meta: sectionMetadata(meta as Record<string, unknown>) }
}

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
				return normalizeText(readFileSync(join(top, ...path.split('/')), 'utf8'))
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

/** The plugin root's files as git ref `ref` holds them at its merge base with HEAD (R38); a ref git cannot resolve is a `baseline-unreadable` problem. */
export function gitSource(root: string, ref: string): SectionSource | DeclaredProblem {
	const unreadable = (reason: string): DeclaredProblem => ({
		code: 'baseline-unreadable',
		problem: `the baseline ${ref} cannot be read: ${reason}`,
	})
	const absent = /does not exist|exists on disk, but not in|not a tree object|Not a valid object name/i
	if (ref.startsWith('-') || ref === '') return unreadable('it is not a git ref')
	try {
		git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])
	} catch (error) {
		const reason = String((error as { stderr?: string }).stderr ?? '').trim()
		return unreadable(
			reason ||
				`git does not know ${ref} in ${root} (a shallow CI checkout lacks the base ref: fetch it first, for example \`fetch-depth: 0\` on actions/checkout, or fetch the base branch)`,
		)
	}
	// the baseline is the ref at its merge base with HEAD, or the ref itself when there is none (instruction-enhance#R38)
	let at = ref
	try {
		at = git(root, ['merge-base', 'HEAD', ref]).trim() || ref
	} catch {
		at = ref
	}
	return {
		read(path) {
			try {
				return normalizeText(git(root, ['show', `${at}:./${path}`]))
			} catch (error) {
				const stderr = String((error as { stderr?: string }).stderr ?? '')
				if (absent.test(stderr)) return undefined
				throw new SourceReadError(stderr.trim() || String(error))
			}
		},
		list(folder) {
			try {
				const names = git(root, ['ls-tree', '-r', '--name-only', '-z', at, '--', `${folder}/`])
					.split('\0')
					.filter(Boolean)
				return names.length ? names.map((name) => name.slice(folder.length + 1)) : undefined
			} catch (error) {
				throw new SourceReadError(String((error as { stderr?: string }).stderr ?? error).trim())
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
	const lostMarkers: string[] = []
	const malformed: MalformedSection[] = []
	const invalidIds: string[] = []
	const invalidDestinations: InvalidDestination[] = []
	const histories = new Set(files.filter((file) => file.endsWith('.history.md')))
	for (const file of [...files].sort()) {
		if (!file.endsWith('.md') || file.endsWith('.history.md')) continue
		const id = file.slice(0, -'.md'.length)
		const parsed = parseSectionFile(source.read(`${folder}/${file}`) ?? '')
		if (parsed === undefined) {
			if (histories.has(`${id}.history.md`)) lostMarkers.push(id)
			continue
		}
		if (!isSectionIdPath(id)) {
			invalidIds.push(id)
			continue
		}
		const broken = bodyRuleBroken(parsed.body)
		if (broken) malformed.push({ id, rule: broken })
		if (parsed.meta.invalidDestination !== undefined)
			invalidDestinations.push({ id, value: parsed.meta.invalidDestination })
		sections.set(id, { text: parsed.body, history: source.read(`${folder}/${id}.history.md`) ?? '', meta: parsed.meta })
	}
	return {
		plugin: manifest['name'] as string,
		folder,
		sections,
		lostMarkers,
		malformed,
		invalidIds,
		invalidDestinations,
	}
}

/**
 * The sections a baseline holds, for a check against it. A baseline with no manifest, a manifest with no sections
 * declaration, or a declared folder it does not hold holds no sections: every section now counts as new. A manifest
 * the baseline holds but that does not parse (or names no plugin), and a folder outside the root, are
 * `baseline-unreadable`.
 */
export function baselineSections(source: SectionSource, plugin: string): DeclaredSections | DeclaredProblem {
	try {
		return readBaseline(source, plugin)
	} catch (error) {
		if (!(error instanceof SourceReadError)) throw error
		return { code: 'baseline-unreadable', problem: `git could not read the baseline: ${error.message}` }
	}
}

function readBaseline(source: SectionSource, plugin: string): DeclaredSections | DeclaredProblem {
	const read = readDeclaredSections(source)
	if (!('code' in read)) return read
	const none: DeclaredSections = {
		plugin,
		folder: '',
		sections: new Map(),
		lostMarkers: [],
		malformed: [],
		invalidIds: [],
		invalidDestinations: [],
	}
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
