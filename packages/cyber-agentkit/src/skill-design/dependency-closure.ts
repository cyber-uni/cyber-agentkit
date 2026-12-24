import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve as resolvePath } from 'node:path'
import { parse } from 'yaml'
import { isBinaryAsset } from '../assets/asset-name.js'
import { withoutDeclarationKeys, withoutDeclarations } from '../instruction-language/declaration-text.js'
import { effectiveFrontMatter } from '../instruction-language/front-matter.js'
import { sectionReach } from '../instruction-language/index.js'
import type { InstructionEdge, InstructionModel, InstructionRange } from '../instruction-language/instruction-model.js'
import { parseInstructionFile, readInstructionLayout } from '../instruction-language/parse-instruction-file.js'
import { findRepeatedDeclaration } from '../instruction-language/repeated-declaration.js'
import type { InstructionFound } from '../instruction-language/resolve-edges.js'
import { resolveInstructionEdges } from '../instruction-language/resolve-edges.js'
import { matchAddress } from '../instruction-language/section-address.js'
import { walkReference } from './reference-walk.js'
import type { SkillFiles } from './skill-files.js'
import { leavesFolder } from './skill-text.js'

/**
 * What the edges of an opted-in skill reach (R224 to R227): the sections and files a scope's text depends on, walked
 * across files until nothing new is reached, so a cycle ends. Slices are named by what they are, `<path>#<id path>` for a
 * section with its whole subtree, so a report names the one that changed.
 */

/** A file's text as the instruction model reads it: no BOM, LF line ends. Its offsets are those of the model's ranges. */
export const modelText = (text: string) => text.replace(/^﻿/, '').replace(/\r\n?/g, '\n')

/** What a set of texts reaches in the skill: the files, by path relative to the skill, and the named references. */
export type Reach = { files: string[]; names: string[] }

/** A stretch of a file's model text (no BOM, LF line ends) as character offsets, the end excluded. */
export type Span = { start: number; end: number }

/**
 * The text of one file that an input hashes (instruction-explain R28). `file` is a path relative to the skill,
 * `ref:<name>` for the text a named reference resolves to, or an absolute path for a file outside the skill folder.
 * `spans` are the stretches of that text the input hashes, absent when it hashes all of it; `unplaced` when they could
 * not be given, so the input counts as reading all of the file. `front` marks the composed front matter of the named
 * reference `file` names (R238), which lies in the front matter of each file that supplies the reference.
 */
/** `opaque` marks a file that holds no declaration, whatever it is named: an asset. */
export type CoveredText = { file: string; spans?: Span[]; unplaced?: true; front?: true; opaque?: true }

/**
 * What one input of a scope reads: how, `whole` for a file or reference read whole, `root` for an opted-in one read at
 * its root only, `part` for anything else; and the text it hashes in each file.
 */
export type InputCoverage = { read: 'whole' | 'root' | 'part'; texts: CoveredText[] }

/** A reached piece of text, by name, such as a section of a file with its subtree as `<path>#<id>`, and what it covers. */
export type Slice = { name: string; text: string; covers: CoveredText[] }

/** A file reached in part: its text, and the ranges of it a scope reads, for what lies outside them (R229). */
export type PartialFile = { path: string; text: string; included: InstructionRange[] }

export type Closure = {
	/**
	 * Every file and named reference the scope reads whole, each as the input it is: a file by its path, a reference as
	 * `reference <name>`, its text without the `description` of its front matter (R233).
	 */
	wholes: Slice[]
	/**
	 * What a scope reads of a file or reference in part, each by name: a section with its subtree as `<path>#<id path>` (a
	 * reference as `reference <name>#<id path>`), and the root of an opted-in file as its path (`reference <name>`): its front
	 * matter except the description, and the text no section with an id owns (R225).
	 */
	slices: Slice[]
	/**
	 * The files a reference that does not opt in links, and what those link in turn, each as the input
	 * `reference <name> -> <path relative to the reference's folder>` (#673). Each asset an edge names is one too, as
	 * `asset <file name>`.
	 */
	linked: Slice[]
	/** Each edge that did not resolve (R227), as a line for the report. */
	unresolved: string[]
	/** The inputs an unresolved edge to a missing file stands for, by name to the text to hash. */
	missing: Slice[]
	/** The files and references reached in part, each by its path or as `reference <name>`. */
	partial: PartialFile[]
}

