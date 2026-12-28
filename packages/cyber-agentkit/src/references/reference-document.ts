import { parse } from 'yaml'
import { parseAnnotation, renderAnnotation } from '../instruction-language/annotations.js'
import { readComment, readHeadingRun } from '../instruction-language/heading-annotation-run.js'
import { boldIdentifierPattern } from '../instruction-language/identifier.js'
import { mergeOptInDeclarations, splitOptIn } from '../instruction-language/merge-declarations.js'
import { isRecord } from '../plugins/json-file.js'
import type { WarnFn } from './reference-codes.js'
import {
	type Held,
	heldBy,
	joinHeld,
	type Laying,
	mergeStatements,
	nothingHeld,
	type Overridden,
	type RemovedStatement,
	type SectionOverride,
	warnUnused,
} from './reference-statements.js'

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

/** The text without the byte order mark some editors put first, which would hide its front matter or its first heading (R224). */
export function withoutMark(text: string): string {
	return text.startsWith('\uFEFF') ? text.slice(1) : text
}

/**
 * Frontmatter that is not a YAML mapping is dropped with a warning, never passed off as body text. A Windows line ending
 * is read as `\n`, so a heading or a marker is found whatever line endings the file has (R223). A command that writes
 * edits the file's own text, not this body.
 */
