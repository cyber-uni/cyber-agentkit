import { parse } from 'yaml'
import { type Annotation, parseAnnotation, renderAnnotation } from '../instruction-language/annotations.js'
import { readHeadingRun } from '../instruction-language/heading-annotation-run.js'
import { isRecord } from '../plugins/json-file.js'
import type { WarnFn } from './reference-codes.js'

/**
 * How a contribution applies over what is below it. `replace` puts it in place of everything below;
 * `patch` keeps what is below and puts each section's text in place of the text it matches;
 * `combine` keeps what is below and adds each section's text after the text it matches; `remove`
 * drops what is below.
 */
export type MergeOperation = 'replace' | 'patch' | 'combine' | 'remove'

export const mergeOperations: readonly MergeOperation[] = ['replace', 'patch', 'combine', 'remove']

export function isMergeOperation(value: unknown): value is MergeOperation {
	return mergeOperations.includes(value as MergeOperation)
}

export type ParsedDocument = { metadata: Record<string, unknown>; body: string }

export const frontmatterPattern: RegExp = /^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/

/** Frontmatter that is not a YAML mapping is dropped with a warning, never passed off as body text. */
export function parseDocument(raw: string, warn: WarnFn): ParsedDocument {
	const match = frontmatterPattern.exec(raw)
	if (!match) return { metadata: {}, body: raw }
	const body = raw.slice(match[0].length)
	try {
		const value: unknown = parse(match[1] as string)
		if (value === null || value === undefined) return { metadata: {}, body }
		if (isRecord(value)) return { metadata: value, body }
	} catch {}
	warn('frontmatter-invalid', 'frontmatter is not a YAML mapping; it is ignored')
	return { metadata: {}, body }
}

/** The contribution's own `merge`; `undefined` when it writes none. An unknown or version 1 value reads as `patch`. */
export function readMergeOperation(metadata: Record<string, unknown>, warn: WarnFn): MergeOperation | undefined {
	const value = metadata['merge']
	if (value === undefined) return undefined
	if (isMergeOperation(value)) return value
	// A version 1 value warns as a legacy form where the file is read (R119).
	if (value === 'merge-sections' || value === 'first-wins') return 'patch'
	warn('merge-unknown', `unknown merge "${String(value)}"; read as patch`)
	return 'patch'
}

/** Whether a body holds anything but blank lines and merge markers. */
export function hasBody(body: string): boolean {
	return stripMergeMarkers(body).trim().length > 0
}

/**
 * A merge marker: `<!-- merge: ... -->` alone on its line, indented by at most three spaces. One indented four spaces or
 * more, or by a tab, is text, as an indented code block (R185, R187): it applies nothing and stays where it is.
 */
const markerPattern = /^ {0,3}<!--\s*merge:\s*(?:([\w-]+)\s*)?-->\s*$/

/** The `id` key (an annotation key, not the id's value) of an annotation comment, when it writes one. */
const idKeyOf = (line: string) => parseAnnotation(line)?.keys.find(({ key }) => key === 'id')

/**
 * The annotation comments of a section a layer changes, over the ones below (R173, R180): an upper layer that writes
 * any annotation replaces the lower set, except the lower `id`, which stays unless the upper layer writes its own; it
 * is carried alone, without the lower keys that share its line. An upper layer that writes none keeps the lower set.
 * `renderComposed` writes the result as one comment (`canonicalNotes`).
 */
function mergeNotes(below: readonly string[], own: readonly string[]): string[] {
	if (!own.length) return [...below]
	if (own.some((line) => idKeyOf(line) !== undefined)) return [...own]
	const id = below.map(idKeyOf).find((key) => key !== undefined)
	return id ? [renderAnnotation([{ keys: [id] }]), ...own] : [...own]
}

/**
 * A section's annotation comments as the one `ail` comment format writes for them (R171, R180; instruction-format R1,
 * R5): `id` first, then `depends`, then the other keys as written. Each line is one a heading's run reads as an
 * annotation, so each parses.
 */
function canonicalNotes(notes: readonly string[]): string[] {
	const annotations = notes.flatMap((line): Annotation[] => {
		const annotation = parseAnnotation(line)
		return annotation ? [annotation] : []
	})
	return annotations.length ? [renderAnnotation(annotations)] : []
}