/** The spans with the holes cut out of them, in order; an empty stretch is dropped. */
export function spansWithout(spans: Span[], holes: Span[]): Span[] {
	let out = spans.map((span) => ({ start: span.start, end: span.end }))
	for (const hole of holes)
		out = out.flatMap((span) =>
			hole.end <= span.start || hole.start >= span.end
				? [span]
				: [
						{ start: span.start, end: hole.start },
						{ start: hole.end, end: span.end },
					].filter((part) => part.end > part.start),
		)
	return out.filter((span) => span.end > span.start)
}

const frontKeyLine = /^(?:"([^"]+)"|'([^']+)'|([^\s#:'"][^:]*?))[ \t]*:(?:[ \t]|$)/

/**
 * The span of each top-level key of a text's front matter, from its line to the next key's line or the closing `---`,
 * when the front matter reads as a mapping; undefined otherwise, as `withoutFrontKeys` then keeps every key.
 */
export function frontKeySpans(text: string): Record<string, Span> | undefined {
	const match = frontMatterPattern.exec(text)
	if (!match) return undefined
	let value: unknown
	try {
		value = parse(match[1] as string)
	} catch {
		return undefined
	}
	if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
	const start = text.indexOf('\n') + 1
	const end = start + (match[1] as string).length
	const keys: { key: string; at: number }[] = []
	let at = start
	for (const line of (match[1] as string).split('\n')) {
		const found = frontKeyLine.exec(line)
		if (found) keys.push({ key: (found[1] ?? found[2] ?? found[3]) as string, at })
		at += line.length + 1
	}
	return Object.fromEntries(
		keys.map((item, index) => [item.key, { start: item.at, end: keys[index + 1]?.at ?? end }] as [string, Span]),
	)
}

/** The span of a text's front matter, without the keys `withoutFrontKeys` leaves out of it; none when it has none. */
export function frontSpans(text: string, without: string[]): Span[] {
	const bodyStart = bodyStartOf(text)
	if (!bodyStart) return []
	const keys = frontKeySpans(text) ?? {}
	return spansWithout(
		[{ start: 0, end: bodyStart }],
		without.flatMap((key) => (keys[key] ? [keys[key] as Span] : [])),
	)
}

/** The key of a named reference among the paths of a skill's files: a path never holds a `:` before its first `/`. */
export const referenceKey = (name: string) => `ref:${name}`
const isReferenceKey = (key: string) => key.startsWith('ref:')
/** How a key reads in a report and as an input name: a path as it is, a reference as `reference <name>`. */
const labelOf = (key: string) => (isReferenceKey(key) ? `reference ${key.slice('ref:'.length)}` : key)

const frontMatterPattern = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/

/** Where the body of a Markdown text starts: after its front matter, or 0 when it has none. */
export const bodyStartOf = (text: string) => frontMatterPattern.exec(text)?.[0].length ?? 0

/**
 * A text with the keys of its front matter named in `without` left out, as the front matter's JSON and the body:
 * a reached file's `description` is the listing's and no input of a scope (R233). A text with no front matter that
 * reads, or that is not Markdown, is as it is.
 */
export function withoutFrontKeys(text: string, without: string[] = ['description']): string {
	const match = frontMatterPattern.exec(text)
	if (!match) return text
	let value: unknown
	try {
		value = parse(match[1] as string)
	} catch {
		return text
	}
	if (!value || typeof value !== 'object' || Array.isArray(value)) return text
	const rest = Object.fromEntries(Object.entries(value).filter(([key]) => !without.includes(key)))
	return `${JSON.stringify(rest)}\n${text.slice(match[0].length)}`
}

const lineRange = (start: number, end: number): InstructionRange => ({ start, end, startLine: 1, endLine: 1 })
const spanOf = (range: InstructionRange): Span => ({ start: range.start, end: range.end })

/**
 * The text of an opted-in file that no section with an id owns, the text the root scope reads (R224, R225): the
 * model's root text, the preamble up to the first `##` section, and each section that has no id and sits under no
 * `##` section or deeper that has one. An id on the `#` title owns only the text before the first `##`. Offsets are
 * those of the text, from the start of its body.
 */