export function parseDocument(raw: string, warn: WarnFn): ParsedDocument {
	const text = withoutMark(raw).replaceAll('\r\n', '\n')
	const match = frontmatterPattern.exec(text)
	if (!match) return { metadata: {}, body: text }
	const body = text.slice(match[0].length)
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

/**
 * An annotation comment as composition keeps it: its lines as written, joined, and any text after its `-->` (R171). The
 * comment is read up to its `-->`, as the instruction parser reads it.
 */
const readNote = (note: string) => readComment(note.split('\n'), 0)

/** What an annotation comment reads to, as the instruction parser reads it; `undefined` when it is none. */
const annotationOf = (note: string) => {
	const comment = readNote(note)
	return comment ? parseAnnotation(comment.text) : undefined
}

/** The `plugin` key of an annotation comment, when it writes one. */
const claimKeyOf = (note: string) => annotationOf(note)?.keys.find(({ key }) => key === 'plugin')

/**
 * The annotation comments of a section a layer changes, over the ones below (R173, R180): an upper layer that writes
 * any annotation replaces the lower set, except the lower `plugin` claim, which stays unless the upper layer writes its own; it
 * is carried alone, without the lower keys that share its line. An upper layer that writes none keeps the lower set.
 * `renderComposed` writes the result as one comment (`canonicalNotes`).
 */
function mergeNotes(below: readonly string[], own: readonly string[]): string[] {
	if (!own.length) return [...below]
	if (own.some((line) => claimKeyOf(line) !== undefined)) return [...own]
	const claim = below.map(claimKeyOf).find((key) => key !== undefined)
	return claim ? [renderAnnotation([{ keys: [claim] }]), ...own] : [...own]
}

/**
 * A section's annotation comments as the one `ail` comment format writes for them (R171, R180; instruction-format R1,
 * R5): `depends` first, then `plugin`, `seal`, and `from`, then the other keys as written. Each note is one a heading's run reads as an
 * annotation, so each parses. When one has text after its `-->`, format leaves them all as written (instruction-format
 * R26), and so does composition.
 */
function canonicalNotes(notes: readonly string[]): string[] {
	const comments = notes.flatMap((note) => readNote(note) ?? [])
	if (comments.some((comment) => comment.trailing !== undefined)) return [...notes]
	const annotations = comments.flatMap((comment) => parseAnnotation(comment.text) ?? [])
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
	/**
	 * How many entries at the start of `text` are annotation comments directly after the heading, each one comment with
	 * its lines joined (R171).
	 */
	notes: number
	/** Another tool's comments between the heading and the first annotation, kept where they are (R182). */
	pre: string[]
	/** Another tool's comments after the first annotation, still before the text: they stay right after it (R182). */
	post: string[]
	/**
	 * Whether blank lines stood between the run under the heading and the text after it (R195); `undefined` when the
	 * section has no run, or no text follows its run.
	 */
	gap?: boolean
	/** The line of its heading in the body, from 0. */
	line: number
	children: Section[]
}

export type SectionTree = { top: number | undefined; preamble: string[]; children: Section[] }

export function sectionKey(title: string): string {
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

/**
 * What a line of the run under a heading is to composition; a `stray` marker applies to nothing (R186). `more` is a line
 * after the first of an annotation comment over several lines, which belongs to that comment. `blank` is a blank line
 * between two comments of the run, which does not end it (R192) and is no part of the composed run.
 */
type HeadRole = 'note' | 'more' | 'pre' | 'post' | 'marker' | 'blank' | 'stray' | 'text'

/**
 * What each line of the run of comments under a heading (`readHeadingRun`, the instruction parser's own rule) is to
 * composition, by line index. An annotation comment is one of the section's annotation comments (R171), over several
 * lines or with text after its `-->` too, as the parser reads it, and the first merge marker its marker (R172); another
 * tool's comment before the first annotation is the section's `pre`, after it its `post` (R182). A second marker is body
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
		const set = (first: HeadRole, rest: HeadRole = first) => {
			roles.set(comment.start, first)
			for (let line = comment.start + 1; line <= comment.end; line++) roles.set(line, rest)
		}
		if (comment.start === comment.end && markerPattern.test(lines[comment.start] as string)) {
			if (marked) break
			marked = true
			set('marker')
		} else if (comment.annotation) {
			notes++
			set('note', 'more')
		} else set(notes === 0 ? 'pre' : 'post')
	}
	if (notes === 0 && run.gap && [...roles.values()].includes('pre')) {
		for (let blank = from; blank < run.start; blank++) roles.set(blank, 'text')
		const text = Math.min(...[...roles].filter(([, role]) => role === 'pre').map(([line]) => line))
		for (const [line, role] of roles) {
			if (role === 'pre') roles.set(line, 'text')
			else if (role === 'marker' && line > text) roles.set(line, 'stray')
		}
		return roles
	}
	const last = Math.max(-1, ...roles.keys())
	for (let line = run.start; line < last; line++) if (!roles.has(line)) roles.set(line, 'blank')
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

/**
 * Whether blank lines stand between the run under a heading (`headRoles`) and the text after it, as R195 keeps them:
 * `undefined` when there is no run, or only blank lines and merge markers, which are no text, follow it before the next
 * heading or the end.
 */
function gapAfterRun(lines: readonly string[], roles: ReadonlyMap<number, HeadRole>): boolean | undefined {
	const run = [...roles].filter(([, role]) => role !== 'text' && role !== 'stray').map(([line]) => line)
	if (!run.length) return undefined
	let gap = false
	for (let at = Math.max(...run) + 1; at < lines.length; at++) {
		const line = lines[at] as string
		if (!line.trim()) gap = true
		else if (readHeading(line)) return undefined
		else if (!markerPattern.test(line)) return gap
	}
	return undefined
}

/** A section's heading and the run under it: with annotations, one blank line between them, as format writes it (R171, R200). */
function headWithRun(heading: string, run: readonly string[], annotated: boolean): string[] {
	return annotated ? [heading, '', ...run] : [heading, ...run]
}

/**
 * Another tool's comments that open a section's text, apart from the rest of it. Under a heading whose run holds an
 * annotation from another layer, they are part of that run (R192), so they are written with it. `undefined` when the text
 * opens with none.
 */
function leadingComments(text: readonly string[]): { comments: string[]; text: string[]; gap: boolean } | undefined {
	const run = readHeadingRun(text, 0)
	if (run.comments.length === 0) return undefined
	const rest = text.slice(run.end)
	return {
		comments: run.comments.flatMap((comment) => text.slice(comment.start, comment.end + 1)),
		text: trimBlank(rest),
		gap: rest[0]?.trim() === '',
	}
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
				line: index,
				children: [],
			}
			while ((stack.at(-1)?.level ?? 0) >= level) stack.pop()
			;(stack.at(-1)?.children ?? tree.children).push(section)
			stack.push(section)
			awaitingMarker = section
			keeper.reset()
			const roles = headRoles(lines, index + 1)
			const gap = gapAfterRun(lines, roles)
			if (gap !== undefined) section.gap = gap
			head = { section, roles, last: Math.max(-1, ...roles.keys()) }
			continue
		}
		// Annotation comments stay at the start of the section's text, where `takeNotes` reads them; another tool's comments
		// around them stay where they are (R171, R172, R182).
		const role = fenced ? undefined : head?.roles.get(index)
		if (head && role) {
			const { section } = head
			// An annotation comment over several lines is one note, its lines as written (R171).
			if (role === 'note') {
				section.text.push(line)
				section.notes++
				continue
			}
			if (role === 'more') {
				section.text[section.text.length - 1] += `\n${line}`
				continue
			}
			if (role === 'pre' || role === 'post') {
				section[role].push(line)
				continue
			}
			if (role === 'blank') continue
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
	/**
	 * What the run's layer, the one whose annotation comments the section carries, had between its run and its text
	 * (R195); `undefined` when that layer had no text after its run.
	 */
	runGap?: boolean
	/** What the layer whose text the section carries had between its own run and that text; `undefined` when it had no run. */
	textGap?: boolean
	sources: SectionSource[]
	children: ComposedSection[]
	/** Combined text was joined in this section's own text, so the notice goes before it (R5). */
	joined?: boolean
	/** Its text came from a file that opted in, so a section over it may merge by statement (statement-override R261). */
	optsIn?: boolean
	/** The labelled statements of its text, when that came from a file that opted in. */
	held?: Held
}

/** A contribution that opted in to the instruction language, as it is laid over what is below (statement-override). */
export type LaidText = {
	/** A `user`, `local`, or managed file. */
	personal: boolean
	overrides: ReadonlyMap<number, SectionOverride>
	/** The index of each section in the model of its file, by the line of its heading in the body. */
	sections: ReadonlyMap<number, number>
	restore: (text: string) => string
	/** The file itself gives the operation it applies with, so a `remove` under it is wrong whatever the files below hold. */
	ownOperation: boolean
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
	/** The labelled statements before the first heading, when its text came from a file that opted in. */
	preambleHeld?: Held | undefined
	/** The statements an override's `remove` took out. */
	removedStatements: RemovedStatement[]
	/** The statements of the author's an override replaces or removes. */
	overridden: Overridden[]
}

/** The path a trace or a warning gives the text before the first heading. */
export const preamblePath = '(before the first heading)'

export function emptyComposed(): Composed {
	return {
		top: undefined,
		preamble: [],
		preambleSources: [],
		children: [],
		removed: [],
		joined: false,
		preambleJoined: false,
		removedStatements: [],
		overridden: [],
	}
}

type Apply = {
	label: string
	warn: WarnFn
	composed: Composed
	/** Apply only over what the contribution matches: a section matching nothing is not added, and not warned about. */
	matchedOnly: boolean
	/** Set when the contribution opted in. */
	laid?: LaidText | undefined
	stated: StatedOperation
}

/**
 * The operation the contribution, or the nearest marker at or above a section, states, which is not always the one the
 * section is applied with: a merge replaces the text of a section it matches. `own` says the file itself states it.
 */
type StatedOperation = { operation: MergeOperation; own: boolean }

/** `apply` for a section and what is under it. Under `replace` there is nothing left for a `patch` to merge with. */
function applyAt({ marker }: Section, apply: Apply): Apply {
	if (marker === undefined || (marker === 'patch' && apply.stated.operation === 'replace')) return apply
	return { ...apply, stated: { operation: marker, own: true } }
}

const noOverride: SectionOverride = { removes: [], overs: [] }

const overrideOf = (section: Section, { laid }: Apply) => laid?.overrides.get(section.line) ?? noOverride

/** The labelled statements a contribution's own text of a section holds, and that it opted in; nothing when it did not. */
const ownStatements = (text: readonly string[], { laid, label }: Apply) =>
	laid ? { optsIn: true, held: heldBy(text.join('\n'), { by: label, ...laid }) } : {}

const layingAt = (path: string, line: number, { laid, label, warn, composed, matchedOnly }: Apply): Laying => ({
	path,
	section: laid?.sections.get(line),
	by: label,
	// Over a project section nothing is said of a statement: the main document's own warnings tell it (R295).
	warn: matchedOnly ? () => {} : warn,
	personal: laid?.personal === true,
	restore: laid?.restore ?? ((text) => text),
	overridden: composed.overridden,
	removed: composed.removedStatements,
})

/**
 * Warns of a `remove` or an `over` in a section that does not merge by statement (statement-override R257). A managed
 * contribution over a project section says nothing of it (R295).
 */
function warnIdle(section: Section, path: string, why: string, apply: Apply, own = false): void {
	if (apply.matchedOnly) return
	warnUnused(overrideOf(section, apply), why, { path, warn: apply.warn }, own)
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
	above: Apply,
	below?: ComposedSection,
): ComposedSection {
	const apply = applyAt(section, above)
	const path = pathOf(parent, section.title)
	const inherit = below !== undefined && section.marker !== 'replace'
	if (!below) {
		const { operation: stated, own } = apply.stated
		const merges = stated === 'patch'
		warnIdle(
			section,
			path,
			merges ? 'no section below matches it' : `the section applies with ${stated}`,
			apply,
			!merges && own,
		)
	}
	const children = section.children.flatMap((child) => {
		if (child.marker) warnUnmatched(child, path, apply)
		if (child.marker === 'remove') return []
		const key = sectionKey(child.title)
		const under = inherit ? below.children.find((candidate) => sectionKey(candidate.title) === key) : undefined
		if (under) warnIdle(child, pathOf(path, child.title), 'the section below holds no labelled statement', apply)
		return [place(child, child.marker ?? operation, path, apply, under)]
	})
	const taken = takeNotes(section)
	const text = taken.text
	const notes = inherit ? mergeNotes(below.notes, taken.notes) : taken.notes
	const body = text.length > 0 || hasLead(section)
	// With no annotation of its own, the run is the lower layer's, and so is the spacing after it (R195).
	const runGap = inherit && !taken.notes.length ? below.runGap : section.gap
	return {
		depth: section.depth,
		title: section.title,
		heading: section.heading,
		level: section.level,
		text,
		notes,
		pre: section.pre,
		post: section.post,
		...spacing(runGap, section.gap),
		sources: body ? [{ contribution: apply.label, operation }] : [],
		...ownStatements(text, apply),
		children,
	}
}

/** The spacing fields of a composed section, each left out when it is `undefined`. */
const spacing = (runGap: boolean | undefined, textGap: boolean | undefined) => ({
	...(runGap === undefined ? {} : { runGap }),
	...(textGap === undefined ? {} : { textGap }),
})

/** Whether a section has another tool's comments of its own, which count as its own text. */
const hasLead = (section: Pick<Section, 'pre' | 'post'>) => section.pre.length + section.post.length > 0

function join(below: readonly string[], above: readonly string[]): string[] {
	return below.length && above.length ? [...below, '', ...above] : [...below, ...above]
}

/** The bold ID a heading leads with. */
const labelOf = (title: string) => boldIdentifierPattern.exec(title)?.[1]

/**
 * The section below that a section matches: between two files that opted in, the one that leads with the same bold ID,
 * and otherwise the one with the same text (statement-override R254).
 */
function matchOf(base: readonly ComposedSection[], section: Section, { laid }: Apply): number {
	const label = laid ? labelOf(section.title) : undefined
	const labelled = label === undefined ? -1 : base.findIndex((one) => one.optsIn && labelOf(one.title) === label)
	const key = sectionKey(section.title)
	return labelled === -1 ? base.findIndex((one) => sectionKey(one.title) === key) : labelled
}

const holdsStatements = (section: ComposedSection): boolean =>
	(section.optsIn && Boolean(section.held?.statements.length)) || section.children.some(holdsStatements)

/** Warns of each labelled statement of a section's text that a text with none takes the place of (statement-override R253). */
function warnLost(held: Held | undefined, path: string, { warn, matchedOnly }: Apply): void {
	const ids = [...new Set(held?.statements.map(({ id }) => id))]
	if (ids.length && !matchedOnly)
		warn(
			'statement-lost',
			`its text of "${path}" has no labelled statement and replaces the section, so ${ids.join(', ')} ${ids.length > 1 ? 'are' : 'is'} lost; label its statements to keep the others`,
		)
}

/** `inherited` is the operation an unmarked section at this level takes. */
function applyChildren(
	base: readonly ComposedSection[],
	sections: readonly Section[],
	inherited: MergeOperation,
	parent: string,
	above: Apply,
): ComposedSection[] {
	const slots: (ComposedSection | undefined)[] = [...base]
	const appended: ComposedSection[] = []
	const matched = new Set<number>()
	for (const section of sections) {
		const apply = applyAt(section, above)
		const operation = section.marker ?? inherited
		const found = matchOf(base, section, apply)
		const index = matched.has(found) ? -1 : found
		matched.add(found)
		if (index === -1) {
			if (apply.matchedOnly) continue
			if (section.marker) warnUnmatched(section, parent, apply)
			if (operation !== 'remove') appended.push(place(section, operation, parent, apply))
			continue
		}
		const target = base[index] as ComposedSection
		const path = pathOf(parent, target.title)
		if (operation === 'remove') {
			warnIdle(section, path, 'the section applies with remove', apply, true)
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
		// A section with no marker, and one marked `patch`, takes the default operation, however deep it is.
		const isPatch = section.marker === undefined ? inherited !== 'combine' : section.marker === 'patch'
		const { removes } = overrideOf(section, apply)
		const mine = apply.laid && isPatch && target.optsIn ? ownStatements(text, apply).held : undefined
		const merges =
			mine !== undefined &&
			Boolean(target.held?.statements.length) &&
			(mine.statements.length > 0 || (removes.length > 0 && text.length === 0))
		// The run's layer is the upper one when it writes any annotation, otherwise the lower one (R195).
		const runGap = own.length ? section.gap : target.runGap
		const { runGap: _run, textGap: _text, ...lower } = target
		if (merges) {
			const merged = mergeStatements(
				{ text: target.text.join('\n'), held: target.held ?? nothingHeld },
				{ text: text.join('\n'), ...overrideOf(section, apply) },
				layingAt(path, section.line, apply),
			)
			slots[index] = {
				...lower,
				text: merged.text === '' ? [] : merged.text.split('\n'),
				held: merged.held,
				notes,
				...spacing(runGap, target.textGap),
				pre: section.pre.length ? section.pre : target.pre,
				post: section.post.length ? section.post : target.post,
				sources: [...target.sources, { contribution: apply.label, operation: 'patch' }],
				children: applyChildren(target.children, section.children, 'replace', path, apply),
			}
			continue
		}
		warnIdle(
			section,
			path,
			!isPatch
				? `the section applies with ${operation}`
				: !target.optsIn
					? 'the file below has not opted in to the instruction language'
					: !target.held?.statements.length
						? 'the section below holds no labelled statement'
						: 'the section here holds text with no labelled statement, which replaces the section',
			apply,
			!isPatch && apply.stated.own,
		)
		if (mine && text.length) warnLost(target.held, path, apply)
		// A section below with labelled statements in it keeps each part the override does not name, as a top one does.
		const keeps = apply.laid !== undefined && section.marker === undefined && holdsStatements(target)
		if (operation === 'replace' && !passesThrough && !keeps) {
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
				...lower,
				...(joined ? { joined: true } : {}),
				text: join(target.text, text),
				notes,
				...spacing(runGap, target.text.length ? target.textGap : section.gap),
				pre: [...target.pre, ...section.pre],
				post: [...target.post, ...section.post],
				sources: [...target.sources, ...source],
				...joinedStatements(target, text, apply),
				children: applyChildren(target.children, section.children, 'combine', path, apply),
			}
			continue
		}
		const { joined: _joined, optsIn: _optsIn, held: _held, ...kept } = lower
		slots[index] = {
			...(body ? { ...kept, ...ownStatements(text, apply) } : lower),
			text: text.length ? text : target.text,
			notes,
			...spacing(runGap, text.length ? section.gap : target.textGap),
			pre: body ? section.pre : target.pre,
			post: body ? section.post : target.post,
			sources: body ? source : target.sources,
			children: applyChildren(target.children, section.children, 'replace', path, apply),
		}
	}
	return [...slots.filter((slot): slot is ComposedSection => slot !== undefined), ...appended]
}

/** What a section two texts were joined in holds: it opted in when either file did, and it holds the statements of both. */
function joinedStatements(target: ComposedSection, text: readonly string[], apply: Apply) {
	const own = ownStatements(text, apply)
	if (!target.optsIn && !own.optsIn) return {}
	const below =
		target.held ??
		heldBy(target.text.join('\n'), {
			by: target.sources.at(-1)?.contribution ?? '',
			personal: false,
			restore: (one) => one,
		})
	const above = own.held ?? heldBy(text.join('\n'), { by: apply.label, personal: false, restore: (one) => one })
	return { optsIn: true, held: joinHeld(below, above) }
}

/**
 * The text before the first heading of an opted-in contribution over one that opted in too: the comment that opts in is
 * no text, so what is below stays unless the contribution writes other text there, and labelled statements merge.
 */
function layPreamble(base: Composed, above: readonly string[], apply: Apply): { lines: string[]; held: Held } {
	const own = splitOptIn(above)
	const lower = splitOptIn(base.preamble)
	const text = trimBlank(own.rest)
	const under = trimBlank(lower.rest)
	const below = base.preambleHeld ?? nothingHeld
	const mine = ownStatements(text, apply).held ?? nothingHeld
	const override = apply.laid?.overrides.get(beforeHeadingsLine) ?? noOverride
	const comment = own.comment.length ? own.comment : lower.comment
	const withComment = (lines: readonly string[]) =>
		comment.length && lines.length ? [...comment, '', ...lines] : [...comment, ...lines]
	if (!text.length) return { lines: withComment(under), held: below }
	if (mine.statements.length && below.statements.length) {
		const merged = mergeStatements(
			{ text: under.join('\n'), held: below },
			{ text: text.join('\n'), ...override },
			layingAt(preamblePath, beforeHeadingsLine, apply),
		)
		return { lines: withComment(merged.text.split('\n')), held: merged.held }
	}
	warnLost(below, preamblePath, apply)
	return { lines: [...above], held: mine }
}

/** The line that stands for the text before the first heading in `LaidText.overrides`. */
const beforeHeadingsLine = -1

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
	{ matchedOnly = false, laid }: { matchedOnly?: boolean; laid?: LaidText | undefined } = {},
): Composed {
	const tree = parseSections(body, warn)
	const base = operation === 'replace' ? emptyComposed() : below
	const composed: Composed = {
		...base,
		removed: [...base.removed],
		removedStatements: [...below.removedStatements],
		overridden: [...below.overridden],
	}
	const stated = { operation, own: laid?.ownOperation === true }
	const apply: Apply = { label, warn, composed, matchedOnly, laid, stated }
	warnRepeats(tree.children, '', apply)
	const own = matchedOnly && !base.preamble.length ? [] : trimBlank(tree.preamble)
	// The composed document has one set of short keys, the upper layer's where both declare one (instruction-model/imports R11).
	const { below: lower, above: preamble } = mergeOptInDeclarations(base.preamble, own, operation === 'combine')
	if (operation === 'combine') {
		if (preamble.length && base.preamble.length) {
			composed.joined = true
			composed.preambleJoined = true
		}
		composed.preamble = join(lower, preamble)
		if (preamble.length) composed.preambleSources = [...base.preambleSources, { contribution: label, operation }]
		if (laid)
			composed.preambleHeld = joinHeld(
				base.preambleHeld ?? nothingHeld,
				heldBy(splitOptIn(preamble).rest.join('\n'), { by: label, ...laid }),
			)
	} else if (preamble.length && laid && base.preambleHeld) {
		const { lines, held } = layPreamble(base, preamble, apply)
		const own = splitOptIn(preamble).rest.some((line) => line.trim())
		composed.preamble = lines
		composed.preambleHeld = held
		if (own || !base.preambleSources.length) {
			composed.preambleSources = [{ contribution: label, operation }]
			composed.preambleJoined = false
		}
	} else if (preamble.length) {
		composed.preamble = preamble
		composed.preambleSources = [{ contribution: label, operation }]
		composed.preambleJoined = false
		composed.preambleHeld = laid ? heldBy(splitOptIn(preamble).rest.join('\n'), { by: label, ...laid }) : undefined
	}
	const early = laid?.overrides.get(beforeHeadingsLine)
	if (early && !(operation === 'patch' && base.preambleHeld?.statements.length) && !matchedOnly)
		warnUnused(early, 'no labelled statement stands there below', { path: preamblePath, warn }, false)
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
		noticed = true
		blocks.push(joinedNotice)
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
		// Annotation comments stand one blank line after the heading, the annotations as one comment (R180, R190, R200). Another
		// tool's comments with no annotation stay right under the heading (R197).
		const notes = canonicalNotes(section.notes)
		const lead = notes.length ? leadingComments(section.text) : undefined
		const run = [...section.pre, ...notes, ...section.post, ...(lead?.comments ?? [])]
		const text = lead?.text ?? section.text
		// After the run, the text keeps what the run's layer had there, or, when that layer had no text after its run, what
		// the layer whose text follows had after its own; one blank line when that layer has no run (R195, R196).
		const kept = notes.length ? (section.runGap ?? section.textGap) : section.textGap
		const gap = lead ? lead.gap : run.length === 0 || (kept ?? true)
		const head = headWithRun(heading, run, notes.length > 0).join('\n')
		blocks.push(text.length ? `${head}${gap ? '\n\n' : '\n'}${text.join('\n')}` : head)
		for (const child of section.children) visit(child)
	}
	for (const section of composed.children) visit(section)
	return blocks.length ? `${blocks.join('\n\n')}\n` : ''
}

