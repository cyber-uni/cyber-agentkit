import {
	type Annotation,
	type AnnotationKey,
	parseAnnotation,
	parseVersion,
	reservedSyntax,
	splitItems,
} from './annotations.js'
import { effectiveFrontMatter, frontMatterBlock } from './front-matter.js'
import { type BodyComment, readComment } from './heading-annotation-run.js'
import { boldIdentifierPattern } from './identifier.js'
import type {
	InstructionEdge,
	InstructionEntry,
	InstructionKey,
	InstructionMention,
	InstructionModel,
	InstructionOwnedRanges,
	InstructionProblem,
	InstructionRange,
	InstructionSection,
} from './instruction-model.js'
import { readMentions } from './parse-mentions.js'
import { parseTarget, targetMembers } from './parse-target.js'
import { normalizePath, pathFrom, resolveInstructionEdges } from './resolve-edges.js'
import { entryIdGrammar, formatAddress, idGrammar, namespacePattern } from './section-address.js'

/** `line` is the first line of the heading and `last` its last: a setext heading takes two. */
type Heading = { line: number; last: number; level: number; text: string }
/**
 * What a comment directly follows, and so describes (instruction-model R42): the heading `index` whose first non-blank line
 * after it the comment is on, or one of the comment lines that run on from there, the paragraph that starts on line `line`
 * (0-based), or the list item that starts on `line` and whose own indented line at the end the comment is.
 */
type Anchor = { kind: 'heading'; index: number } | { kind: 'paragraph' | 'list-item'; line: number }
/** A body comment, and `anchor`, what it describes, when it describes anything. */
type Comment = BodyComment & { anchor?: Anchor }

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
 * heading's first and last line, and every comment of the body in file order. Line numbers index `lines`.
 */
export type InstructionLayout = {
	lines: string[]
	body: number
	headings: { line: number; last: number }[]
	comments: InstructionLayoutComment[]
}