export function rootRangesOf(model: InstructionModel, text: string): InstructionRange[] {
	const bodyStart = bodyStartOf(text)
	const firstSection = model.sections.find((item) => item.level === 2)
	const preamble = lineRange(bodyStart, firstSection ? firstSection.range.start : text.length)
	const owned: InstructionRange[] = []
	const ancestors: { level: number; unit: boolean }[] = []
	for (const section of model.sections) {
		while (ancestors.length && (ancestors.at(-1) as { level: number }).level >= section.level) ancestors.pop()
		if (!section.unit && !ancestors.some((above) => above.level >= 2 && above.unit)) owned.push(section.range)
		ancestors.push({ level: section.level, unit: section.unit === true })
	}
	return [...model.owned.root, ...owned, preamble].map((range) =>
		lineRange(Math.max(range.start, bodyStart), Math.max(range.end, bodyStart)),
	)
}

/** The text without its HTML comments, scanned in one pass; an unclosed `<!--` and what follows it stay. */
export function stripComments(text: string) {
	let out = ''
	let at = 0
	for (;;) {
		const open = text.indexOf('<!--', at)
		const close = open < 0 ? -1 : text.indexOf('-->', open + 4)
		if (close < 0) return out + text.slice(at)
		out += text.slice(at, open)
		at = close + 3
	}
}

/**
 * The text of an opted-in file as the walk reads it for the files it names: without its comments, whose edges are read
 * from the model, and without its mentions, such as `[references/api.md#R4]`, which name no input.
 */