/** A labelled statement of a section, and the contribution its text came from (statement-override R283). */
export type StatementSource = { id: string; contribution: string }

const statementSources = (held: Held | undefined) =>
	held?.statements.length ? { statements: held.statements.map(({ id, by }) => ({ id, contribution: by })) } : {}

/** Each section of the composed document by heading path, with the contributions that supplied its text. */
export function composedSections(
	composed: Composed,
): { path: string; sources: SectionSource[]; statements?: StatementSource[] }[] {
	const rows: ReturnType<typeof composedSections> = []
	if (composed.preambleSources.length)
		rows.push({ path: preamblePath, sources: composed.preambleSources, ...statementSources(composed.preambleHeld) })
	const visit = (section: ComposedSection, parent: string) => {
		const path = pathOf(parent, section.title)
		rows.push({ path, sources: section.sources, ...statementSources(section.held) })
		for (const child of section.children) visit(child, path)
	}
	for (const section of composed.children) visit(section, '')
	return rows
}

/** The sections of a composed document as a trace names them. */
export const traceSections = (composed: Composed) =>
	composedSections(composed).map(({ sources, ...row }) => ({ ...row, contributions: sources }))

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

/**
 * One section a step takes (R52): a top-level one by its heading, or any one by the line of its heading, from 0; with the
 * operation it applies with when one is given. A `yields` operation gives way to a marker the section holds.
 */