const isBlank = (char: string | undefined) => char === ' ' || char === '\t'

/**
 * An ATX heading: up to three spaces, one to six `#`, then the end of the line or a space or tab and its text, with
 * an optional closing run of `#` after a space or tab. Read by hand rather than by one regular expression, whose
 * nested optional runs of spaces backtrack polynomially on a long line of tabs.
 */
export function readHeading(line: string): { level: number; title: string } | undefined {
	if (/[\r\n\u2028\u2029]/.test(line)) return undefined
	let start = 0
	while (start < 3 && line[start] === ' ') start++
	let level = 0
	while (line[start + level] === '#') level++
	if (level < 1 || level > 6) return undefined
	const rest = line.slice(start + level)
	if (rest && !isBlank(rest[0])) return undefined
	let end = rest.length
	while (end > 0 && isBlank(rest[end - 1])) end--
	let from = 0
	while (from < end && isBlank(rest[from])) from++
	let text = rest.slice(from, end)
	// A closing run of `#` after a space or tab is not part of the text; a text of `#` alone is.
	let hashes = text.length
	while (hashes > 0 && text[hashes - 1] === '#') hashes--
	if (hashes > 0 && hashes < text.length && isBlank(text[hashes - 1])) {
		text = text.slice(0, hashes)
		let trimmed = text.length
		while (trimmed > 0 && isBlank(text[trimmed - 1])) trimmed--
		text = text.slice(0, trimmed)
	}
	return { level, title: text }
}
const fenceOpenPattern = /^ {0,3}(`{3,}|~{3,})/

/**
 * Tracks fenced code blocks line by line — a `#` or a merge marker inside one is body text, and the
 * one thing a Markdown-unaware split gets wrong.
 */
export function fenceTracker(): (line: string) => boolean {
	let fence: string | undefined
	return (line: string): boolean => {
		if (fence) {
			const closing = new RegExp(`^ {0,3}${fence[0] === '`' ? '`' : '~'}{${fence.length},}\\s*$`)
			if (closing.test(line)) fence = undefined
			return true
		}
		const open = fenceOpenPattern.exec(line)
		if (open) {
			fence = open[1]
			return true
		}
		return false
	}
}

export function stripMergeMarkers(body: string): string {
	const inFence = fenceTracker()
	return body
		.split('\n')
		.filter((line) => inFence(line) || !markerPattern.test(line))
		.join('\n')
}

/** Each heading outside a code fence, as written. */
export function headingLines(body: string): string[] {
	const inFence = fenceTracker()
	return body.split('\n').filter((line) => !inFence(line) && readHeading(line) !== undefined)
}

export type Section = {
	/** The heading level, minus its document's top heading level: `# Review` and `## Review` both read 0 at the top. */
	depth: number
	level: number
	title: string
	heading: string
	/** The operation its `<!-- merge: ... -->` marker names; `undefined` when it has none. */
	marker: MergeOperation | undefined
	text: string[]
	/** How many lines at the start of `text` are annotation comments directly after the heading (R171). */
	notes: number
	/** Another tool's comments between the heading and the first annotation, kept where they are (R182). */
	pre: string[]
	/** Another tool's comments after the first annotation, still before the text: they stay right after it (R182). */
	post: string[]
	/**
	 * Whether a blank line stood after the heading's last comment in the source (heading-block R2). Composition keeps
	 * that blank, or none, after the run it writes.
	 */
	blankAfterRun: boolean
	children: Section[]
}

export type SectionTree = { top: number | undefined; preamble: string[]; children: Section[] }

function sectionKey(title: string): string {
	return title.trim().replace(/\s+/g, ' ').toLowerCase()
}

function topLevel(body: string): number | undefined {
	const inFence = fenceTracker()
	let top: number | undefined
	for (const line of body.split('\n')) {
		if (inFence(line)) continue
		const heading = readHeading(line)
		if (heading) top = Math.min(top ?? 6, heading.level)
	}
	return top
}

/** What a line of the run under a heading is to composition; a `stray` marker applies to nothing (R186). */
type HeadRole = 'note' | 'pre' | 'post' | 'marker' | 'stray' | 'text'

/**
 * What each line of the run of comments under a heading (`readHeadingRun`, the instruction parser's own rule) is to
 * composition, by line index. A one-line annotation comment is one of the section's annotation comments (R171), and the
 * first merge marker its marker (R172); another tool's comment before the first annotation line is the section's `pre`,
 * after it its `post` (R182). A comment over more than one line, one with text after it, or a second marker is body
 * text, and so is all of the run after it (R179). Another tool's comments after a blank line, with no annotation after
 * them, are body text as they were written, the blank lines before them too (R181, R183), and a marker after them
 * follows text, so it applies to nothing (R186).
 */
function headRoles(lines: readonly string[], from: number): Map<number, HeadRole> {
	const run = readHeadingRun(lines, from)
	const roles = new Map<number, HeadRole>()
	let notes = 0
	let marked = false
	for (const comment of run.comments) {
		if (comment.start !== comment.end || comment.trailing !== undefined) break
		if (markerPattern.test(lines[comment.start] as string)) {
			if (marked) break
			marked = true
			roles.set(comment.start, 'marker')
		} else if (comment.annotation) {
			notes++
			roles.set(comment.start, 'note')
		} else roles.set(comment.start, notes === 0 ? 'pre' : 'post')
	}
	if (notes === 0 && run.gap && [...roles.values()].includes('pre')) {
		for (let blank = from; blank < run.start; blank++) roles.set(blank, 'text')
		const text = Math.min(...[...roles].filter(([, role]) => role === 'pre').map(([line]) => line))
		for (const [line, role] of roles) {
			if (role === 'pre') roles.set(line, 'text')
			else if (role === 'marker' && line > text) roles.set(line, 'stray')
		}
	}
	return roles
}

/**
 * Keeps text lines for `parseSections`. A marker that applies to nothing is dropped with the blank line after it, so no
 * second blank line takes its place (R186): `drop` records the marker, `keep` skips a blank line that would double one,
 * and `reset` forgets it at a new heading.
 */
function textKeeper() {
	let dropped = false
	return {
		drop: () => {
			dropped = true
		},
		reset: () => {
			dropped = false
		},
		keep: (target: string[], line: string) => {
			if (dropped && !line.trim() && !target.at(-1)?.trim()) return
			dropped = false
			target.push(line)
		},
	}
}

/** A section's heading and the run under it: with annotations, one blank line between them, as format writes it (R171, R173). */
function headWithRun(heading: string, run: readonly string[], annotated: boolean): string[] {
	return annotated ? [heading, '', ...run] : [heading, ...run]
}

/**
 * Whether a blank line stands after the heading run that starts at `from` (heading-block R2). A heading with no run
 * records the blank between the heading and its body, so a patch that keeps a lower heading run can still follow the
 * body layer's spacing.
 */
function blankAfterHeadingRun(lines: readonly string[], from: number): boolean {
	const run = readHeadingRun(lines, from)
	if (run.belongs) return run.end < lines.length && (lines[run.end] as string).trim() === ''
	return from < lines.length && (lines[from] as string).trim() === ''
}

export function parseSections(body: string, warn: WarnFn): SectionTree {
	const top = topLevel(body)
	const tree: SectionTree = { top, preamble: [], children: [] }
	const stack: Section[] = []
	const inFence = fenceTracker()
	const lines = body.split('\n')
	let awaitingMarker: Section | undefined
	// The section whose heading the run under it belongs to, and what each line of that run is (R171, R172, R182).
	let head: { section: Section; roles: Map<number, HeadRole>; last: number } | undefined
	const keeper = textKeeper()
	const setMarker = (section: Section, op: string) => {
		if (isMergeOperation(op)) section.marker = op
		else {
			warn('marker-unknown', `unknown merge "${op}" on "${section.title}"; read as patch`)
			section.marker = 'patch'
		}
	}
	for (const [index, line] of lines.entries()) {
		if (head && index > head.last) head = undefined
		const fenced = inFence(line)
		const heading = fenced ? undefined : readHeading(line)
		if (heading) {
			const level = heading.level
			const section: Section = {
				depth: level - (top ?? level),
				level,
				title: heading.title.trim(),
				heading: line.trimEnd(),
				marker: undefined,
				text: [],
				notes: 0,
				pre: [],
				post: [],
				blankAfterRun: blankAfterHeadingRun(lines, index + 1),
				children: [],
			}
			while ((stack.at(-1)?.level ?? 0) >= level) stack.pop()
			;(stack.at(-1)?.children ?? tree.children).push(section)
			stack.push(section)
			awaitingMarker = section
			keeper.reset()
			const roles = headRoles(lines, index + 1)
			head = { section, roles, last: Math.max(-1, ...roles.keys()) }
			continue
		}
		// Annotation comments stay at the start of the section's text, where `takeNotes` reads them; another tool's comments
		// around them stay where they are (R171, R172, R182).
		const role = fenced ? undefined : head?.roles.get(index)
		if (head && role) {
			const { section } = head
			if (role === 'note') {
				section.text.push(line)
				section.notes++
				continue
			}
			if (role === 'pre' || role === 'post') {
				section[role].push(line)
				continue
			}
			if (role === 'marker') {
				setMarker(section, markerPattern.exec(line)?.[1] ?? '')
				awaitingMarker = undefined
				continue
			}
			if (role === 'stray') {
				keeper.drop()
				continue
			}
			// Another tool's comment after a blank line, with no annotation after it, is body text as written (R181, R183).
			section.text.push(line)
			if (line.trim()) awaitingMarker = undefined
			continue
		}
		if (awaitingMarker && !fenced) {
			if (!line.trim()) continue
			const marker = markerPattern.exec(line)
			if (marker) {
				setMarker(awaitingMarker, marker[1] ?? '')
				awaitingMarker = undefined
				continue
			}
		}
		awaitingMarker = undefined
		// A marker anywhere else applies to nothing, and no marker is part of the composed text (R186).
		if (!fenced && markerPattern.test(line)) {
			keeper.drop()
			continue
		}
		keeper.keep(stack.at(-1)?.text ?? tree.preamble, line)
	}
	return tree
}

function trimBlank(lines: readonly string[]): string[] {
	let start = 0
	let end = lines.length
	while (start < end && !(lines[start] as string).trim()) start++
	while (end > start && !(lines[end - 1] as string).trim()) end--
	return lines.slice(start, end)
}

/** The annotation comments a section's text opens with, apart from the rest of the text (R171, R173). */
function takeNotes(section: Pick<Section, 'text' | 'notes'>): { notes: string[]; text: string[] } {
	return {
		notes: section.text.slice(0, section.notes).map((line) => line.trim()),
		text: trimBlank(section.text.slice(section.notes)),
	}
}

/** Which contribution supplied a section's text, and how. */
export type SectionSource = { contribution: string; operation: MergeOperation }

/** A section of the composed document. */
export type ComposedSection = {
	depth: number
	title: string
	/** The heading as written, kept when it renders at the level it was written at. */
	heading: string
	level: number
	text: string[]
	/** The section's annotation comments, which belong to its heading across layers (R173). */
	notes: string[]
	/** Another tool's comments before and after the annotation comments, which stay where they are (R182). */
	pre: string[]
	post: string[]
	/** Whether composition writes a blank line after the heading run, as the source had it (heading-block R2, R5). */
	blankAfterRun: boolean
	sources: SectionSource[]
	children: ComposedSection[]
	/** Combined text was joined in this section's own text, so the notice goes before it (R5). */
	joined?: boolean
}

export type RemovedSection = { path: string; by: string }

export type Composed = {
	/** The heading level the composed document renders its top sections at. */
	top: number | undefined
	preamble: string[]
	preambleSources: SectionSource[]
	children: ComposedSection[]
	removed: RemovedSection[]
	/** Combined text was joined somewhere, so the output says once that the later text wins. */
	joined: boolean
	/** Combined text was joined in the text before the first heading. */
	preambleJoined: boolean
}

export function emptyComposed(): Composed {
	return {
		top: undefined,
		preamble: [],
		preambleSources: [],
		children: [],
		removed: [],
		joined: false,
		preambleJoined: false,
	}
}

type Apply = {
	label: string
	warn: WarnFn
	composed: Composed
	/** Apply only over what the contribution matches: a section matching nothing is not added, and not warned about. */
	matchedOnly: boolean
}

function pathOf(parent: string, title: string): string {
	return parent ? `${parent} > ${title}` : title
}

function warnRepeats(sections: readonly Section[], parent: string, { warn }: Pick<Apply, 'warn'>) {
	const seen = new Set<string>()
	for (const section of sections) {
		const key = sectionKey(section.title)
		if (seen.has(key)) {
			warn(
				'heading-repeated',
				`heading path "${pathOf(parent, section.title)}" appears more than once; the first is matched`,
			)
		}
		seen.add(key)
		warnRepeats(section.children, pathOf(parent, section.title), { warn })
	}
}

function warnUnmatched(section: Section, parent: string, { warn }: Apply) {
	warn(
		'marker-unmatched',
		`"<!-- merge: ${section.marker} -->" on "${pathOf(parent, section.title)}" matches no section below`,
	)
}

/**
 * A section placed whole has nothing below its subsections, so an explicit marker on one matches nothing. With
 * `below`, the section the parent's patch replaces, it is a patch of that section's text: a section that carries no
 * annotation comment keeps the ones below, and one that carries some replaces them but its id, down the subsections that
 * match, except under a `replace` marker (R173, R178).
 */
function place(
	section: Section,
	operation: MergeOperation,
	parent: string,
	apply: Apply,
	below?: ComposedSection,
): ComposedSection {
	const path = pathOf(parent, section.title)
	const inherit = below !== undefined && section.marker !== 'replace'
	const children = section.children.flatMap((child) => {
		if (child.marker) warnUnmatched(child, path, apply)
		if (child.marker === 'remove') return []
		const key = sectionKey(child.title)
		const under = inherit ? below.children.find((candidate) => sectionKey(candidate.title) === key) : undefined
		return [place(child, child.marker ?? operation, path, apply, under)]
	})
	const taken = takeNotes(section)
	const text = taken.text
	const notes = inherit ? mergeNotes(below.notes, taken.notes) : taken.notes
	const body = text.length > 0 || hasLead(section)
	return {
		depth: section.depth,
		title: section.title,
		heading: section.heading,
		level: section.level,
		text,
		notes,
		pre: section.pre,
		post: section.post,
		blankAfterRun: section.blankAfterRun,
		sources: body ? [{ contribution: apply.label, operation }] : [],
		children,
	}
}

/** Whether a section has another tool's comments of its own, which count as its own text. */
const hasLead = (section: Pick<Section, 'pre' | 'post'>) => section.pre.length + section.post.length > 0

function join(below: readonly string[], above: readonly string[]): string[] {
	return below.length && above.length ? [...below, '', ...above] : [...below, ...above]
}

/** `inherited` is the operation an unmarked section at this level takes. */
function applyChildren(
	base: readonly ComposedSection[],
	sections: readonly Section[],
	inherited: MergeOperation,
	parent: string,
	apply: Apply,
): ComposedSection[] {
	const slots: (ComposedSection | undefined)[] = [...base]
	const appended: ComposedSection[] = []
	const matched = new Set<string>()
	for (const section of sections) {
		const operation = section.marker ?? inherited
		const key = sectionKey(section.title)
		const index = matched.has(key) ? -1 : base.findIndex((candidate) => sectionKey(candidate.title) === key)
		matched.add(key)
		if (index === -1) {
			if (apply.matchedOnly) continue
			if (section.marker) warnUnmatched(section, parent, apply)
			if (operation !== 'remove') appended.push(place(section, operation, parent, apply))
			continue
		}
		const target = base[index] as ComposedSection
		const path = pathOf(parent, target.title)
		if (operation === 'remove') {
			slots[index] = undefined
			apply.composed.removed.push({ path, by: apply.label })
			continue
		}
		const { notes: own, text } = takeNotes(section)
		// The upper layer's annotation comments replace the lower layer's, but its id (R173).
		const notes = mergeNotes(target.notes, own)
		// A section with no marker and no text of its own passes through, as a top section does under `patch`: it keeps its
		// text and the subsections it does not name, at any depth, whether it reaches a deeper one or has nothing under it
		// (R6).
		const body = text.length > 0 || hasLead(section)
		const passesThrough = !section.marker && !body
		if (operation === 'replace' && !passesThrough) {
			// Only an explicit `replace` marker drops what is below (R178); a section the parent's patch replaces is a
			// patch of its text, so its annotation comments follow R173.
			slots[index] = {
				...place(section, 'replace', parent, apply, section.marker ? undefined : target),
				depth: target.depth,
			}
			continue
		}
		const source = body ? [{ contribution: apply.label, operation }] : []
		if (operation === 'combine') {
			const joined = Boolean(text.length && target.text.length)
			if (joined) apply.composed.joined = true
			slots[index] = {
				...target,
				...(joined ? { joined: true } : {}),
				text: join(target.text, text),
				notes,
				pre: [...target.pre, ...section.pre],
				post: [...target.post, ...section.post],
				blankAfterRun: target.text.length ? target.blankAfterRun : section.blankAfterRun,
				sources: [...target.sources, ...source],
				children: applyChildren(target.children, section.children, 'combine', path, apply),
			}
			continue
		}
		const { joined: _joined, ...kept } = target
		slots[index] = {
			...(body ? kept : target),
			text: text.length ? text : target.text,
			notes,
			pre: body ? section.pre : target.pre,
			post: body ? section.post : target.post,
			blankAfterRun: text.length ? section.blankAfterRun : target.blankAfterRun,
			sources: body ? source : target.sources,
			children: applyChildren(target.children, section.children, 'replace', path, apply),
		}
	}
	return [...slots.filter((slot): slot is ComposedSection => slot !== undefined), ...appended]
}

/**
 * Applies one contribution's body over what is below it. `remove` and a body-less contribution are
 * the caller's to handle: this applies text. With `matchedOnly`, it changes only what it matches: a
 * section matching nothing is not added, and the text before the first heading applies only over
 * text there.
 */
export function applyContribution(
	below: Composed,
	body: string,
	operation: Exclude<MergeOperation, 'remove'>,
	label: string,
	warn: WarnFn,
	{ matchedOnly = false }: { matchedOnly?: boolean } = {},
): Composed {
	const tree = parseSections(body, warn)
	const base = operation === 'replace' ? emptyComposed() : below
	const composed: Composed = { ...base, removed: [...base.removed] }
	const apply: Apply = { label, warn, composed, matchedOnly }
	warnRepeats(tree.children, '', apply)
	const preamble = matchedOnly && !base.preamble.length ? [] : trimBlank(tree.preamble)
	if (operation === 'combine') {
		if (preamble.length && base.preamble.length) {
			composed.joined = true
			composed.preambleJoined = true
		}
		composed.preamble = join(base.preamble, preamble)
		if (preamble.length) composed.preambleSources = [...base.preambleSources, { contribution: label, operation }]
	} else if (preamble.length) {
		composed.preamble = preamble
		composed.preambleSources = [{ contribution: label, operation }]
		composed.preambleJoined = false
	}
	composed.top = base.top ?? tree.top
	composed.children = applyChildren(base.children, tree.children, operation, '', apply)
	return composed
}

/** The line said once, before the first section whose text combine joined (R5). */
export const joinedNotice = 'Where these sections conflict, the later text wins.'

export function renderComposed(composed: Composed): string {
	const blocks: string[] = []
	let noticed = false
	const notice = (joined: boolean | undefined) => {
		if (!joined || noticed) return
		blocks.push(joinedNotice)
		noticed = true
	}
	if (composed.preamble.length) {
		notice(composed.preambleJoined)
		blocks.push(composed.preamble.join('\n'))
	}
	const top = composed.top ?? 1
	const visit = (section: ComposedSection) => {
		const level = Math.min(6, top + section.depth)
		const heading = level === section.level ? section.heading : `${'#'.repeat(level)} ${section.title}`.trimEnd()
		notice(section.joined)
		// Annotation comments stand in format's canonical form: one blank line after the heading, the run of comments, and
		// after the last comment the blank the source had, or none (heading-block R1, R2, R5), the annotations as one
		// comment (R180). Another tool's comments with no annotation stay right under the heading.
		const notes = canonicalNotes(section.notes)
		const run = [...section.pre, ...notes, ...section.post]
		const head = headWithRun(heading, run, notes.length > 0).join('\n')
		const gap = run.length > 0 && !section.blankAfterRun ? '\n' : '\n\n'
		blocks.push(section.text.length ? `${head}${gap}${section.text.join('\n')}` : head)
		for (const child of section.children) visit(child)
	}
	for (const section of composed.children) visit(section)
	return blocks.length ? `${blocks.join('\n\n')}\n` : ''
}

/** Each section of the composed document by heading path, with the contributions that supplied its text. */
export function composedSections(composed: Composed): { path: string; sources: SectionSource[] }[] {
	const rows: { path: string; sources: SectionSource[] }[] = []
	if (composed.preambleSources.length)
		rows.push({ path: '(before the first heading)', sources: composed.preambleSources })
	const visit = (section: ComposedSection, parent: string) => {
		const path = pathOf(parent, section.title)
		rows.push({ path, sources: section.sources })
		for (const child of section.children) visit(child, path)
	}
	for (const section of composed.children) visit(section, '')
	return rows
}

/** Every heading path of a document, top first, each read from the document's own top level. */
export function headingPaths(body: string): string[] {
	const paths: string[] = []
	const visit = (section: Section, parent: string) => {
		const path = pathOf(parent, section.title)
		paths.push(path)
		for (const child of section.children) visit(child, path)
	}
	for (const section of parseSections(body, () => {}).children) visit(section, '')
	return paths
}

/** One top-level section a step's `sections` lists (R52), with the operation it applies with when one is given. */
export type PickedSection = { heading: string; merge?: MergeOperation }

/**
 * A step's `sections` (R52): the body with only the top-level sections it lists, in the order the
 * document holds them, each under its own operation's marker when one is given. The text before the
 * first heading is not a section, so it is left out. `missing` names each listed heading the body
 * does not hold.
 */
export function pickSections(body: string, picks: readonly PickedSection[]): { body: string; missing: string[] } {
	const top = topLevel(body)
	const inFence = fenceTracker()
	const blocks: { key: string; lines: string[] }[] = []
	for (const line of body.split('\n')) {
		const fenced = inFence(line)
		const heading = fenced ? undefined : readHeading(line)
		if (heading && heading.level === top) {
			blocks.push({ key: sectionKey(heading.title), lines: [line] })
			continue
		}
		blocks.at(-1)?.lines.push(line)
	}
	const wanted = new Map(picks.map((pick) => [sectionKey(pick.heading), pick]))
	const taken = new Set<string>()
	const kept: string[] = []
	for (const block of blocks) {
		const pick = wanted.get(block.key)
		if (!pick || taken.has(block.key)) continue
		taken.add(block.key)
		const [heading, ...rest] = block.lines as [string, ...string[]]
		if (pick.merge === undefined) {
			kept.push(heading, ...rest)
			continue
		}
		// The section's annotation comments, read by the rule composition reads them with, are written in format's
		// canonical form with another tool's comments among them, and the marker follows them: one blank line before them
		// in place of the source's, and one before the text (R171, R172, R182, R184). A marker the section already holds
		// there gives way to the step's.
		const roles = headRoles(rest, 0)
		const noted = [...roles.values()].includes('note')
		const marked = [...roles.values()].includes('marker')
		const first = noted ? Math.min(...roles.keys()) : 0
		const lead: string[] = []
		const own: string[] = []
		for (const [at, line] of rest.entries()) {
			const role = roles.get(at)
			if (role === 'marker') continue
			if (noted && (role === 'note' || role === 'pre' || role === 'post')) lead.push(line)
			else if (!(noted && at < first)) own.push(line)
		}
		// a marker after a blank line below the annotation is still the section's own, so it gives way too
		const next = own.findIndex((line) => line.trim())
		if (!marked && next !== -1 && markerPattern.test(own[next] as string)) own.splice(next, 1)
		const marker = `<!-- merge: ${pick.merge} -->`
		const text = own.findIndex((line) => line.trim())
		const blankAfter = blankAfterHeadingRun(rest, 0)
		if (noted)
			kept.push(
				...headWithRun(heading, [...lead, marker], true),
				...(text === -1 ? own : [...(blankAfter ? [''] : []), ...own.slice(text)]),
			)
		else kept.push(...headWithRun(heading, [marker], false), ...own)
	}
	const missing = picks.filter((pick) => !taken.has(sectionKey(pick.heading))).map(({ heading }) => heading)
	return { body: kept.join('\n'), missing }
}