export function walkedText(text: string): string {
	return stripComments(text).replace(/\[[^[\]\s]*#[^[\]]+\](?!\()/g, '')
}
const within = (range: InstructionRange, at: number) => at >= range.start && at < range.end
/** A built script: a JavaScript file under the skill's `scripts/`, which the library's own tests cover (O13a, R179). */
export const isBuiltScript = (path: string) => path.startsWith('scripts/') && /\.(mjs|cjs|js)$/.test(path)
const isMarkdown = (path: string) => /\.mdx?$/i.test(path)

/** A seed of the walk: an edge, and the file that declares it. */
export type Seed = { from: string; edge: InstructionEdge }

/** The edges of a model that sit in the text of the given ranges, or declare nothing section-bound (file-wide). */
export function edgesIn(model: InstructionModel, ranges: InstructionRange[]): Seed[] {
	// An entry's edges are read only through an edge to the entry (skill-design/test R239).
	return model.edges
		.filter((edge) => {
			if (edge.entry !== undefined) return false
			if (edge.section === undefined) return true
			const at = model.sections[edge.section]?.range.start ?? -1
			return ranges.some((range) => within(range, at))
		})
		.map((edge) => ({ from: model.path, edge }))
}

/**
 * The front matter a named reference is read with: its composed front matter (reference K49) when it has any, as the
 * resolved text has none (K28), read as `parseInstructionFile` reads a file's own (instruction-model R36): without its
 * record keys (K11) or a `metadata` that is not a map. A reference with none opts in with the comment form
 * (instruction-model R33, skill-design/test R237).
 */
export function givenFront(front: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
	return effectiveFrontMatter(front)
}

/** The text of an object as JSON with its keys in order, so the same front matter always hashes the same (R236). */
function canonical(value: unknown): string {
	const order = (item: unknown): unknown =>
		Array.isArray(item)
			? item.map(order)
			: item !== null && typeof item === 'object'
				? Object.fromEntries(
						Object.entries(item as Record<string, unknown>)
							.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
							.map(([key, inner]) => [key, order(inner)]),
					)
				: item
	return JSON.stringify(order(value))
}

/**
 * The front matter of a named reference a layer of which writes a declaration twice: none that reads, and no version, so
 * the text does not opt in by its comment either (instruction-model/imports R5).
 */
export const repeatedFront: Record<string, unknown> = { unread: true }

export function skillModels(
	skill: SkillFiles,
	resolve?: (name: string) => string | undefined,
	where: {
		folderOf?: ((name: string) => string | undefined) | undefined
		declared?: Set<string> | undefined
		/** The composed front matter of a named reference, which its resolved text does not hold (reference K28, K49). */
		metadataOf?: ((name: string) => Record<string, unknown> | undefined) | undefined
		/** The front matter to read a file with in place of its own, by its path; none reads its own. */
		givenOf?: ((path: string) => Record<string, unknown> | undefined) | undefined
		/** The file a run reads an `asset:<file name>` target from. */
		assetFile?: ((name: string) => string | undefined) | undefined
	} = {},
) {
	const texts = new Map<string, string | undefined>()
	const read = new Map<string, string | undefined>()
	const parsed = new Map<string, InstructionModel | undefined>()
	const resolved = new Map<string, InstructionModel | undefined>()
	const givenOf = (path: string) =>
		isReferenceKey(path) ? givenFront(where.metadataOf?.(path.slice('ref:'.length))) : where.givenOf?.(path)
	/** The text a scope reads of a file: all of it but its declarations of short keys, which are no input (R253). */
	const text = (path: string): string | undefined => {
		if (!read.has(path)) {
			const content = written(path)
			const declares = content !== undefined && (isMarkdown(path) || isReferenceKey(path))
			read.set(path, declares ? withoutDeclarations(content, givenOf(path)) : content)
		}
		return read.get(path)
	}
	/** The text of a file or named reference as it is written, which its model is read from. */
	const written = (path: string): string | undefined => {
		if (isReferenceKey(path)) {
			// A named reference is the content a run resolves for its name (R179, R232), read as Markdown.
			if (!texts.has(path)) {
				const content = resolve?.(path.slice('ref:'.length))
				texts.set(path, content === undefined ? undefined : modelText(content))
			}
			return texts.get(path)
		}
		if (!texts.has(path)) {
			const file = join(skill.folder, path)
			const readable = skill.files.includes(path) && existsSync(file) && statSync(file).isFile()
			texts.set(path, readable ? modelText(readFileSync(file, 'utf8')) : undefined)
		}
		return texts.get(path)
	}
	const parse = (path: string) => {
		if (!parsed.has(path)) {
			const content = written(path)
			parsed.set(
				path,
				content === undefined || !(isMarkdown(path) || isReferenceKey(path))
					? undefined
					: parseInstructionFile(content, path, givenOf(path)),
			)
		}
		return parsed.get(path)
	}
	/** What an edge to a file or a named reference that is there finds of it. */
	const found = (path: string): InstructionFound => {
		const model = parse(path)
		if (model !== undefined) return { model }
		const repeated = isReferenceKey(path)
			? where.metadataOf?.(path.slice('ref:'.length)) === repeatedFront
			: isMarkdown(path) && givenOf(path) === undefined && findRepeatedDeclaration(written(path) ?? '') !== undefined
		return { model, repeated }
	}
	const model = (path: string) => {
		if (!resolved.has(path)) {
			const own = parse(path)
			resolved.set(
				path,
				own &&
					resolveInstructionEdges(
						own,
						// A named reference does not say where it lives, so a path from it names no file.
						(target) => (isReferenceKey(path) || text(target) === undefined ? undefined : found(target)),
						(name) => (text(referenceKey(name)) === undefined ? undefined : found(referenceKey(name))),
						where.assetFile && ((name) => where.assetFile?.(name) !== undefined),
					),
			)
		}
		return resolved.get(path)
	}
	/** The target a file writes for a short key, as text, also when the declaration cannot be used; the first one counts. */
	const declaredTarget = (path: string, key: string): string | undefined => {
		const layout = readInstructionLayout(written(path) ?? '', path, givenOf(path))?.layout
		const found = layout?.declared.find((one) => one.key === key)
		if (found === undefined) return undefined
		return typeof found.value === 'string' ? found.value : canonical(found.value)
	}
	const isFolder = (path: string) => {
		const file = join(skill.folder, path)
		return existsSync(file) && statSync(file).isDirectory()
	}
	const reached = new Map<string, ReturnType<typeof walkReference>>()
	// What a named reference that does not opt in links and loads, walked on from each file it links (#673).
	const reaches = (key: string) => {
		if (!reached.has(key)) {
			const name = key.slice('ref:'.length)
			reached.set(key, walkReference(text(key) ?? '', where.folderOf?.(name), where.declared ?? new Set()))
		}
		return reached.get(key) as ReturnType<typeof walkReference>
	}
	// What an opted-in named reference's composed front matter adds to its inputs, apart from the description and the
	// declarations of short keys (R236).
	const frontOf = (path: string): string | undefined => {
		if (!isReferenceKey(path) || !model(path)) return undefined
		const given = givenFront(where.metadataOf?.(path.slice('ref:'.length)))
		if (given === undefined) return undefined
		const { description: _description, ...kept } = withoutDeclarationKeys(given)
		return Object.keys(kept).length > 0 ? canonical(kept) : undefined
	}
	return {
		text,
		written,
		model,
		declaredTarget,
		frontOf,
		isFolder,
		reaches,
		folderOf: where.folderOf,
		assetFile: where.assetFile,
		resolves: resolve !== undefined,
	}
}

/**
 * Walks from `seeds`, and from every file `reach` finds in `texts` and in what the walk reads, until nothing new is
 * reached. A `#address` and `path#address` edge reaches the one section its address names and its subtree, or the one entry it names, and `ref:<name>#<address>` that section of the
 * named reference (R232, R227). A file edge, a link, and a named reference reach a file read as the root scope reads
 * `SKILL.md` when it opts in, and whole when it does not (R225). A file named in `whole` is read whole whatever it
 * holds (R226). An edge that names nothing in a file that exists reaches the whole file (R227). `reach` finds what the
 * links and named references of texts reach, and the walk adds the edges of every opted-in file it reads.
 */
export function closureOf(
	models: ReturnType<typeof skillModels>,
	texts: { text: string; from: string }[],
	seeds: Seed[],
	reach: (texts: { text: string; from: string }[]) => Reach,
	options: { whole?: string[] } = {},
): Closure {
	const forced = new Set(options.whole ?? [])
	const wholes = new Set<string>()
	const roots = new Set<string>()
	const visited = new Set<string>()
	const slices = new Map<string, { key: string; text: string; covers: CoveredText[] }>()
	const missing = new Map<string, string>()
	const unresolved = new Set<string>()
	const partial = new Map<string, PartialFile>()
	const linked = new Map<string, { text: string; covers: CoveredText[] }>()
	const loaded: string[] = []
	const assets = new Map<string, { text: string; covers: CoveredText[] }>()
	const read: { text: string; from: string }[] = []
	const queue = [...seeds]
	// `SKILL.md` keeps neither its description nor its argument hint: they are the trigger scope's (#526).
	const frontOut = (key: string) => (key === 'SKILL.md' ? ['description', 'argument-hint'] : ['description'])
	const inPart = (key: string, text: string, range: InstructionRange) => {
		const at = partial.get(key) ?? { path: labelOf(key), text, included: [] }
		at.included.push(range)
		partial.set(key, at)
	}

	// The front matter of an opted-in named reference is an input beside its text, which holds none (R236).
	const frontInput = (key: string) => {
		const front = models.frontOf(key)
		if (front !== undefined)
			linked.set(`${labelOf(key)} front matter`, { text: front, covers: [{ file: key, front: true }] })
	}

	const whole = (key: string) => {
		if (wholes.has(key)) return
		wholes.add(key)
		frontInput(key)
		const text = models.text(key)
		if (text !== undefined && !isReferenceKey(key) && isMarkdown(key))
			read.push({ text: walkedText(text), from: dirname(key) })
		const model = models.model(key)
		if (isReferenceKey(key) && !model && text !== undefined) {
			// A reference that does not opt in is read as it is: what it links and loads is read with it (#673).
			const reach = models.reaches(key)
			const folder = models.folderOf?.(key.slice('ref:'.length))
			for (const file of reach.files)
				linked.set(`${labelOf(key)} -> ${file.path}`, {
					text: file.text,
					covers: folder === undefined ? [] : [{ file: resolvePath(folder, file.path) }],
				})
			loaded.push(...reach.names)
		}
		if (model)
			queue.push(
				...edgesIn(model, [{ start: 0, end: text?.length ?? 0, startLine: 1, endLine: 1 }]).map((seed) => ({
					...seed,
					from: key,
				})),
			)
	}

	// A file opted in that a link, a name, or an edge to it reaches whole is read as the root scope reads `SKILL.md` (R225).
	const root = (key: string) => {
		if (wholes.has(key) || roots.has(key)) return
		const text = models.text(key)
		const model = models.model(key)
		if (text === undefined || !model || forced.has(key)) return whole(key)
		roots.add(key)
		frontInput(key)
		const ranges = rootRangesOf(model, text)
		const bodyStart = bodyStartOf(text)
		const rootText = ranges.map((range) => text.slice(range.start, range.end)).join('\n')
		slices.set(labelOf(key), {
			key,
			text: `${withoutFrontKeys(text.slice(0, bodyStart), frontOut(key))}\n${rootText}`,
			covers: [{ file: key, spans: [...frontSpans(text, frontOut(key)), ...ranges.map(spanOf)] }],
		})
		for (const range of [...ranges, lineRange(0, bodyStart)]) inPart(key, text, range)
		if (!isReferenceKey(key)) read.push({ text: walkedText(rootText), from: dirname(key) })
		queue.push(...edgesIn(model, ranges).map((seed) => ({ ...seed, from: key })))
	}

	// One section or entry read as an input of its own, named by its full id path.
	const part = (key: string, text: string, path: string, range: InstructionRange) => {
		frontInput(key)
		const slice = text.slice(range.start, range.end)
		slices.set(`${labelOf(key)}#${path}`, { key, text: slice, covers: [{ file: key, spans: [spanOf(range)] }] })
		inPart(key, text, range)
		if (!isReferenceKey(key)) read.push({ text: walkedText(slice), from: dirname(key) })
	}

	// The file an asset target names is an input as it is: text as written, and a binary file by its bytes.
	const asset = (edge: InstructionEdge, name: string, written: string, note: (why: string) => void) => {
		if (edge.parsed.kind === 'asset' && edge.parsed.invalid)
			return void note('is not `asset:<file name>` with a full file name and no address')
		// With no resolver an asset is not looked up, as a reference is not (R232).
		if (!models.assetFile) return
		const file = models.assetFile(name)
		if (file === undefined) {
			note('names an asset that does not resolve')
			missing.set(`asset ${name}`, `(unresolved) ${written}`)
			return
		}
		const bytes = readFileSync(file)
		const text = isBinaryAsset(bytes) ? `(binary) ${bytes.toString('base64')}` : modelText(bytes.toString('utf8'))
		assets.set(`asset ${name}`, { text, covers: [{ file, opaque: true }] })
	}

	const follow = ({ from, edge }: Seed) => {
		const written = edge.standsFor ?? edge.target
		const where = isReferenceKey(from) ? labelOf(from) : from
		// What a short key stands for is an input by itself, with the use it is written in, so pointing the key at another
		// target makes the scope stale even when both targets are its inputs already (R255). A target written out is in the
		// text, which is hashed.
		if (edge.key !== undefined) {
			// The model gives no target of a declaration that cannot be used, so it is read as the file writes it.
			const unusable = edge.reason === 'unusable-short-key' ? models.declaredTarget(from, edge.key) : undefined
			const target = unusable ?? written
			missing.set(`${target} (target of the short key in \`${edge.target}\`, ${where})`, `(target) ${target}`)
		}
		const stands = edge.standsFor === undefined ? '' : `, which stands for \`${edge.standsFor}\`,`
		const note = (why: string) =>
			unresolved.add(`${where} line ${edge.line}: the edge \`${edge.target}\`${stands} ${why}`)
		if (edge.reason === 'unusable-short-key')
			return void note('is written with a short key whose declaration cannot be used')
		if (edge.reason === 'invalid-url-address') return void note('has an address that a key for a URL does not take')
		if (edge.parsed.kind === 'url') return
		if (edge.parsed.kind === 'asset') return asset(edge, edge.parsed.name, written, note)
		if (edge.reason === 'invalid-target')
			return void note('is not a file, `#id`, `path#id`, or `ref:<name>` with an optional `#id`')
		const named = edge.reference !== undefined
		const key = named ? referenceKey(edge.reference as string) : edge.path
		if (!named && isReferenceKey(from) && key !== from)
			return void note('names a file, and a reference does not say where it lives')
		if (!named && leavesFolder(key)) return void note('names a file outside the skill folder')
		if (!named && isBuiltScript(key)) return
		if (!named && wholes.has(key)) return
		if (named && wholes.has(key)) return
		// With no resolver a reference is not looked up, so its edge stays unchecked and is not reported (R232).
		if (named && !models.resolves) return
		const text = models.text(key)
		if (text === undefined) {
			if (named) {
				note('names a reference that does not resolve')
				missing.set(labelOf(key), `(unresolved) ${edge.reference}`)
				return
			}
			if (models.isFolder(key)) return void note('names a folder, not a file')
			note('names a file that is not there')
			missing.set(`${key} (unresolved edge)`, `(unresolved) ${written}`)
			return
		}
		if (edge.id === undefined) return root(key)
		const model = models.model(key)
		const match = model ? matchAddress(model, edge.id) : undefined
		if (match?.status === 'found' && match.kind === 'entry') {
			// The entry alone is the input, with what is nested in it and what its own edges reach (R239).
			const entries = model?.entries ?? []
			const entry = entries[match.index]
			if (!entry) return whole(key)
			const id = `${key}#${entry.name}`
			if (visited.has(id)) return
			visited.add(id)
			part(key, text, `${entry.name}`, entry.range)
			queue.push(
				...(model?.edges ?? [])
					.filter((item) => item.entry !== undefined && within(entry.range, entries[item.entry]?.range.start ?? -1))
					.map((item) => ({ from: key, edge: item })),
			)
			return
		}
		if (!model || match?.status !== 'found') {
			const place = named ? 'reference' : 'file'
			note(
				!model
					? edge.reason === 'repeated-declaration'
						? `names a section of a ${place} that cannot be read, as its front matter writes a declaration of a short key twice`
						: `names a section of a ${place} that did not opt in`
					: match?.status === 'ambiguous'
						? `names more than one section of its ${place}: ${match.paths.map((path) => `\`${path}\``).join(', ')}`
						: `names a section its ${place} does not declare`,
			)
			return whole(key)
		}
		const index = match.index
		const section = model.sections[index] as { name?: string; idPath?: string }
		const path = section.name ?? (section.idPath as string)
		const id = `${key}#${path}`
		if (visited.has(id)) return
		visited.add(id)
		// Named by an edge, so it is read alone, from another file too, whether or not its own file makes it a unit (D15).
		const range = sectionReach(model.sections, index)
		part(key, text, path, range)
		queue.push(
			...model.edges
				.filter(
					(item) =>
						item.entry === undefined &&
						item.section !== undefined &&
						within(range, model.sections[item.section]?.range.start ?? -1),
				)
				.map((item) => ({ from: key, edge: item })),
		)
	}

	let found: Reach = { files: [], names: [] }
	for (;;) {
		while (queue.length) follow(queue.shift() as Seed)
		found = reach([...texts, ...read])
		const before = wholes.size + roots.size + missing.size
		for (const path of found.files) forced.has(path) ? whole(path) : root(path)
		for (const name of [...found.names, ...loaded.splice(0)]) {
			const key = referenceKey(name)
			if (models.text(key) === undefined) missing.set(labelOf(key), `(unresolved) ${name}`)
			else root(key)
		}
		if (!queue.length && wholes.size + roots.size + missing.size === before) break
	}
	// A section of a file or reference read whole is no input of its own, and neither is a root read whole after.
	const inWhole = (key: string) => wholes.has(key)
	return {
		wholes: [...wholes].sort().flatMap((key) => {
			const text = models.text(key)
			if (text === undefined) return []
			// Only Markdown front matter loses its description: a reference that does not opt in may be YAML, and keeps it (R233).
			const markdown = isReferenceKey(key) ? models.model(key) !== undefined : isMarkdown(key)
			// The text it hashes: all of it, but the front matter keys a Markdown file leaves out (R233).
			const keys = markdown ? frontKeySpans(text) : undefined
			const holes = frontOut(key).flatMap((name) => (keys?.[name] ? [keys[name] as Span] : []))
			const covers: CoveredText =
				markdown && holes.length
					? { file: key, spans: spansWithout([{ start: 0, end: text.length }], holes) }
					: { file: key }
			return [{ name: labelOf(key), text: markdown ? withoutFrontKeys(text, frontOut(key)) : text, covers: [covers] }]
		}),
		slices: [...slices]
			.filter(([, item]) => !inWhole(item.key))
			.map(([name, item]) => ({ name, text: item.text, covers: item.covers })),
		linked: [...linked, ...assets].map(([name, item]) => ({ name, text: item.text, covers: item.covers })),
		unresolved: [...unresolved].sort(),
		// A file that is not there covers no text.
		missing: [...missing].map(([name, text]) => ({ name, text, covers: [] })),
		partial: [...partial].filter(([key]) => !inWhole(key)).map(([, item]) => item),
	}
}

/** The text outside `included`, from `from` on, in order: the parts of a file a scope does not read. */
export function outsideText(text: string, included: InstructionRange[], from = 0): string {
	const gaps: string[] = []
	let at = from
	for (const range of [...included].sort((a, b) => a.start - b.start)) {
		if (range.start > at) gaps.push(text.slice(at, range.start))
		at = Math.max(at, range.end)
	}
	if (at < text.length) gaps.push(text.slice(at))
	return gaps.join('\n')
}
