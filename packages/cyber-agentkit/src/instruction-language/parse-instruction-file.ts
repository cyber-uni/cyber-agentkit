import {
	type Annotation,
	type AnnotationKey,
	annotationItemSpans,
	isEmptyAnnotation,
	parseAnnotation,
	parseVersion,
	reservedSyntax,
	splitItems,
	unreadableParts,
} from './annotations.js'
import { declaresShortKey } from './declaration-keys.js'
import {
	effectiveFrontMatter,
	frontMatterAil,
	frontMatterBlock,
	frontMatterToolKeys,
	repeatedDeclaration,
	writtenLaidOver,
} from './front-matter.js'
import { readHeadingRun } from './heading-annotation-run.js'
import { boldIdentifierPattern } from './identifier.js'
import {
	type InstructionDeclaration,
	type InstructionEdge,
	type InstructionEntry,
	type InstructionKey,
	type InstructionKeyRanges,
	type InstructionMention,
	type InstructionModel,
	type InstructionOwnedRanges,
	type InstructionProblem,
	type InstructionRange,
	type InstructionRemoval,
	type InstructionSection,
	unusableOverride,
} from './instruction-model.js'
import { type LaidOverItem, laidOverTargets, laidOverValue, parseLaidOverItem } from './laid-over.js'
import { isKnownVersion, optInKey, optInMarker } from './language-version.js'
import { readMentions } from './parse-mentions.js'
import { parseTarget, targetMembers } from './parse-target.js'
import {
	declaredQualifiers,
	namedQualifiers,
	qualifiedMarkSource,
	qualifiersKey,
	sealedMarkWords,
	statementMarkOf,
} from './qualifiers.js'
import { type Anchor, type Comment, type Heading, listMarkerPattern, readBlocks } from './read-markdown.js'
import { normalizePath, resolveInstructionEdges } from './resolve-edges.js'
import { brokenKeys, type HeldToolKeys, isToolKeyName, sealedKey, sealedNames, sealValue } from './seals.js'
import { addressMatcher, addressSegment, headingAnchor, namespacePattern } from './section-address.js'
import {
	commentDeclarations,
	frontMatterDeclarations,
	isUrlKey,
	namedBy,
	readDeclarations,
	referenceImplements,
	type ShortKeys,
	toolKeysOf,
	type WrittenDeclaration,
} from './short-keys.js'
import {
	fingerprint,
	fingerprintPattern,
	leadingStatePattern,
	settledStates,
	sourcedStates,
	stateLinePattern,
} from './states.js'

/** What an annotation comment annotates in the model: the file, a section, or an entry, by index into the model. */
export type InstructionLayoutTarget =
	| { kind: 'file' }
	| { kind: 'section'; section: number }
	| { kind: 'entry'; entry: number }

/**
 * A comment of the body as the reader placed it. Lines are 0-based, into the layout's `lines`. `trailing` is text after
 * its `-->` on its last line; `annotation` is what it reads to when it is an annotation; `anchor` is the heading (its
 * first and last line), paragraph, or list item (the line each starts on) it directly follows; `target` is what it
 * annotates, absent for a comment that is not an annotation and for a tagged comment the model skips.
 */
export type InstructionLayoutComment = {
	start: number
	end: number
	text: string
	trailing?: string
	annotation?: Annotation
	anchor?: { kind: 'heading'; line: number; last: number } | { kind: 'paragraph' | 'list-item'; line: number }
	target?: InstructionLayoutTarget
}

/**
 * Where the annotation comments of a file sit, for a tool that rewrites them: every line of the file, with `\r\n` and a
 * lone `\r` each read as a line break and the byte order mark dropped, `body` the index of the line the body starts on (after front matter), each
 * heading's first and last line, and every comment of the body in file order. Line numbers index `lines`. `declared` is each
 * declaration of a short key as written, one that cannot be used included.
 */
export type InstructionLayout = {
	lines: string[]
	body: number
	headings: { line: number; last: number }[]
	comments: InstructionLayoutComment[]
	declared: readonly WrittenDeclaration[]
	/** The text a `seal` covers, by the index of each section with a settled state (design D14). */
	covered: ReadonlyMap<number, string>
	/** The text a statement's `seal` covers, by the index of each entry with an id. */
	coveredStatements: ReadonlyMap<number, string>
	/** Where each `seal` of a declaration is written; one declaration may hold it in more than one comment. */
	seals: readonly { kind: 'section' | 'entry'; index: number; range: InstructionRange }[]
}

// A namespace is a plugin's name: ASCII letters, digits, `_`, `-`, and `.` between non-empty parts, as Codex allows
// (E-CODEX-P8). The id after it keeps the id grammar.
/** What `plugin` holds: the plugin's name, `:`, and its own name for the section, a path when the section sits in another of its. */
const claimPattern = new RegExp(`^(${namespacePattern}):((?:${addressSegment}/)*${addressSegment})$`, 'u')

/** Text that starts with a qualified mark, and a line that holds one and nothing else. */
const leadingQualifiedPattern = new RegExp(`^${qualifiedMarkSource}(?=$|[ \\t])`)
const qualifiedLinePattern = new RegExp(`^ {0,3}${qualifiedMarkSource}[ \\t]*$`)
const containerMarksPattern = /^(?:(?:>|(?:[-*+]|\d{1,9}[.)])(?= )) ?)+/
const leadingLabelPattern = /^\*\*[A-Z]{1,3}\d+(?:\.\d+)*\*\*/
const beginPattern = /^<!--\s*(\S+?):begin\s*-->$/
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const blankOrComment = (lines: string[], from: number, to: number) =>
	lines.slice(from, to).every((line) => line.trim() === '' || /^\s*<!--/.test(line))

/**
 * The managed regions that end the file (instruction-model R40): each a begin comment `<!-- name:begin -->` and a later
 * end comment `<!-- name:end -->` of the same name (whitespace inside either comment is free), after the last
 * heading, with nothing but blank lines and comments after the first of them. Several regions in a row are all
 * excluded. `start` is the first region's begin line (0-based); each region carries its name and begin line.
 */
function trailingRegions(
	headings: Heading[],
	comments: Comment[],
	lines: string[],
): { start: number; regions: { name: string; line: number }[] } | undefined {
	const lastHeading = headings.at(-1)?.last ?? -1
	const pairs: { name: string; begin: number; end: number }[] = []
	for (const begin of comments) {
		if (begin.start <= lastHeading || begin.trailing !== undefined) continue
		if (pairs.length > 0 && begin.start <= (pairs.at(-1) as { end: number }).end) continue
		const name = beginPattern.exec(begin.text)?.[1]
		if (name === undefined) continue
		const closing = new RegExp(`^<!--\\s*${escapeRegExp(name)}:end\\s*-->$`)
		const end = comments.find((c) => c.start > begin.end && c.trailing === undefined && closing.test(c.text))
		if (end) pairs.push({ name, begin: begin.start, end: end.end })
	}
	// from the last pair back: each must be followed by nothing but blank lines and comments, up to the next pair
	let first = pairs.length
	for (let i = pairs.length - 1; i >= 0; i--) {
		const pair = pairs[i] as (typeof pairs)[number]
		const next = pairs[i + 1]
		if (!blankOrComment(lines, pair.end + 1, next ? next.begin : lines.length)) break
		first = i
	}
	if (first === pairs.length) return undefined
	const chain = pairs.slice(first)
	return {
		start: (chain[0] as (typeof pairs)[number]).begin,
		regions: chain.map((p) => ({ name: p.name, line: p.begin })),
	}
}

/** The message for a version the reader does not know: what the file says, and what to write. */
function unknownVersion(where: string, version: unknown, fix: string): string {
	return `${where} is ${JSON.stringify(version)}, which is not a version this reader knows, so the file is not read as the instruction language; write ${fix}`
}

/** The version as written, for a `metadata.ail` value: a string as it is, any other value as its text (`1` for a number). */
function writtenVersion(value: unknown): string {
	return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value))
}