export type PickedSection = { heading: string; line?: number; merge?: MergeOperation; yields?: boolean }

/** The line, from 0, of the top-level section a step's `sections` names by its heading, the first one of that text. */
export function headingLine(body: string, title: string): number | undefined {
	const top = topLevel(body)
	const inFence = fenceTracker()
	const at = body.split('\n').findIndex((line) => {
		const heading = inFence(line) ? undefined : readHeading(line)
		return heading !== undefined && heading.level === top && sectionKey(heading.title) === sectionKey(title)
	})
	return at === -1 ? undefined : at
}

type Block = { line: number; level: number; lines: string[]; parents: number[] }

/** Each heading of a body with its own lines, down to the next heading, and the lines of the headings above it. */
function headingBlocks(body: string): { preamble: string[]; blocks: Block[] } {
	const inFence = fenceTracker()
	const preamble: string[] = []
	const blocks: Block[] = []
	const above: Block[] = []
	for (const [line, text] of body.split('\n').entries()) {
		const heading = inFence(text) ? undefined : readHeading(text)
		if (!heading) {
			;(blocks.at(-1)?.lines ?? preamble).push(text)
			continue
		}
		while (above.length && (above.at(-1) as Block).level >= heading.level) above.pop()
		const block: Block = { line, level: heading.level, lines: [text], parents: above.map((one) => one.line) }
		blocks.push(block)
		above.push(block)
	}
	return { preamble, blocks }
}