// A namespace is a plugin's name: ASCII letters, digits, `_`, `-`, and `.` between non-empty parts, as Codex allows
// (E-CODEX-P8). The id after it keeps the id grammar.
const idPattern = new RegExp(`^(?:(${namespacePattern}):)?(${idGrammar})$`)
const entryIdPattern = new RegExp(`^(?:(${namespacePattern}):)?(${entryIdGrammar})$`)
export const listMarkerPattern = /^( *)([-*+]|\d{1,9}[.)])( +(?=\S)|[ \t]*$)/
/** A list item's bold leading label: the id it declares, and the line the item starts on (0-based). */
type ItemLabel = { line: number; label: string }
const headingPattern = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const setextPattern = /^ {0,3}(=+|-+)[ \t]*$/
const fencePattern = /^ {0,3}(`{3,}|~{3,})/
const htmlBlockStart = /^ {0,3}<\/?[A-Za-z][\w-]*(?:[ \t/>]|$)/
const tableDelimiter = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/

/** Whether `line` is the delimiter row of a GFM table whose header row is `above`: both hold a `|`. */
function tableRow(above: string, line: string): boolean {
	return above.includes('|') && line.includes('|') && tableDelimiter.test(line)
}

/** Whether a line can be the text of a setext heading: not blank, and not a comment, quote, list item, or rule. */
function isParagraphText(line: string): boolean {
	return !/^\s*$|^ {0,3}(<!--|>|[-*+][ \t]|\d+[.)][ \t]|([-*_][ \t]*){3,}$)|^ {4}/.test(line)
}

/** The mark of a fence the line opens, if any. A backtick fence's info string holds no backtick, as in CommonMark. */
function fenceOpen(line: string): string | undefined {
	const mark = fencePattern.exec(line)?.[1]
	if (!mark) return undefined
	if (mark[0] === '`' && line.slice(line.indexOf(mark) + mark.length).includes('`')) return undefined
	return mark
}

/**
 * Finds the headings and the standalone comments outside fenced code, from line `from` (0-based). It tracks the open
 * block: a paragraph of one or more lines followed by `===` or `---` is a setext heading, while a line that only
 * continues a list item or a quote is not. A comment ends at the first line holding `-->`, as CommonMark's HTML block
 * does; text after it on that line is kept as `trailing`. The end is found with string checks, not a regex, so a copy of
 * this code in a bundle trips no HTML-filter scanner.
 *
 * Each comment also says what it directly follows (instruction-model R42): a heading, a paragraph, or, when it is indented
 * as the item's own line, a list item (after a blank line too, when the item is loose); a comment after a blank line
 * that follows no list, or after anything else, follows nothing.
 */
function scan(
	lines: string[],
	from: number,
): { headings: Heading[]; comments: Comment[]; itemEnds: Map<number, number>; labels: ItemLabel[] } {
	const headings: Heading[] = []
	const comments: Comment[] = []
	// The bold leading label of each list item that declares one, in file order (instruction-model labels R1).
	const labels: ItemLabel[] = []
	// The last line (0-based) of each list item, by the line it starts on: the item's own text and what is nested in it.
	const itemEnds = new Map<number, number>()
	const extend = (open: { content: number; line: number }[], last: number) => {
		for (const item of open) itemEnds.set(item.line, last)
	}
	let fence: string | undefined
	let block: 'none' | 'paragraph' | 'other' = 'none'
	let paragraph = from
	// What the previous line ended in, for a comment that comes next: a heading, a paragraph, or a list. A heading is still
	// followed across blank lines until its first comment (`run`), and then only by the comment lines right after that one.
	let follows: { kind: 'heading'; index: number; run?: true } | { kind: 'paragraph' } | { kind: 'list' } | undefined
	// The open list items, outermost first: where each one's text starts (its content column) and its first line.
	let items: { content: number; line: number }[] = []
	// Whether the blank lines just read came right after a list: the item of a loose list may take its annotation after them.
	let blankAfterList = false
	for (let i = from; i < lines.length; i++) {
		const line = lines[i] as string
		if (fence) {
			const mark = fencePattern.exec(line)?.[1]
			if (mark?.[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) {
				fence = undefined
				block = 'none'
			}
			continue
		}
		const open = fenceOpen(line)
		if (open) {
			fence = open
			follows = undefined
			blankAfterList = false
			continue
		}
		const heading = headingPattern.exec(line)
		if (heading) {
			headings.push({ line: i, last: i, level: (heading[1] as string).length, text: (heading[2] as string).trim() })
			block = 'none'
			follows = { kind: 'heading', index: headings.length - 1 }
			items = []
			blankAfterList = false
			continue
		}
		if (line.trim() === '') {
			block = 'none'
			if (follows?.kind === 'list') blankAfterList = true
			// a heading's comments continue across blank lines (instruction-heading-comments R1); any other follow ends
			if (follows?.kind !== 'heading') follows = undefined
			continue
		}
		const loose = blankAfterList
		blankAfterList = false
		const underline = setextPattern.exec(line)?.[1]
		if (underline && block === 'paragraph') {
			const text = lines
				.slice(paragraph, i)
				.map((part) => part.trim())
				.join(' ')
			headings.push({ line: paragraph, last: i, level: underline[0] === '=' ? 1 : 2, text })
			block = 'none'
			follows = { kind: 'heading', index: headings.length - 1 }
			items = []
			continue
		}
		const indent = (/^[ \t]*/.exec(line)?.[0] ?? '').replace(/\t/g, '    ').length
		const owner = items.filter((item) => item.content <= indent).at(-1)
		if (/^ *<!--/.test(line) && (indent <= 3 || owner !== undefined)) {
			const comment = readComment(lines, i)
			if (comment) {
				let anchor: Anchor | undefined
				if (follows?.kind === 'heading' && indent <= 3) {
					anchor = { kind: 'heading', index: follows.index }
					follows = { ...anchor, run: true }
				} else if (follows?.kind === 'list' && owner) anchor = { kind: 'list-item', line: owner.line }
				else if (follows?.kind === 'paragraph' && indent <= 3) anchor = { kind: 'paragraph', line: paragraph }
				// the item's own indented line may come after a blank line when the item is loose (instruction-model R58)
				else if (follows === undefined && loose && owner) anchor = { kind: 'list-item', line: owner.line }
				comments.push({ ...comment, ...(anchor ? { anchor } : {}) })
				if (owner)
					extend(
						items.filter((item) => item.content <= indent),
						comment.end,
					)
				i = comment.end
				block = 'none'
				if (!anchor) follows = undefined
				continue
			}
		}
		if (block === 'paragraph' && /^ {4}/.test(line)) continue
		if (/^ {0,3}([-*_])([ \t]*\1){2,}[ \t]*$/.test(line)) {
			block = 'none'
			follows = undefined
			items = []
			continue
		}
		const marker = listMarkerPattern.exec(line)
		if (marker && (indent <= 3 || items.some((item) => item.content <= indent))) {
			while (items.length > 0 && (items[items.length - 1] as { content: number }).content > indent) items.pop()
			const gap = (marker[3] as string).length
			items.push({ content: indent + (marker[2] as string).length + (gap >= 1 && gap <= 4 ? gap : 1), line: i })
			const label = boldIdentifierPattern.exec(line.slice(marker[0].length))?.[1]
			if (label !== undefined) labels.push({ line: i, label })
			extend(items, i)
			follows = { kind: 'list' }
		} else if (items.length > 0 && (owner !== undefined || follows?.kind === 'list')) {
			// the rest of an open item: a line indented to its text, or a lazy continuation of its paragraph
			if (owner !== undefined) {
				while ((items[items.length - 1] as { content: number }).content > indent) items.pop()
			}
			extend(items, i)
			follows = { kind: 'list' }
		} else {
			items = []
			// A table's delimiter row, or the start of an HTML block, makes what follows no paragraph (instruction-model R58).
			if (block === 'paragraph' && tableRow(lines[i - 1] as string, line)) block = 'other'
			else if (block === 'none' && htmlBlockStart.test(line)) block = 'other'
			follows = isParagraphText(line) && block !== 'other' ? { kind: 'paragraph' } : undefined
		}
		if (!isParagraphText(line)) block = 'other'
		else if (block === 'none') {
			block = 'paragraph'
			paragraph = i
		}
	}
	return { headings, comments, itemEnds, labels }
}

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

/** The language versions this reader reads (instruction-model R2): only `"1.0"`, the string, opts a file in. */
const knownVersions: readonly unknown[] = ['1.0']

/** The version as written, for a `metadata.ail` value: a string as it is, any other value as its text (`1` for a number). */
function writtenVersion(value: unknown): string {
	return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value))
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

/** The text of a section and of every subsection under it: up to the next heading of the same or a higher level. */
function reachOf(sections: InstructionSection[], index: number): InstructionRange {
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
		const owner = section.id === undefined ? stack[stack.length - 1]?.owner : index
		stack.push({ level: section.level, owner })
		if (owner === undefined) root.push(section.range)
		else owners.set(owner, [...(owners.get(owner) ?? []), section.range])
	})
	return {
		root: joined(root),
		sections: [...owners].map(([section, ranges]) => ({
			section,
			ranges: joined(ranges),
			reach: reachOf(sections, section),
		})),
	}
}

/**
 * Reads the text of an instruction file into its model, or answers `undefined` when the file does not opt in.
 * `path` is the file's own path, which relative edge targets are resolved against. It is lenient: an annotation with an
 * unknown key is kept, a comment that is not an annotation is skipped, reserved syntax stays plain text, and a duplicate
 * id or an unresolved edge is reported in the model. Edges to other files stay `unchecked`; see
 * `resolveInstructionEdges`.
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

/** What a target written in the file at `from` names, before anything has looked for it. */
function namedBy(
	target: string,
	from: string,
): Pick<InstructionEdge, 'target' | 'parsed' | 'path' | 'reference' | 'id' | 'status' | 'reason'> {
	const parsed = parseTarget(target)
	if (parsed.kind === 'url') return { target, path: target, parsed, status: 'unchecked' }
	const reference = parsed.kind === 'reference'
	return {
		target,
		parsed,
		path: reference ? target : parsed.file === '' ? from : pathFrom(from, parsed.file),
		...(reference && parsed.name !== '' ? { reference: parsed.name } : {}),
		...(parsed.address === undefined || parsed.invalid ? {} : { id: formatAddress(parsed.address) }),
		...(parsed.invalid ? { status: 'unresolved', reason: 'invalid-target' } : { status: 'unchecked' }),
	}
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
	const own = frontMatterBlock(source)
	const front = given === undefined ? own : { raw: own?.raw ?? '', value: given as unknown, lines: own?.lines ?? 0 }
	const { headings, comments, itemEnds, labels } = scan(lines, front ? front.lines : 0)
	// The opt-in is read from the effective front matter, the same one the run reads (instruction-model R36): front matter
	// that is not a mapping, a `metadata` that is not a map, record keys (K11, R33), and no key at all (R35) count as none.
	const effective = effectiveFrontMatter(front?.value)

	const sections: InstructionSection[] = []
	const edges: InstructionEdge[] = []
	const keys: InstructionKey[] = []
	const entries: InstructionEntry[] = []
	const problems: InstructionProblem[] = []

	const addEdges = (items: string[], section: number | undefined, line: number, entry?: number) => {
		const at = { ...(section === undefined ? {} : { section }), ...(entry === undefined ? {} : { entry }) }
		for (const item of items)
			for (const { target, written } of targetMembers(item))
				edges.push({ ...at, ...(written === 'target' ? {} : { group: item }), ...namedBy(target, filePath), line })
	}

	let version: string | undefined
	let optIn: InstructionModel['optIn'] = 'comment'
	// The always-loaded profile (instruction-model R15, R39): an `AGENTS.md` or `CLAUDE.md` that opts in, with the comment
	// form or with the key in its frontmatter. Those base names are the files harnesses load into every session (research: E-CC-I1 for `CLAUDE.md`, E-CODEX-I1 and
	// E-CUR-I1 for `AGENTS.md`).
	const alwaysLoaded = () => /^(AGENTS|CLAUDE)\.md$/.test(normalizePath(filePath).split('/').pop() ?? '')
	/** Where an annotation sits: a section's heading, an entry (a paragraph or list item), or the whole file. */
	type Target = { section?: number; entry?: number }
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
		// A list item's id is its bold leading label (instruction-model labels R2), so an `id` key on it is kept and has no effect.
		const itemId = entry !== undefined && (entries[entry] as InstructionEntry).kind === 'list-item'
		if (annotation.key === 'depends') addEdges(annotation.items, section, line, entry)
		else if (annotation.key === 'id' && entry !== undefined && !itemId) declareEntryId(annotation.items, entry, line)
		else if (annotation.key === 'id' && entry === undefined && section !== undefined)
			declareId(annotation.items, section, line)
		else keys.push({ key: annotation.key, values: annotation.items, ...at, line })
	}
	// The line of each id declared, by the nearest ancestor with an id ('' for the file root) and the id.
	const seen = new Map<string, number>()
	const parentOf = (section: number): number | undefined => {
		let level = (sections[section] as InstructionSection).level
		for (let i = section - 1; i >= 0; i--) {
			const above = sections[i] as InstructionSection
			if (above.level >= level) continue
			if (above.id !== undefined) return i
			level = above.level
		}
		return undefined
	}
	const declareId = (items: string[], section: number, line: number) => {
		const own = sections[section] as InstructionSection
		if (own.id !== undefined) {
			problems.push({
				code: 'extra-id',
				message: `the section already has the id \`${own.namespace === undefined ? own.id : `${own.namespace}:${own.id}`}\`, so \`${items.join(', ')}\` is not taken`,
				section,
				line,
			})
			return
		}
		const id = items[0] as string
		if (items.length > 1) {
			problems.push({
				code: 'extra-id',
				message: `a section has one id, so \`${items.slice(1).join(', ')}\` is not taken`,
				section,
				line,
			})
		}
		const named = idPattern.exec(id)
		const parent = parentOf(section)
		const namespace = named?.[1]
		// A namespace is the always-loaded profile's (the comment form), on the first id of an id path only.
		if (!named || (namespace !== undefined && (!alwaysLoaded() || parent !== undefined))) {
			const why =
				named === null || named === undefined
					? 'is not a name'
					: !alwaysLoaded()
						? 'has a namespace, which only an `AGENTS.md` or `CLAUDE.md` that opts in takes'
						: 'has a namespace, which only an id with no ancestor id has'
			problems.push({ code: 'invalid-id', message: `the id \`${id}\` ${why}`, section, line })
			return
		}
		const key = `${parent ?? ''}:${id}`
		const first = seen.get(key)
		if (first !== undefined) {
			problems.push({
				code: 'duplicate-id',
				message: `the id \`${id}\` is already declared on line ${first} under the same parent, so this section does not take it`,
				section,
				line,
			})
			return
		}
		seen.set(key, line)
		own.id = named[2] as string
		if (namespace !== undefined) own.namespace = namespace
		const above = parent === undefined ? undefined : (sections[parent] as InstructionSection).idPath
		own.idPath = above === undefined ? id : `${above}/${named[2]}`
	}

	/** The nearest section with an id at or above `section` (instruction-model R49), or `undefined` for the file root. */
	const ownerOf = (section: number | undefined): number | undefined => {
		if (section === undefined) return undefined
		return (sections[section] as InstructionSection).id === undefined ? parentOf(section) : section
	}
	const declareEntryId = (items: string[], entry: number, line: number) => {
		const own = entries[entry] as InstructionEntry
		const at = own.section === undefined ? {} : { section: own.section }
		if (own.id !== undefined) {
			problems.push({
				code: 'extra-id',
				message: `the entry already has the id \`${own.id}\`, so \`${items.join(', ')}\` is not taken`,
				...at,
				line,
			})
			return
		}
		const id = items[0] as string
		if (items.length > 1) {
			problems.push({
				code: 'extra-id',
				message: `an entry has one id, so \`${items.slice(1).join(', ')}\` is not taken`,
				...at,
				line,
			})
		}
		const named = entryIdPattern.exec(id)
		if (!named || named[1] !== undefined) {
			const why = named ? 'has a namespace, which an entry id does not take' : 'is not a name'
			problems.push({ code: 'invalid-id', message: `the entry id \`${id}\` ${why}`, ...at, line })
			return
		}
		const owner = ownerOf(own.section)
		const key = `${owner ?? ''}:${id}`
		const first = seen.get(key)
		if (first !== undefined) {
			problems.push({
				code: 'duplicate-id',
				message: `the id \`${id}\` is already declared on line ${first} in the same place, so this entry does not take it`,
				...at,
				line,
			})
			return
		}
		seen.set(key, line)
		own.id = id
		const above = owner === undefined ? undefined : (sections[owner] as InstructionSection).idPath
		own.idPath = above === undefined ? id : `${above}/${id}`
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
	const targets = new Map<Comment, InstructionLayoutTarget>()
	const firstHeading = headings[0]?.line ?? lines.length
	// What each comment reads to, and whether it is the file annotation: a comment before the first heading, other than
	// one that describes a paragraph or list item before it and carries no version (instruction-model R51, UC9.5).
	const read = comments.flatMap((comment) => {
		const annotation = parseAnnotation(comment.text)
		if (!annotation) return []
		const describesEntry = comment.anchor !== undefined && comment.anchor.kind !== 'heading'
		const file = comment.end < firstHeading && (!describesEntry || annotation.version !== undefined)
		return [{ comment, annotation, file }]
	})
	// A part of a tagged comment the reader could not read is left out, and its keys are kept: the file warns of it (R7).
	for (const { comment, annotation } of read)
		if (annotation.malformed !== undefined)
			problems.push({
				code: 'malformed-annotation',
				message: `the annotation on line ${comment.start + 1} has ${annotation.malformed.length === 1 ? 'a part' : 'parts'} that cannot be read, ${annotation.malformed.map((part) => `\`${part}\``).join(', ')}, so ${annotation.malformed.length === 1 ? 'it is' : 'they are'} left out and the other keys are kept: a \`;\` separates keys, and an item cannot hold \`;\` (quoting is reserved)`,
				line: comment.start + 1,
			})
	if (front && effective) {
		const meta = (effective.metadata as Record<string, unknown> | undefined) ?? {}
		// a `metadata.ail` that is a map or a list holds no version at all, so the file does not opt in (as before)
		const ail = typeof meta.ail === 'object' && meta.ail !== null ? undefined : meta.ail
		if (ail !== undefined) version = writtenVersion(ail)
		optIn = 'frontmatter'
		// Only the string `"1.0"` is a version this reader knows. Any other `metadata.ail` (`"2.0"`, `1`, empty, `null`) is
		// reported, and the model carries the version as written, so no caller reads the file as 1.0 without a word.
		if (ail !== undefined && !knownVersions.includes(ail)) {
			const ailLine = front.raw.split('\n').findIndex((line) => /^\s+ail\s*:/.test(line)) + 2
			problems.push({
				code: 'unknown-version',
				message: `\`metadata.ail\` is ${JSON.stringify(ail)}, but the only version this reader knows is "1.0", so the file is not read as 1.0; write \`ail: "1.0"\` (quoted, as a string)`,
				line: Math.max(1, ailLine),
			})
		}
		// The file opted in through front matter, so a tagged comment before the first heading follows no heading and
		// describes nothing: it is skipped and the check warns of it (instruction-model R43, instruction-check R21).
		for (const { comment } of read.filter((item) => item.file))
			problems.push({
				code: 'unplaced-annotation',
				message: `the annotation on line ${comment.start + 1} comes before the first heading of a file that opts in through its front matter, so it describes nothing and is not read: the file's version and edges go in \`metadata.ail\` and \`metadata.ail.depends\``,
				line: comment.start + 1,
			})
		const depends = meta['ail.depends']
		const at = Math.max(1, front.raw.split('\n').findIndex((line) => /^\s+ail\.depends\s*:/.test(line)) + 2)
		if (typeof depends === 'string') addEdges(splitItems(depends), undefined, at)
		else if (Array.isArray(depends)) {
			addEdges(
				depends.filter((item): item is string => typeof item === 'string').map((item) => item.trim()),
				undefined,
				at,
			)
		}
	} else {
		for (const { comment, annotation } of read.filter((item) => item.file)) {
			version ??= annotation.version
			noted(annotation, comment, {}, 'file')
			targets.set(comment, { kind: 'file' })
		}
	}
	if (version === undefined) return undefined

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
		sections.push({
			heading: heading.text,
			level: heading.level,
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
	const events = [
		...read.filter((item) => !item.file).map((item) => ({ line: item.comment.start, item })),
		...labels.map((label) => ({ line: label.line, label })),
		...headingLabels.map((heading) => ({ line: heading.line, heading })),
	].sort((a, b) => a.line - b.line)
	for (const event of events) {
		if ('heading' in event) {
			declareId([event.heading.label], event.heading.index, event.heading.line + 1)
			continue
		}
		if ('label' in event) {
			const { label } = event
			const at = headings.filter((heading) => heading.line < label.line).length - 1
			const section = at < 0 ? undefined : at
			const entry = entryFor({ kind: 'list-item', line: label.line }, section, label.line)
			declareEntryId([label.label], entry, label.line + 1)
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
	const found = readMentions(source, bodyStart, region ? (offsets[region.start] as number) : source.length)
	const lineAt = (offset: number) => offsets.filter((start) => start <= offset).length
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
			...sectionAt(line),
			...(inner === undefined ? {} : { entry: inner.entry }),
			...(group === undefined ? {} : { group }),
			...namedBy(target, filePath),
			line,
			range: { start, end, startLine: line, endLine: lineAt(end) },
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
		keys,
		...(entries.length > 0 ? { entries } : {}),
		...(mentions.length > 0 ? { mentions } : {}),
		problems,
		owned,
		...(region ? { trailingRegion: { start: offsets[region.start] as number, startLine: region.start + 1 } } : {}),
	})
	const annotationOf = new Map(read.map((item) => [item.comment, item.annotation]))
	const layout = (): InstructionLayout => ({
		lines,
		body: bodyLine,
		headings: headings.map(({ line, last }) => ({ line, last })),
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