/** Whether front matter holds a `metadata.ail` at all: a map or a list holds no version, so the file does not opt in. */
function declaresVersion(front: Record<string, unknown>): boolean {
	const ail = (front.metadata as Record<string, unknown> | undefined)?.ail
	return ail !== undefined && (ail === null || typeof ail !== 'object')
}

/** Joins ranges that touch, so a run of owned sections is one range. */
function joined(ranges: InstructionRange[]): InstructionRange[] {
	const out: InstructionRange[] = []
	for (const range of ranges) {
		const last = out[out.length - 1]
		if (last && last.end === range.start) out[out.length - 1] = { ...last, end: range.end, endLine: range.endLine }
		else out.push({ ...range })
	}
	return out
}

/**
 * The text of a section and of every subsection under it: up to the next heading of the same or a higher level. It is
 * what an edge or an address reaches, a unit or not; `owned.sections` holds it only for a unit.
 */
export function sectionReach(sections: InstructionSection[], index: number): InstructionRange {
	const section = sections[index] as InstructionSection
	let last = section
	for (let i = index + 1; i < sections.length && (sections[i] as InstructionSection).level > section.level; i++) {
		last = sections[i] as InstructionSection
	}
	return { ...section.range, end: last.range.end, endLine: last.range.endLine }
}

/** Gives each section's text to the nearest section with an id at or above it, else to the file root. */
function ownedRanges(sections: InstructionSection[], preamble: InstructionRange | undefined): InstructionOwnedRanges {
	const root: InstructionRange[] = preamble ? [preamble] : []
	const owners = new Map<number, InstructionRange[]>()
	const stack: { level: number; owner: number | undefined }[] = []
	sections.forEach((section, index) => {
		while (stack.length > 0 && (stack[stack.length - 1] as { level: number }).level >= section.level) stack.pop()
		const owner = section.unit ? index : stack[stack.length - 1]?.owner
		stack.push({ level: section.level, owner })
		if (owner === undefined) root.push(section.range)
		else owners.set(owner, [...(owners.get(owner) ?? []), section.range])
	})
	return {
		root: joined(root),
		sections: [...owners].map(([section, ranges]) => ({
			section,
			ranges: joined(ranges),
			reach: sectionReach(sections, section),
		})),
	}
}

/**
 * Reads the text of an instruction file into its model, or answers `undefined` when the file does not opt in.
 * `path` is the file's own path, which relative edge targets are resolved against. It is lenient: an annotation with an
 * unknown key is kept, a comment that is not an annotation is skipped, reserved syntax stays plain text, and a duplicate
 * id or an unresolved edge is reported in the model. Edges to other files stay `unchecked`; see
 * `resolveInstructionEdges`. It answers `undefined` too for a file whose front matter writes a declaration of a short key
 * twice, which may opt in and cannot be read; `checkInstructionFile` tells the two apart.
 */
export function parseInstructionFile(
	text: string,
	path: string,
	/**
	 * The front matter of the file when it is given from outside the text, such as a named reference's composed front
	 * matter (instruction-model R33), whose resolved text has none. It is read in place of the text's own, and the spans
	 * still match the text.
	 */
	given?: Record<string, unknown>,
): InstructionModel | undefined {
	return readInstruction(text, path, given)?.model
}

/**
 * Reads an instruction file as `parseInstructionFile` does, and gives beside its model the layout of its comments: where
 * each sits and what each annotates (instruction-format R1, R7, R11). Answers `undefined` when the file does not opt in.
 */
export function readInstructionLayout(
	text: string,
	path: string,
	given?: Record<string, unknown>,
): { model: InstructionModel; layout: InstructionLayout } | undefined {
	const read = readInstruction(text, path, given)
	return read && { model: read.model, layout: read.layout() }
}