/**
 * A step's `sections` (R52): the body with only the sections it takes, in the order the document holds them, each under
 * its own operation's marker when one is given. A section taken from under a heading brings that heading along, without
 * its other text (statement-override R269). The text before the first heading is not a section, so it is left out. With
 * `rest`, the whole body stays, and the picks only give their sections an operation. `missing` names each listed heading
 * the body does not hold.
 */
export function pickSections(
	body: string,
	picks: readonly PickedSection[],
	rest = false,
): { body: string; missing: string[] } {
	const { preamble, blocks } = headingBlocks(body)
	const wanted = new Map<number, PickedSection>()
	const missing: string[] = []
	for (const pick of picks) {
		const line = pick.line ?? headingLine(body, pick.heading)
		if (line === undefined) missing.push(pick.heading)
		else if (!wanted.has(line)) wanted.set(line, pick)
	}
	const kept: string[] = rest ? [...preamble] : []
	for (const { line, lines, parents } of blocks) {
		const pick = wanted.get(line)
		if (pick?.merge !== undefined) kept.push(...markedSection(lines, pick.merge, pick.yields === true))
		else if (rest || pick || parents.some((parent) => wanted.has(parent))) kept.push(...lines)
		else if (blocks.some((block) => wanted.has(block.line) && block.parents.includes(line)))
			kept.push(lines[0] as string, '')
	}
	return { body: kept.join('\n'), missing }
}

/**
 * A heading with its own lines, under a merge marker. The section's annotation comments, read by the rule composition
 * reads them with, are written with another tool's comments among them, and the marker follows them: one blank line
 * before them in place of the source's, and before the text one blank line when the source had any there, none when it
 * had none (R171, R172, R182, R184, R195, R200). A marker the section already holds there gives way, unless this one
 * `yields`.
 */
function markedSection(lines: readonly string[], merge: MergeOperation, yields: boolean): string[] {
	const [heading, ...rest] = lines as [string, ...string[]]
	const roles = headRoles(rest, 0)
	const noted = [...roles.values()].includes('note')
	const marked = [...roles.values()].includes('marker')
	const first = noted ? Math.min(...roles.keys()) : 0
	const lead: string[] = []
	const own: string[] = []
	for (const [at, line] of rest.entries()) {
		const role = roles.get(at)
		if (role === 'marker' || (noted && role === 'blank')) continue
		if (noted && (role === 'note' || role === 'more' || role === 'pre' || role === 'post')) lead.push(line)
		else if (!(noted && at < first)) own.push(line)
	}
	// a marker after a blank line below the annotation is still the section's own, so it gives way too
	const next = own.findIndex((line) => line.trim())
	const later = !marked && next !== -1 && markerPattern.test(own[next] as string)
	if (yields && (marked || later)) return [...lines]
	if (later) own.splice(next, 1)
	const marker = `<!-- merge: ${merge} -->`
	const text = own.findIndex((line) => line.trim())
	if (!noted) return [...headWithRun(heading, [marker], false), ...own]
	return [
		...headWithRun(heading, [...lead, marker], true),
		...(text === -1 ? own : [...(text > 0 ? [''] : []), ...own.slice(text)]),
	]
}