/** The one reader behind both: the model, and the layout as a function, so a caller that wants only the model never builds it. */
function readInstruction(
	text: string,
	path: string,
	given?: Record<string, unknown>,
): { model: InstructionModel; layout: () => InstructionLayout } | undefined {
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const filePath = normalizePath(path)
	const lines = source.split('\n')
	const offsets: number[] = []
	let at = 0
	for (const line of lines) {
		offsets.push(at)
		at += line.length + 1
	}
	/** The 1-based line the character at `offset` is on. */
	const lineAt = (offset: number) => {
		let low = 0
		let high = offsets.length
		while (low < high) {
			const middle = (low + high) >> 1
			if ((offsets[middle] as number) <= offset) low = middle + 1
			else high = middle
		}
		return low
	}
	const rangeAt = (start: number, end: number): InstructionRange => ({
		start,
		end,
		startLine: lineAt(start),
		endLine: lineAt(Math.max(start, end - 1)),
	})
	const own = frontMatterBlock(source)
	const front = given === undefined ? own : { raw: own?.raw ?? '', value: given as unknown, lines: own?.lines ?? 0 }
	// The opt-in is read from the effective front matter, the same one the run reads (instruction-model R36): front matter
	// that is not a mapping, a `metadata` that is not a map, record keys (K11, R33), and no key at all (R35) count as none.
	const effective = effectiveFrontMatter(front?.value)
	// Front matter that writes one declaration twice cannot be read, and is not passed over for the comment form
	// (instruction-model/imports R5).
	if (given === undefined && own && repeatedDeclaration(own)) return undefined
	// Most files do not opt in, and reading Markdown costs far more than this look.
	if (effective ? !declaresVersion(effective) : !/<!--\s*ail\s/.test(source)) return undefined
	const { headings, comments, itemEnds, labels, paragraphs } = readBlocks(lines, front ? front.lines : 0)

	const sections: InstructionSection[] = []
	const edges: InstructionEdge[] = []
	const keys: InstructionKey[] = []
	const entries: InstructionEntry[] = []
	const problems: InstructionProblem[] = []
	let qualifiers: string[] | undefined

	// What the file's short keys stand for, read before any target, since a comment may write `depends` first.
	let shortKeys: ShortKeys = new Map()
	let declarations: InstructionDeclaration[] = []
	let declared: readonly WrittenDeclaration[] = []
	const declare = (written: WrittenDeclaration[]) => {
		declared = written
		const read = readDeclarations(written, filePath)
		shortKeys = read.keys
		declarations = read.declarations
		problems.push(...read.problems)
	}

	const addEdges = (
		items: string[],
		section: number | undefined,
		line: number,
		entry?: number,
		/** Where each item starts, when the text writes it. */
		starts: readonly (number | undefined)[] = [],
	) => {
		const at = { ...(section === undefined ? {} : { section }), ...(entry === undefined ? {} : { entry }) }
		items.forEach((item, index) => {
			const from = starts[index]
			for (const { target, written, start, end } of targetMembers(item, (name) => isUrlKey(name, shortKeys)))
				edges.push({
					kind: 'edge',
					...at,
					...(written === 'target' ? {} : { group: item }),
					...namedBy(target, filePath, shortKeys),
					line,
					...(from === undefined ? {} : { range: rangeAt(from + start, from + end) }),
				})
		})
	}

	/** What the file is laid over, lowest first: each item is an edge of the whole file too (instruction-model R67, R68). */
	const addExtends = (items: readonly LaidOverItem[], line: number) => {
		const read = laidOverTargets(items)
		for (const message of read.problems) problems.push({ code: 'invalid-extends-call', message, line })
		for (const { target, start, calls } of read.targets)
			edges.push({
				kind: 'edge',
				relation: 'extends',
				...(calls.length === 0 ? {} : { calls }),
				...namedBy(target, filePath, shortKeys),
				line: start === undefined ? line : lineAt(start),
				...(start === undefined ? {} : { range: rangeAt(start, start + target.length) }),
			})
	}
	/** Reports each target of the list that repeats a file an earlier one names, whatever calls they stand in (statement-override R270, R290). */
	const checkExtends = () => {
		const seen: InstructionEdge[] = []
		for (const edge of edges) {
			if (edge.relation === undefined) continue
			const file = ({ reference, path }: InstructionEdge) => reference ?? path
			const first = seen.find(
				(one) => file(one) === file(edge) && (one.id === edge.id || one.id === undefined || edge.id === undefined),
			)
			if (first === undefined) seen.push(edge)
			else
				problems.push({
					code: 'repeated-extends',
					message: `\`extends\` names \`${edge.target}\` after \`${first.target}\`, which is ${first.id === edge.id ? 'the same item' : 'the same file, once whole and once a section of it'}: the first place counts, so keep one`,
					line: edge.line,
				})
		}
	}

	/** The `remove` and `over` keys under each heading, whose values pair up once all of them are read. */
	const overrides = new Map<number, { key: AnnotationKey; ranges: InstructionKeyRanges; line: number }[]>()
	const unusable = (message: string, line: number, section?: number) =>
		problems.push({ code: unusableOverride, message, ...(section === undefined ? {} : { section }), line })
	/** Reads the statements each section removes, and what it removed them over (design D17). */
	const readOverrides = () => {
		for (const [section, keys] of overrides) {
			const own = sections[section] as InstructionSection
			const removes: InstructionRemoval[] = []
			for (const { key, ranges, line } of keys.filter((one) => one.key.key === 'remove'))
				key.items.forEach((item, index) => {
					const from = (ranges.itemRanges[index] as InstructionRange).start
					for (const { target, written, start, end } of targetMembers(item)) {
						const parsed = parseTarget(target)
						const address = parsed.kind === 'path' && parsed.file === '' ? parsed.address : undefined
						const names = address === undefined || address.names.length === 0 || namesSection(own, address.names)
						if (!address?.identifier || address.namespace !== undefined || !names) {
							unusable(
								`\`remove: ${target}\` names no statement of this section in the file below: write \`#\` and the bold ID, such as \`#R2\``,
								line,
								section,
							)
							continue
						}
						removes.push({
							id: address.id,
							line,
							range: rangeAt(from + start, from + end),
							written: written === 'range' ? 'range' : 'address',
						})
					}
				})
			const overs = keys
				.filter((one) => one.key.key === 'over')
				.flatMap(({ key, ranges, line }) =>
					key.items.map((item, index) => ({ item, range: ranges.itemRanges[index] as InstructionRange, line })),
				)
			const first = overs[0]
			if (first !== undefined) {
				const problem =
					removes.length === 0
						? 'an `over` under a heading says what a `remove` beside it removed, and there is none: put it on the statement written over another'
						: overs.length !== removes.length
							? `\`over\` holds ${overs.length} values for the ${removes.length} statements \`remove\` names: write one for each, in order`
							: overs.some(({ item }) => !fingerprintPattern.test(item))
								? 'a value of `over` is not the eight letters and digits a `seal` holds'
								: undefined
				if (problem !== undefined) unusable(problem, first.line, section)
				else
					for (const [index, one] of removes.entries())
						Object.assign(one, { over: overs[index]?.item, overRange: overs[index]?.range })
			}
			if (removes.length > 0) own.removes = removes
		}
	}
	/** Whether the heading ids an address gives before a statement's id name this section. */
	const namesSection = ({ idPath }: InstructionSection, names: readonly string[]) =>
		`/${idPath ?? ''}`.endsWith(`/${names.join('/')}`)

	let version: string | undefined
	let versionLine = 1
	let optIn: InstructionModel['optIn'] = 'comment'
	// The always-loaded profile (instruction-model R15, R39): an `AGENTS.md` or `CLAUDE.md` that opts in, with the comment
	// form or with the key in its frontmatter. Those base names are the files harnesses load into every session (research: E-CC-I1 for `CLAUDE.md`, E-CODEX-I1 and
	// E-CUR-I1 for `AGENTS.md`).
	const alwaysLoaded = () => /^(AGENTS|CLAUDE)\.md$/.test(normalizePath(filePath).split('/').pop() ?? '')
	/** Where an annotation sits: a section's heading, an entry (a paragraph or list item), or the whole file. */
	type Target = { section?: number; entry?: number }
	const seals: InstructionLayout['seals'][number][] = []
	// Where the text writes each key of an annotation comment.
	const written = new Map<AnnotationKey, InstructionKeyRanges>()
	const locate = (comment: Comment, annotation: Annotation) => {
		const first = lines[comment.start] as string
		const base = (offsets[comment.start] as number) + first.length - first.trimStart().length
		const range = (from: number, to: number) => rangeAt(base + from, base + to)
		annotationItemSpans(comment.text)?.forEach(({ keySpan, value, items }, index) => {
			written.set(annotation.keys[index] as AnnotationKey, {
				range: range(keySpan.start, value.end),
				valueRange: range(value.start, value.end),
				itemRanges: items.map(({ start, end }) => range(start, end)),
			})
		})
	}
	const keyOf = (annotation: AnnotationKey, target: Target, line: number) => {
		const { section, entry } = target
		const at = { ...(section === undefined ? {} : { section }), ...(entry === undefined ? {} : { entry }) }
		for (const reserved of reservedSyntax(annotation)) {
			problems.push({
				code: 'reserved-syntax',
				message: `${reserved} is reserved, and is read as plain text`,
				...(section === undefined ? {} : { section }),
				line,
			})
		}
		const ranges = written.get(annotation) as InstructionKeyRanges
		if (annotation.key === 'seal' && (entry ?? section) !== undefined)
			seals.push({
				kind: entry === undefined ? 'section' : 'entry',
				index: (entry ?? section) as number,
				range: ranges.valueRange,
			})
		if (annotation.key === 'depends')
			addEdges(
				annotation.items,
				section,
				line,
				entry,
				ranges.itemRanges.map(({ start }) => start),
			)
		else if (annotation.key === 'extends' && section === undefined && entry === undefined)
			addExtends(
				annotation.items.map((item, index) => parseLaidOverItem(item, ranges.itemRanges[index]?.start)),
				line,
			)
		else if (annotation.key === 'remove' || annotation.key === 'over') override(annotation, target, line, ranges)
		else if (annotation.key === 'id' && (section !== undefined || entry !== undefined))
			problems.push({
				code: 'removed-id-key',
				message: `the key \`id\` is no longer read: ${entry === undefined ? 'a section is named by its heading anchor or a bold ID in the heading' : 'an entry is named by a bold ID at its start'}. Run \`instruction format\` to take it out`,
				...(section === undefined ? {} : { section }),
				line,
			})
		else if (annotation.key === 'from' && entry !== undefined)
			Object.assign(entries[entry] as InstructionEntry, { from: annotation.items.join(', '), fromRanges: ranges })
		else if (annotation.key === 'from' && section !== undefined)
			Object.assign(sections[section] as InstructionSection, { from: annotation.items.join(', '), fromRanges: ranges })
		else if (annotation.key === 'seal' && entry !== undefined && (entries[entry] as InstructionEntry).id !== undefined)
			Object.assign(entries[entry] as InstructionEntry, { seal: annotation.items.join(', '), sealRanges: ranges })
		else if (annotation.key === 'seal' && entry === undefined && section !== undefined)
			Object.assign(sections[section] as InstructionSection, { seal: annotation.items.join(', '), sealRanges: ranges })
		else if (annotation.key === 'plugin' && entry === undefined && section !== undefined)
			claim(annotation.items, section, line, ranges)
		else keys.push({ key: annotation.key, values: annotation.items, ...at, line, ...ranges })
	}
	/** A `remove` or an `over` where it stands: under a heading, or an `over` on a statement (design D17). */
	const override = (
		annotation: AnnotationKey,
		{ section, entry }: Target,
		line: number,
		ranges: InstructionKeyRanges,
	) => {
		const { key, items } = annotation
		const own = entry === undefined ? undefined : (entries[entry] as InstructionEntry)
		if (own === undefined && section !== undefined) {
			overrides.set(section, [...(overrides.get(section) ?? []), { key: annotation, ranges, line }])
			return
		}
		if (own === undefined || key === 'remove')
			unusable(
				key === 'remove'
					? '`remove` has no effect here: write it under the heading of the section it takes statements out of'
					: '`over` has no effect here: write it on a statement with a bold ID, or beside a `remove`',
				line,
				section,
			)
		else if (own.id === undefined) unusable('`over` is on text with no bold ID, so it has no effect', line, section)
		else if (own.over !== undefined || items.length !== 1 || !fingerprintPattern.test(items[0] as string))
			unusable(
				`the \`over\` of \`${own.id}\` is not one value, the eight letters and digits a \`seal\` holds`,
				line,
				section,
			)
		else Object.assign(own, { over: items[0], overRanges: ranges })
	}
	// The line of each bold ID and each claim, by where it must be unique.
	const seen = new Map<string, number>()
	const parentOf = (section: number): number | undefined => {
		const level = (sections[section] as InstructionSection).level
		for (let i = section - 1; i >= 0; i--) if ((sections[i] as InstructionSection).level < level) return i
		return undefined
	}
	/** Whether `key` is taken, reporting it when it is; else it is taken from here on. */
	const taken = (key: string, id: string, line: number, section: number | undefined, what: string) => {
		const first = seen.get(key)
		if (first === undefined) {
			seen.set(key, line)
			return false
		}
		problems.push({
			code: 'duplicate-id',
			message: `the id \`${id}\` is already declared on line ${first} ${what === 'entry' ? 'in the same place, so this entry' : 'under the same parent, so this section'} does not take it`,
			...(section === undefined ? {} : { section }),
			line,
		})
		return true
	}
	// The sections whose heading leads with a bold ID, and the claim of each section a plugin claims.
	const labelled = new Set<number>()
	const claims = new Map<number, string>()
	const claimRanges = new Map<number, InstructionKeyRanges>()
	const claim = (items: string[], section: number, line: number, ranges: InstructionKeyRanges) => {
		const value = items.join(', ')
		const named = claimPattern.exec(value)
		if (!named || !alwaysLoaded()) {
			const why = named
				? 'is read only in an `AGENTS.md` or `CLAUDE.md` that opts in'
				: 'is not `<plugin>:<name>`, the plugin and its own name for the section'
			problems.push({ code: 'invalid-id', message: `the claim \`plugin: ${value}\` ${why}`, section, line })
			return
		}
		if (claims.has(section)) return
		if (taken(`claim:${value}`, value, line, section, 'section')) return
		claims.set(section, value)
		claimRanges.set(section, ranges)
	}
	/** A heading's bold leading label, the id that takes the anchor's place. */
	const declareLabel = (id: string, section: number, line: number) => {
		if (taken(`${parentOf(section) ?? ''}:${id}`, id, line, section, 'section')) return
		;(sections[section] as InstructionSection).id = id
		labelled.add(section)
	}
	const declareEntryId = (id: string, entry: number, line: number) => {
		const own = entries[entry] as InstructionEntry
		if (taken(`${own.section ?? ''}:${id}`, id, line, own.section, 'entry')) return
		own.id = id
	}

	const noted = (annotation: Annotation, comment: Comment, target: Target, where: 'file' | 'none') => {
		const line = comment.end + 1
		if (comment.trailing !== undefined) {
			problems.push({
				code: 'trailing-text',
				message: `\`${comment.trailing}\` after the annotation's end on line ${line} is not read`,
				...(target.section === undefined ? {} : { section: target.section }),
				line,
			})
		}
		if (annotation.version !== undefined && where === 'none') {
			problems.push({
				code: 'unplaced-version',
				message: `the version \`${annotation.version}\` after a heading or an entry has no effect: only the annotation before the first heading carries one`,
				...(target.section === undefined ? {} : { section: target.section }),
				line: comment.start + 1,
			})
		}
		for (const one of annotation.keys) keyOf(one, target, comment.start + 1)
	}

	const entryOf = new Map<string, number>()
	/** The range of the lines `first` to `last` (0-based, inclusive): the text of an entry, as a section's range is. */
	const linesRange = (first: number, last: number): InstructionRange => ({
		start: offsets[first] as number,
		end: offsets[last + 1] ?? source.length,
		startLine: first + 1,
		endLine: last + 1,
	})
	/**
	 * The entry a comment describes, made the first time one of its comments is read. Its range is the paragraph's lines up
	 * to its last annotation, or the whole list item (instruction-model R57).
	 */
	const entryFor = (
		anchor: Extract<Anchor, { kind: 'paragraph' | 'list-item' }>,
		section: number | undefined,
		end: number,
	) => {
		const key = `${anchor.kind}:${anchor.line}`
		const last = anchor.kind === 'list-item' ? (itemEnds.get(anchor.line) ?? end) : end
		const known = entryOf.get(key)
		if (known !== undefined) {
			const own = entries[known] as InstructionEntry
			if (last + 1 > own.range.endLine) own.range = linesRange(anchor.line, last)
			return known
		}
		entries.push({
			kind: anchor.kind,
			...(section === undefined ? {} : { section }),
			line: anchor.line + 1,
			range: linesRange(anchor.line, last),
		})
		entryOf.set(key, entries.length - 1)
		return entries.length - 1
	}
	/**
	 * Whether a comment that describes a list item is at its end: the item's last line, or only comments that describe it
	 * come after (instruction-model R58). A comment amid the item's content describes nothing.
	 */
	const atItemEnd = (comment: Comment): boolean => {
		const anchor = comment.anchor
		if (anchor?.kind !== 'list-item') return true
		if (itemEnds.get(anchor.line) === comment.end) return true
		const next = comments.find(
			(other) =>
				other.start === comment.end + 1 && other.anchor?.kind === 'list-item' && other.anchor.line === anchor.line,
		)
		return next !== undefined && atItemEnd(next)
	}

	// What each annotation comment annotates, for the layout a rewrite reads (instruction-format R1, R7).
	const coveredTexts = new Map<number, string>()
	const statementTexts = new Map<number, string>()
	const targets = new Map<Comment, InstructionLayoutTarget>()
	const firstHeading = headings[0]?.line ?? lines.length
	// What each comment reads to, and whether it is the file annotation: a comment before the first heading, other than
	// one that describes a paragraph or list item before it and carries no version (instruction-model R51, UC9.5).
	const read = comments.flatMap((comment) => {
		const annotation = parseAnnotation(comment.text)
		if (!annotation) return []
		locate(comment, annotation)
		const describesEntry = comment.anchor !== undefined && comment.anchor.kind !== 'heading'
		const file = comment.end < firstHeading && (!describesEntry || annotation.version !== undefined)
		return [{ comment, annotation, file }]
	})
	// The comment that opts the file in, the one that declares short keys (instruction-model K18): the first version counts.
	const optInComment = effective
		? undefined
		: read.find(({ file, annotation }) => file && annotation.version !== undefined)?.comment
	// A part of a tagged comment the reader could not read is left out, and its keys are kept: the file warns of it (R7).
	for (const { comment, annotation } of read) {
		// One of the opt-in comment that declares a short key is a declaration, and a problem of its own.
		const malformed = annotation.malformed?.filter((part) => comment !== optInComment || !declaresShortKey(part))
		if (malformed?.length)
			problems.push({
				code: 'malformed-annotation',
				message: `the annotation on line ${comment.start + 1} has ${malformed.length === 1 ? 'a part' : 'parts'} that cannot be read, ${malformed.map((part) => `\`${part}\``).join(', ')}, so ${malformed.length === 1 ? 'it is' : 'they are'} left out and the other keys are kept: a \`;\` separates keys, and an item cannot hold \`;\` (quoting is reserved)`,
				line: comment.start + 1,
			})
	}
	// A tagged comment with no part the reader can read is no annotation, so the file warns of it: nothing tagged is lost
	// without a trace (the design's Leniency).
	for (const comment of comments) {
		const parts = unreadableParts(comment.text)
		if (parts === undefined) continue
		problems.push({
			code: 'unreadable-annotation',
			message: `the annotation on line ${comment.start + 1} has nothing that can be read, ${parts.map((part) => `\`${part}\``).join(', ')}, so it is left out: a part is \`key: value\`, and a key is a name or \`<tool>.<key>\``,
			line: comment.start + 1,
		})
	}
	if (front && effective) {
		const meta = (effective.metadata as Record<string, unknown> | undefined) ?? {}
		// a `metadata.ail` that is a map or a list holds no version at all, so the file does not opt in (as before)
		const ail = typeof meta.ail === 'object' && meta.ail !== null ? undefined : meta.ail
		if (ail !== undefined) version = writtenVersion(ail)
		optIn = 'frontmatter'
		const writtenAil = frontMatterAil(source)
		if (writtenAil?.versionKey !== undefined) versionLine = lineAt(writtenAil.versionKey.start)
		// Only a string names a version this reader knows. Any other `metadata.ail` (`"2.0"`, the number `0.1`, empty, `null`)
		// is reported, and the model carries the version as written, so no caller reads the file as a known one without a word.
		if (ail !== undefined && !isKnownVersion(ail))
			problems.push({
				code: 'unknown-version',
				message: unknownVersion('`metadata.ail`', ail, `\`${optInKey}\` (quoted, as a string)`),
				line: versionLine,
			})
		// The file opted in through front matter, so a tagged comment before the first heading follows no heading and
		// describes nothing: it is skipped and the check warns of it (instruction-model R43, instruction-check R21).
		for (const { comment } of read.filter((item) => item.file))
			problems.push({
				code: 'unplaced-annotation',
				message: `the annotation on line ${comment.start + 1} comes before the first heading of a file that opts in through its front matter, so it describes nothing and is not read: the file's version and edges go in \`metadata.ail\` and \`metadata.ail.depends\``,
				line: comment.start + 1,
			})
		for (const { key, values, keySpan, valueSpan, itemSpans } of frontMatterToolKeys(meta, source))
			keys.push({
				key,
				values,
				line: keySpan === undefined ? 1 : lineAt(keySpan.start),
				...(keySpan === undefined || valueSpan === undefined
					? {}
					: {
							range: rangeAt(keySpan.start, valueSpan.end),
							valueRange: rangeAt(valueSpan.start, valueSpan.end),
							itemRanges: itemSpans.map(({ start, end }) => rangeAt(start, end)),
						}),
			})
		const implementsLine = front.raw.split('\n').findIndex((line) => /^(["']?)implements\1\s*:/.test(line)) + 2
		declare(
			[
				...frontMatterDeclarations(meta, writtenAil?.declarations ?? [], lineAt),
				...referenceImplements(effective, Math.max(1, implementsLine)),
			].sort((a, b) => a.line - b.line),
		)
		if (meta[qualifiersKey] !== undefined) {
			const read = declaredQualifiers(meta[qualifiersKey])
			qualifiers = read.names
			if (read.invalid.length > 0)
				problems.push({
					code: 'invalid-qualifiers',
					message: `\`${qualifiersKey}\` declares ${read.invalid.map((name) => `\`${name}\``).join(', ')}: each slot is named \`<tool>.<key>\`, such as \`sdd.grade\`, once`,
					line: Math.max(1, front.raw.split('\n').findIndex((line) => /^\s+ail\.qualifiers\s*:/.test(line)) + 2),
				})
		}
		const depends = meta['ail.depends']
		const at = Math.max(1, front.raw.split('\n').findIndex((line) => /^\s+ail\.depends\s*:/.test(line)) + 2)
		const items =
			typeof depends === 'string'
				? splitItems(depends)
				: Array.isArray(depends)
					? depends.filter((item): item is string => typeof item === 'string').map((item) => item.trim())
					: []
		// Where the text writes each item, when it writes it as YAML reads it.
		const spans = [...(writtenAil?.depends ?? [])]
		const starts = items.map((item) => {
			const span = item === '' ? undefined : spans.shift()
			return span?.text === item ? span.start : undefined
		})
		addEdges(items, undefined, at, undefined, starts)
		if (meta['ail.extends'] !== undefined) {
			const line = Math.max(1, front.raw.split('\n').findIndex((one) => /^\s+(["']?)ail\.extends\1\s*:/.test(one)) + 2)
			const over = laidOverValue(meta['ail.extends'])
			const text = writtenLaidOver(source)
			// The text gives each item's place, when it writes the list as YAML reads it.
			const words = (one: readonly LaidOverItem[]) =>
				JSON.stringify(laidOverTargets(one).targets.map(({ target }) => target))
			addExtends(words(over) === words(text) ? text : over, line)
		}
	} else {
		if (optInComment) declare(commentDeclarations(optInComment.text, optInComment.start + 1))
		for (const { comment, annotation } of read.filter((item) => item.file)) {
			// The first version opts the file in, and it is held to the versions this reader knows, as `metadata.ail` is.
			if (version === undefined && annotation.version !== undefined) {
				version = annotation.version
				versionLine = comment.start + 1
				if (!isKnownVersion(version))
					problems.push({
						code: 'unknown-version',
						message: unknownVersion('the version of the opt-in comment', version, `\`${optInMarker}\``),
						line: versionLine,
					})
			}
			if (comment === optInComment) {
				for (const key of toolKeysOf(annotation))
					problems.push({
						code: 'misplaced-tool-key',
						message: `the key \`${key}\` in the opt-in comment is a tool's: write it in a comment of its own, such as \`<!-- ail ${key}: ... -->\``,
						line: comment.start + 1,
					})
				const keys = annotation.keys.filter(({ key }) => !declaresShortKey(key))
				noted({ ...annotation, keys }, comment, {}, 'file')
			} else noted(annotation, comment, {}, 'file')
			targets.set(comment, { kind: 'file' })
		}
	}
	if (version === undefined) return undefined
	checkExtends()

	/**
	 * Gives each empty `ail` comment the declaration it sits on, so that a writer puts its key there rather than in a
	 * second comment. It declares nothing: it makes no entry, and widens no range.
	 */
	function targetEmptyComments() {
		for (const comment of comments) {
			if (!isEmptyAnnotation(comment.text) || !atItemEnd(comment)) continue
			const { anchor } = comment
			let target: InstructionLayoutTarget | undefined
			if (anchor === undefined) {
				// Before the first heading it belongs to the file, when the file opts in with a comment.
				if (comment.end < firstHeading && !effective) target = { kind: 'file' }
			} else if (anchor.kind === 'heading') target = { kind: 'section', section: anchor.index }
			else {
				const entry = entryOf.get(`${anchor.kind}:${anchor.line}`)
				if (entry !== undefined) target = { kind: 'entry', entry }
				else if (comment.end < firstHeading && !effective) target = { kind: 'file' }
			}
			if (!target) continue
			targets.set(comment, target)
			annotationOf.set(comment, { keys: [] })
		}
	}

	/** At most one `ail` comment for each block (design D16). */
	function checkComments() {
		const blocks = new Map<string, { line: number; annotation: Annotation; section: number | undefined }[]>()
		for (const comment of comments) {
			const annotation = annotationOf.get(comment)
			const target = targets.get(comment)
			if (!annotation || !target) continue
			// The opt-in comment takes no tool's key, so the file's tools have a comment of their own.
			const ofTools = annotation.version === undefined && annotation.keys.some(({ key }) => key.includes('.'))
			const key =
				target.kind === 'file'
					? ofTools
						? 'tool'
						: 'file'
					: target.kind === 'section'
						? `section:${target.section}`
						: `entry:${target.entry}`
			const section = target.kind === 'section' ? target.section : undefined
			blocks.set(key, [...(blocks.get(key) ?? []), { line: comment.start + 1, annotation, section }])
		}
		for (const block of blocks.values()) {
			const [first, second] = block
			if (!first) continue
			const at = first.section === undefined ? {} : { section: first.section }
			const values = new Map<string, Set<string>>()
			const add = (name: string, value: string) => values.set(name, (values.get(name) ?? new Set()).add(value))
			for (const { annotation } of block) {
				if (annotation.version !== undefined) add('version', annotation.version)
				for (const { key, items } of annotation.keys)
					if (key === 'from' || key === 'seal' || key === 'plugin') add(key, items.join(', '))
			}
			for (const [name, held] of values)
				if (held.size > 1)
					problems.push({
						code: 'conflicting-annotation',
						message: `\`${name}\` is given as ${[...held].map((one) => `\`${one}\``).join(' and ')} on the same block, so keep one`,
						...at,
						line: second?.line ?? first.line,
					})
			if (second)
				problems.push({
					code: 'multiple-comments',
					message: `the block has a comment on line ${first.line} and another on line ${second.line}: a block has one \`ail\` comment, and \`instruction format\` merges them`,
					...at,
					line: second.line,
				})
		}
	}

	/** Reads the states where they are written, and checks each against its records (design D14). */
	function readStates() {
		const stateLines = new Set<number>()
		/** Lines under a heading that hold a qualified mark, which is reported once. */
		const refusedLines = new Set<number>()
		/** Where the word of a state sits on line `line`, in the parentheses that open at `at` of it. */
		const stateRange = (line: number, at: number, state: string): InstructionRange => {
			const start = (offsets[line] as number) + at + 1
			return { start, end: start + state.length, startLine: line + 1, endLine: line + 1 }
		}
		headings.forEach((heading, index) => {
			const inHeading = statementMarkOf(heading.text)
			// Qualifiers beside the word make a mark only in a file that declares them; elsewhere the parentheses are a title's.
			if (inHeading?.state !== undefined && (inHeading.slots.length === 0 || qualifiers !== undefined))
				problems.push({
					code: 'state-in-heading',
					message: `the state \`${inHeading.state}\` in the heading does not count, since a change of state would change the heading's link: write \`(${inHeading.state})\` alone on its own line under the heading, with a blank line after it`,
					section: index,
					line: heading.line + 1,
				})
			const run = readHeadingRun(lines, heading.last + 1)
			let at = run.end
			while (at < lines.length && (lines[at] as string).trim() === '') at++
			const state = stateLinePattern.exec(lines[at] ?? '')?.[1] as InstructionSection['state']
			if (state === undefined) {
				if (qualifiers !== undefined && qualifiedLinePattern.test(lines[at] ?? '')) {
					refusedLines.add(at)
					problems.push({
						code: 'section-qualifier',
						message: `\`${(lines[at] as string).trim()}\` does not count, since a section's state takes no qualifiers: write the state alone, and the qualifiers on statements`,
						section: index,
						line: at + 1,
					})
				}
				return
			}
			stateLines.add(at)
			const next = (lines[at + 1] ?? '').trim()
			if (next !== '' && !/^(#{1,6}(\s|$)|<!--)/.test(next)) {
				problems.push({
					code: 'joined-state',
					message: `the state \`(${state})\` does not count, since text follows on the next line and a formatter may join the two: leave a blank line after it`,
					section: index,
					line: at + 1,
				})
				return
			}
			if ((sections[index] as InstructionSection).id === undefined) {
				problems.push({
					code: 'state-without-id',
					message: `the state \`(${state})\` is under a heading with no id: a heading with no letter in it needs a bold ID, such as \`**S1**\``,
					section: index,
					line: at + 1,
				})
				return
			}
			;(sections[index] as InstructionSection).state = state
			;(sections[index] as InstructionSection).stateRange = stateRange(at, (lines[at] as string).indexOf('('), state)
		})

		const sectionAt = (line: number) => headings.filter((heading) => heading.line < line).length - 1
		const textAt = (line: number, kind: 'paragraph' | 'list-item') =>
			kind === 'list-item'
				? (lines[line] as string).replace(listMarkerPattern, '')
				: (lines[line] as string).trimStart()
		entries.forEach((entry) => {
			if (entry.id === undefined) return
			const first = entry.line - 1
			// A mark with qualifiers may be wrapped, so the statement's later lines are read with its first.
			const text = [textAt(first, entry.kind), ...lines.slice(entry.line, entry.range.endLine)].join('\n')
			const mark = statementMarkOf(text)
			if (mark === undefined) return
			if (mark.state !== undefined) {
				entry.state = mark.state
				const lead = (lines[first] as string).length - textAt(first, entry.kind).length
				entry.stateRange = stateRange(first, lead + mark.at, mark.state)
			}
			const named = namedQualifiers(mark, qualifiers ?? [])
			if (Object.keys(named.qualifiers).length > 0) entry.qualifiers = named.qualifiers
			if (named.undeclared.length > 0)
				problems.push({
					code: 'undeclared-qualifier',
					message: `\`${entry.id}\` has ${named.undeclared.map((value) => `\`${value}\``).join(', ')} in a slot that \`metadata.${qualifiersKey}\` does not declare: declare the slot, such as \`${qualifiersKey}: sdd.grade\`, or move the words out of the parentheses`,
					...(entry.section === undefined ? {} : { section: entry.section }),
					line: entry.line,
				})
		})
		const blocks = [
			...[...paragraphs.keys()].map((line) => ({ line, kind: 'paragraph' as const })),
			...[...itemEnds.keys()].map((line) => ({ line, kind: 'list-item' as const })),
		]
		for (const { line, kind } of blocks) {
			if (stateLines.has(line) || refusedLines.has(line)) continue
			const text = textAt(line, kind)
			const state =
				leadingStatePattern.exec(text)?.[1] ??
				(qualifiers === undefined ? undefined : leadingQualifiedPattern.exec(text)?.[0].slice(1, -1))
			if (state === undefined) continue
			const section = sectionAt(line)
			problems.push({
				code: 'state-without-id',
				message: `the state \`(${state})\` is on text with no id: write it after a bold ID, such as \`**R1** (${state})\`, or alone on the line under a heading`,
				...(section < 0 ? {} : { section }),
				line: line + 1,
			})
		}

		const stated = (index: number | undefined): boolean => {
			for (let at = index; at !== undefined; at = parentOf(at))
				if ((sections[at] as InstructionSection).state !== undefined) return true
			return false
		}
		const records = (
			one: InstructionSection | InstructionEntry,
			name: string,
			section: number | undefined,
			line: number,
		) => {
			const { state } = one
			if (state === undefined || one.from !== undefined) return
			const at = section === undefined ? {} : { section }
			if (sourcedStates.includes(state))
				problems.push({
					code: 'missing-source',
					message: `${name} is \`${state}\` and names no source: add \`from\`, such as \`<!-- ail from: package.json -->\``,
					...at,
					line,
				})
			else if (settledStates.includes(state))
				problems.push({
					code: 'unrecorded-source',
					message: `${name} is \`${state}\` with no \`from\` that says who gave it: add one, such as \`<!-- ail from: owner 2026-12-23 -->\``,
					...at,
					line,
				})
		}
		const missing = (name: string, section: number | undefined, line: number) =>
			problems.push({
				code: 'missing-state',
				message: `${name} has a bold ID under a section with a state, so it needs a state of its own`,
				...(section === undefined ? {} : { section }),
				line,
			})
		sections.forEach((section, index) => {
			const line = section.range.startLine
			const name = `the section \`${section.heading}\``
			if (labelled.has(index) && section.state === undefined && stated(parentOf(index))) missing(name, index, line)
			records(section, name, index, line)
			if (section.state === undefined || !settledStates.includes(section.state)) return
			const text = sealedText(index)
			coveredTexts.set(index, text)
			const sealed = fingerprint(text)
			section.covered = sealed
			if (section.seal === undefined)
				problems.push({
					code: 'unsealed-section',
					message: `${name} is \`${section.state}\` with no \`seal\`, so a change to its text goes unseen: once the owner confirms the text, write one with \`instruction seal\``,
					section: index,
					line,
				})
			else if (section.seal !== sealed)
				problems.push({
					code: 'broken-seal',
					message: `the text ${name} covers changed since it was marked \`${section.state}\`: the owner confirms it again, or the new text gets its own bold ID and state`,
					section: index,
					line,
				})
		})
		entries.forEach((entry, index) => {
			if (entry.id === undefined) return
			const name = `\`${entry.id}\``
			if (entry.state === undefined && stated(entry.section)) missing(name, entry.section, entry.line)
			records(entry, name, entry.section, entry.line)
			const words = statementText(entry)
			const text = qualifiers === undefined ? words : sealedMarkWords(words, qualifiers)
			statementTexts.set(index, text)
			if (entry.seal === undefined) return
			const held = toolKeys(index)
			const names = sealedNames(entry.seal)
			// The value the seal should hold now, with the names it writes, so that one comparison says whether it holds.
			entry.covered = sealValue(text, names, held)
			if (names.length) entry.sealedKeys = names.filter(isToolKeyName).map(sealedKey)
			if (entry.seal === entry.covered) return
			const broken = brokenKeys(entry.seal, text, held)
			const listed = (all: readonly string[]) => all.map((one) => `\`${one}\``).join(', ')
			// In a file with slots, a value or a slot's name may be what changed, even when the statement holds none now.
			const covered = qualifiers === undefined ? 'the state or the words' : 'the state, the qualifiers, or the words'
			const what =
				broken && 'removed' in broken
					? `${listed(broken.removed)}, which the seal of ${name} covers, is not on it`
					: broken
						? `the seal of ${name} covered ${listed(broken.unnamed)} and no longer names it`
						: names.length
							? `${covered} of ${name}, or a key its seal covers (${listed(names)}), changed since its seal was written`
							: `${covered} of ${name} changed since its seal was written`
			// The state it was sealed in is not recorded, so the message claims nothing about it.
			const next =
				entry.state !== undefined && settledStates.includes(entry.state)
					? `it is \`${entry.state}\` now, so the owner confirms it before it is sealed again`
					: 'the seal records what was last written, so write it again once the change is checked'
			problems.push({
				code: 'broken-seal',
				message: `${what}: ${next}, with \`instruction seal\``,
				...(entry.section === undefined ? {} : { section: entry.section }),
				line: entry.line,
			})
		})

		/** The tool keys written on a statement, each with its items. */
		function toolKeys(index: number): HeldToolKeys {
			const held = new Map<string, string[]>()
			for (const { key, values, entry } of keys)
				if (entry === index && isToolKeyName(key)) held.set(key, [...(held.get(key) ?? []), ...values])
			return held
		}

		/**
		 * What a statement's seal covers: its state, any qualifiers, and its words, without its list marker and bold ID, so that a renumbered id
		 * keeps the seal, without comments and blank lines, and without a nested statement, which stands for itself. Lines
		 * are joined by a space, so that wrapping them anew keeps the seal; a fenced code block keeps its line breaks.
		 */
		function statementText(entry: InstructionEntry): string {
			const first = entry.range.startLine - 1
			const skipped = new Set<number>()
			const skip = (from: number, to: number) => {
				for (let line = from; line <= to; line++) skipped.add(line)
			}
			for (const comment of comments) skip(comment.start, comment.end)
			for (const other of entries)
				if (other.id !== undefined && other !== entry && other.range.startLine > entry.range.startLine)
					skip(other.range.startLine - 1, other.range.endLine - 1)
			const kept = lines
				.slice(first, entry.range.endLine)
				.flatMap((text, at) => {
					if (skipped.has(first + at)) return []
					const own = at === 0 ? textAt(first, entry.kind).replace(leadingLabelPattern, '') : text
					return [own.trim().replace(/\s+/g, ' ')]
				})
				.filter((text) => text !== '')
			let words = ''
			let fence: string | undefined
			let closed = false
			for (const line of kept) {
				// A fence may open behind a list marker or a quote mark, and then its lines carry the quote mark too.
				const code = line.replace(containerMarksPattern, '')
				const mark = /^(?:`{3,}|~{3,})/.exec(code)?.[0]
				const broken = fence !== undefined || mark !== undefined || closed
				words += `${words === '' ? '' : broken ? '\n' : ' '}${line}`
				closed = fence !== undefined && code === mark && code.startsWith(fence)
				if (closed) fence = undefined
				else fence ??= mark
			}
			return words
		}

		/**
		 * What a section's state covers: its title and the text with no bold ID, through plain subsections, without marks,
		 * hidden comments, and blank lines.
		 */
		function sealedText(index: number): string {
			const section = sections[index] as InstructionSection
			const skipped = new Set<number>(stateLines)
			const skip = (from: number, to: number) => {
				for (let line = from; line <= to; line++) skipped.add(line)
			}
			let end = index + 1
			while (end < sections.length && (sections[end] as InstructionSection).level > section.level) end++
			for (let at = index + 1; at < end; at++) {
				const sub = sections[at] as InstructionSection
				if (labelled.has(at) || sub.state !== undefined) {
					const reach = sectionReach(sections, at)
					skip(reach.startLine - 1, reach.endLine - 1)
				}
			}
			for (const entry of entries) if (entry.id !== undefined) skip(entry.range.startLine - 1, entry.range.endLine - 1)
			for (const comment of comments) skip(comment.start, comment.end)
			const reach = sectionReach(sections, index)
			return lines
				.slice(reach.startLine - 1, reach.endLine)
				.flatMap((text, at) => (skipped.has(reach.startLine - 1 + at) ? [] : [text.trim().replace(/\s+/g, ' ')]))
				.filter((text) => text !== '')
				.join('\n')
		}
	}

	// A managed region at the end of the file belongs to no section in the always-loaded profile: the last section
	// ends before it, and an `info` problem names it so nothing is dropped silently (instruction-model R40).
	const region = alwaysLoaded() ? trailingRegions(headings, comments, lines) : undefined
	for (const one of region?.regions ?? [])
		problems.push({
			code: 'excluded-region',
			message: `the region \`${one.name}:begin\` to \`${one.name}:end\` at the end of the file is part of no section, so a section before it ends where it begins`,
			line: one.line + 1,
		})

	headings.forEach((heading, index) => {
		const total = source.endsWith('\n') ? lines.length - 1 : lines.length
		const next = headings[index + 1]?.line ?? region?.start ?? total
		const anchor = headingAnchor(heading.plain)
		sections.push({
			heading: heading.text,
			level: heading.level,
			...(anchor === undefined ? {} : { id: anchor }),
			range: {
				start: offsets[heading.line] as number,
				end: next >= total ? source.length : (offsets[next] as number),
				startLine: heading.line + 1,
				endLine: next,
			},
		})
	})
	// The annotations of the headings and of the entries, in the order of the file, so that an id declared first is the
	// one a later one of the same parent repeats (instruction-model R5, R56, R46).
	// The list items that declare their id by a bold label join the annotations in file order, so an owner's id is declared
	// before an entry under it reads it (instruction-model R49).
	// A heading of any level declares its id by its bold leading label (instruction-model headings R1, R2, R3): `**UC18**` in
	// `### **UC18** (induced) — title` declares `UC18`, while a bare or backticked label declares nothing.
	const headingLabels = headings.flatMap((heading, index) => {
		const label = boldIdentifierPattern.exec(heading.text)?.[1]
		return label === undefined ? [] : [{ line: heading.line, index, label }]
	})
	const paragraphLabels = [...paragraphs.keys()].flatMap((line) => {
		const label = boldIdentifierPattern.exec((lines[line] as string).trimStart())?.[1]
		return label === undefined ? [] : [{ line, label, kind: 'paragraph' as const }]
	})
	const events = [
		...read.filter((item) => !item.file).map((item) => ({ line: item.comment.start, item })),
		...[...labels.map((label) => ({ ...label, kind: 'list-item' as const })), ...paragraphLabels].map((label) => ({
			line: label.line,
			label,
		})),
		...headingLabels.map((heading) => ({ line: heading.line, heading })),
	].sort((a, b) => a.line - b.line)
	for (const event of events) {
		if ('heading' in event) {
			declareLabel(event.heading.label, event.heading.index, event.heading.line + 1)
			continue
		}
		if ('label' in event) {
			const { label } = event
			const at = headings.filter((heading) => heading.line < label.line).length - 1
			const section = at < 0 ? undefined : at
			const entry = entryFor({ kind: label.kind, line: label.line }, section, paragraphs.get(label.line) ?? label.line)
			declareEntryId(label.label, entry, label.line + 1)
			continue
		}
		const { comment, annotation } = event.item
		const anchor = comment.anchor
		const section = headings.filter((heading) => heading.line < comment.start).length - 1
		if (!anchor || !atItemEnd(comment)) {
			// a tagged comment that follows nothing it can describe is skipped, and the check warns of it (R43)
			problems.push({
				code: 'unplaced-annotation',
				message: `the annotation on line ${comment.start + 1} follows nothing it can describe, so it is not read: an annotation goes on the first non-blank line after a heading, right after a paragraph, or on a list item's own indented line at its end`,
				...(section < 0 ? {} : { section }),
				line: comment.start + 1,
			})
			continue
		}
		if (anchor.kind === 'heading') {
			noted(annotation, comment, { section: anchor.index }, 'none')
			targets.set(comment, { kind: 'section', section: anchor.index })
		} else {
			const at = section < 0 ? undefined : section
			const entry = entryFor(anchor, at, comment.end)
			noted(annotation, comment, { ...(at === undefined ? {} : { section: at }), entry }, 'none')
			targets.set(comment, { kind: 'entry', entry })
		}
	}

	// The paths of each section and entry: `idPath` starts anew at a plugin's claim, and the anchors do not.
	const anchors: string[] = []
	// The id path a section passes down: its own, or the nearest above when its heading gives it none.
	const paths: (string | undefined)[] = []
	sections.forEach((section, index) => {
		const parent = parentOf(index)
		const above = parent === undefined ? undefined : paths[parent]
		const claimed = claims.get(index)
		const own = section.id
		const chain = parent === undefined ? '' : (anchors[parent] ?? '')
		anchors[index] = own === undefined ? chain : chain === '' ? own : `${chain}/${own}`
		if (claimed !== undefined) {
			const { 1: namespace = '', 2: path = '' } = claimPattern.exec(claimed) ?? []
			section.namespace = namespace
			section.id = path.slice(path.lastIndexOf('/') + 1)
			section.idPath = claimed
			section.pluginRanges = claimRanges.get(index) as InstructionKeyRanges
		} else if (own !== undefined) section.idPath = above === undefined ? own : `${above}/${own}`
		paths[index] = section.idPath ?? above
		if (own !== undefined && section.idPath !== anchors[index]) section.anchorPath = anchors[index] as string
	})
	for (const entry of entries) {
		if (entry.id === undefined) continue
		const above = entry.section === undefined ? undefined : paths[entry.section]
		entry.idPath = above === undefined ? entry.id : `${above}/${entry.id}`
		const anchored = entry.section === undefined ? undefined : anchors[entry.section]
		if (anchored && anchored !== above) entry.anchorPath = `${anchored}/${entry.id}`
	}

	readOverrides()

	// The units: an anchor alone makes none, so a file's sections are told apart only where the author said to.
	for (const index of [...labelled, ...claims.keys()]) (sections[index] as InstructionSection).unit = true
	const matchOwn = addressMatcher({ sections, entries })
	for (const edge of edges) {
		if (edge.id === undefined || edge.reference !== undefined || edge.path !== filePath) continue
		const match = matchOwn(edge.id)
		if (match.status === 'found' && match.kind === 'section') (sections[match.index] as InstructionSection).unit = true
	}
	const unitName = (index: number | undefined): string | undefined => {
		for (let at = index; at !== undefined; at = parentOf(at)) {
			const section = sections[at] as InstructionSection
			if (section.unit) return section.name
		}
		return undefined
	}
	const nameUnder = (index: number | undefined, id: string) => {
		const above = unitName(index)
		return above === undefined ? id : `${above}/${id}`
	}
	sections.forEach((section, index) => {
		if (section.unit && section.id !== undefined)
			section.name = claims.get(index) ?? nameUnder(parentOf(index), section.id)
	})
	for (const entry of entries) if (entry.id !== undefined) entry.name = nameUnder(entry.section, entry.id)
	// Two units that would share a name are told apart by their whole paths.
	const named = [...sections, ...entries].filter((one) => one.name !== undefined)
	const counts = new Map<string, number>()
	for (const { name } of named) counts.set(name as string, (counts.get(name as string) ?? 0) + 1)
	for (const one of named) if ((counts.get(one.name as string) as number) > 1) one.name = one.idPath as string

	const annotationOf = new Map<Comment, Annotation>(read.map((item) => [item.comment, item.annotation]))
	targetEmptyComments()
	checkComments()
	readStates()

	const total = source.endsWith('\n') ? lines.length - 1 : lines.length
	const bodyLine = front ? front.lines : 0
	const bodyStart = front ? (offsets[bodyLine] ?? source.length) : 0
	const preambleEnd = headings[0] ? (offsets[headings[0].line] as number) : source.length
	const preamble: InstructionRange | undefined =
		bodyStart < preambleEnd
			? { start: bodyStart, end: preambleEnd, startLine: bodyLine + 1, endLine: headings[0] ? headings[0].line : total }
			: undefined
	const owned = ownedRanges(sections, preamble)
	const parsedVersion = parseVersion(version)
	// A region at the end of the file is another tool's text (R40), so its mentions are not this file's.
	const found = readMentions(source, bodyStart, region ? (offsets[region.start] as number) : source.length, (name) =>
		isUrlKey(name, shortKeys),
	)
	const sectionAt = (line: number) => {
		const section = headings.filter((heading) => heading.line < line).length - 1
		return section < 0 ? {} : { section }
	}
	const mentions = found.mentions.map(({ target, group, start, end }): InstructionMention => {
		const line = lineAt(start)
		// The innermost entry around it: a nested list item starts after the one that holds it.
		const around = entries.flatMap((one, entry) =>
			one.range.start <= start && end <= one.range.end ? [{ entry, start: one.range.start }] : [],
		)
		const inner = around.sort((a, b) => b.start - a.start)[0]
		return {
			kind: 'mention',
			...sectionAt(line),
			...(inner === undefined ? {} : { entry: inner.entry }),
			...(group === undefined ? {} : { group }),
			...namedBy(target, filePath, shortKeys),
			line,
			range: rangeAt(start, end),
		}
	})
	for (const { text, start } of found.hidden) {
		const line = lineAt(start)
		problems.push({
			code: 'hidden-mention',
			message: `\`${text}\` reads as a mention, but Markdown reads it as a link because of the text right after it, so it is not checked: put a space after \`]\`, or move it from the start of the line`,
			...sectionAt(line),
			line,
		})
	}
	const model = resolveInstructionEdges({
		path: filePath,
		version,
		...(parsedVersion === undefined ? {} : { parsedVersion }),
		optIn,
		sections,
		edges,
		...(declarations.length > 0 ? { declarations } : {}),
		keys,
		...(qualifiers === undefined ? {} : { qualifiers }),
		...(entries.length > 0 ? { entries } : {}),
		...(mentions.length > 0 ? { mentions } : {}),
		problems,
		owned,
		...(region ? { trailingRegion: { start: offsets[region.start] as number, startLine: region.start + 1 } } : {}),
	})
	const layout = (): InstructionLayout => ({
		lines,
		body: bodyLine,
		headings: headings.map(({ line, last }) => ({ line, last })),
		declared,
		covered: coveredTexts,
		coveredStatements: statementTexts,
		seals,
		comments: comments.map((comment) => {
			const annotation = annotationOf.get(comment)
			const target = targets.get(comment)
			const anchor = comment.anchor
			return {
				start: comment.start,
				end: comment.end,
				text: comment.text,
				...(comment.trailing === undefined ? {} : { trailing: comment.trailing }),
				...(annotation ? { annotation } : {}),
				...(anchor === undefined
					? {}
					: {
							anchor:
								anchor.kind === 'heading'
									? {
											kind: 'heading' as const,
											line: (headings[anchor.index] as Heading).line,
											last: (headings[anchor.index] as Heading).last,
										}
									: anchor,
						}),
				...(target ? { target } : {}),
			}
		}),
	})
	return { model, layout }
}
