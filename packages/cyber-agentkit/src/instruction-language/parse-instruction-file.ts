import { type AnnotationEntry, parseAnnotation, reservedSyntax, splitItems } from './annotations.js'
import { effectiveFrontMatter, frontMatterBlock } from './front-matter.js'
import type {
	InstructionEdge,
	InstructionEntry,
	InstructionModel,
	InstructionOwnedRanges,
	InstructionProblem,
	InstructionRange,
	InstructionSection,
} from './instruction-model.js'
import { isUrl, normalizePath, pathFrom, resolveInstructionEdges } from './resolve-edges.js'
import { addressPattern, idGrammar, namespacePattern } from './section-address.js'

/** `line` is the first line of the heading and `last` its last: a setext heading takes two. */
type Heading = { line: number; last: number; level: number; text: string }
/** `trailing` is text after the comment's `-->` on its last line. */
type Comment = { start: number; end: number; text: string; trailing?: string }

// A namespace is a plugin's name: ASCII letters, digits, `_`, `-`, and `.` between non-empty parts, as Codex allows
// (E-CODEX-P8). The id after it keeps the id grammar.
const idPattern = new RegExp(`^(?:(${namespacePattern}):)?(${idGrammar})$`)
const headingPattern = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const setextPattern = /^ {0,3}(=+|-+)[ \t]*$/
const fencePattern = /^ {0,3}(`{3,}|~{3,})/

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
 */
function scan(lines: string[], from: number): { headings: Heading[]; comments: Comment[] } {
	const headings: Heading[] = []
	const comments: Comment[] = []
	let fence: string | undefined
	let block: 'none' | 'paragraph' | 'other' = 'none'
	let paragraph = from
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
			continue
		}
		const heading = headingPattern.exec(line)
		if (heading) {
			headings.push({ line: i, last: i, level: (heading[1] as string).length, text: (heading[2] as string).trim() })
			block = 'none'
			continue
		}
		if (line.trim() === '') {
			block = 'none'
			continue
		}
		const underline = setextPattern.exec(line)?.[1]
		if (underline && block === 'paragraph') {
			const text = lines
				.slice(paragraph, i)
				.map((part) => part.trim())
				.join(' ')
			headings.push({ line: paragraph, last: i, level: underline[0] === '=' ? 1 : 2, text })
			block = 'none'
			continue
		}
		if (/^ {0,3}<!--/.test(line)) {
			const comment = commentAt(lines, i)
			if (comment) {
				comments.push(comment)
				i = comment.end
				block = 'none'
				continue
			}
		}
		if (block === 'paragraph' && /^ {4}/.test(line)) continue
		if (/^ {0,3}([-*_])([ \t]*\1){2,}[ \t]*$/.test(line)) {
			block = 'none'
			continue
		}
		if (!isParagraphText(line)) block = 'other'
		else if (block === 'none') {
			block = 'paragraph'
			paragraph = i
		}
	}
	return { headings, comments }
}

/** The comment that starts on line `start`, ending at the first `-->` after its `<!--`, or `undefined` when none closes it. */
function commentAt(lines: string[], start: number): Comment | undefined {
	const first = lines[start] as string
	for (let j = start; j < lines.length; j++) {
		const line = lines[j] as string
		const at = line.indexOf('-->', j === start ? first.indexOf('<!--') + 4 : 0)
		if (at < 0) continue
		const text = [...lines.slice(start, j), line.slice(0, at + 3)].join('\n').trim()
		const trailing = line.slice(at + 3).trim()
		return { start, end: j, text, ...(trailing === '' ? {} : { trailing }) }
	}
	return undefined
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

function declaredVersion(value: unknown): string | undefined {
	if (typeof value === 'string') return value.trim() === '' ? undefined : value.trim()
	if (typeof value === 'number') return Number.isInteger(value) ? value.toFixed(1) : String(value)
	return undefined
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
	const { headings, comments } = scan(lines, front ? front.lines : 0)
	// The opt-in is read from the effective front matter, the same one the run reads (instruction-model R36): front matter
	// that is not a mapping, a `metadata` that is not a map, record keys (K11, R33), and no key at all (R35) count as none.
	const effective = effectiveFrontMatter(front?.value)
	const framed = effective !== undefined

	const sections: InstructionSection[] = []
	const edges: InstructionEdge[] = []
	const entries: InstructionEntry[] = []
	const problems: InstructionProblem[] = []

	const addEdges = (items: string[], section: number | undefined, line: number) => {
		for (const target of items) {
			if (isUrl(target)) {
				edges.push({ ...(section === undefined ? {} : { section }), target, path: target, status: 'unchecked', line })
				continue
			}
			if (target.startsWith('ref:')) {
				const rest = target.slice('ref:'.length)
				const at = rest.indexOf('#')
				const name = at < 0 ? rest : rest.slice(0, at)
				const id = at < 0 ? undefined : rest.slice(at + 1)
				const invalid = name === '' || (id !== undefined && !addressPattern.test(id))
				edges.push({
					...(section === undefined ? {} : { section }),
					target,
					path: target,
					...(name === '' ? {} : { reference: name }),
					...(id === undefined || invalid ? {} : { id }),
					status: invalid ? 'unresolved' : 'unchecked',
					...(invalid ? { reason: 'invalid-target' as const } : {}),
					line,
				})
				continue
			}
			const hash = target.indexOf('#')
			const file = hash < 0 ? target : target.slice(0, hash)
			const id = hash < 0 ? undefined : target.slice(hash + 1)
			const invalid = target === '' || (id !== undefined && !addressPattern.test(id))
			edges.push({
				...(section === undefined ? {} : { section }),
				target,
				path: file === '' ? filePath : pathFrom(filePath, file),
				...(id === undefined || invalid ? {} : { id }),
				status: invalid ? 'unresolved' : 'unchecked',
				...(invalid ? { reason: 'invalid-target' as const } : {}),
				line,
			})
		}
	}

	let version: string | undefined
	let optIn: InstructionModel['optIn'] = 'comment'
	// The always-loaded profile (instruction-model R15, R39): an `AGENTS.md` or `CLAUDE.md` that opts in, with the comment
	// form or with the key in its frontmatter. Those base names are the files harnesses load into every session (research: E-CC-I1 for `CLAUDE.md`, E-CODEX-I1 and
	// E-CUR-I1 for `AGENTS.md`).
	const alwaysLoaded = () => /^(AGENTS|CLAUDE)\.md$/.test(normalizePath(filePath).split('/').pop() ?? '')
	const entry = (annotation: AnnotationEntry, section: number | undefined, line: number) => {
		for (const reserved of reservedSyntax(annotation)) {
			problems.push({
				code: 'reserved-syntax',
				message: `${reserved} is reserved, and is read as plain text`,
				...(section === undefined ? {} : { section }),
				line,
			})
		}
		const at = section === undefined ? {} : { section }
		if (annotation.key === 'depends') addEdges(annotation.items, section, line)
		else if (annotation.key === 'id' && section !== undefined) declareId(annotation.items, section, line)
		else if (annotation.key === 'instruction-lang' && section === undefined && !framed) {
			version ??= annotation.items[0]
		} else entries.push({ key: annotation.key, values: annotation.items, ...at, line })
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

	const readComment = (comment: Comment, section: number | undefined) => {
		const annotations = parseAnnotation(comment.text)
		if (!annotations) return
		const line = comment.end + 1
		if (comment.trailing !== undefined) {
			problems.push({
				code: 'trailing-text',
				message: `\`${comment.trailing}\` after the annotation's end on line ${line} is not read`,
				...(section === undefined ? {} : { section }),
				line,
			})
		}
		for (const annotation of annotations) entry(annotation, section, comment.start + 1)
	}

	const firstHeading = headings[0]?.line ?? lines.length
	if (front && effective) {
		const meta = (effective.metadata as Record<string, unknown> | undefined) ?? {}
		version = declaredVersion(meta['instruction-lang'])
		optIn = 'frontmatter'
		const depends = meta.depends
		const at = Math.max(1, front.raw.split('\n').findIndex((line) => /^\s+depends\s*:/.test(line)) + 2)
		if (typeof depends === 'string') addEdges(splitItems(depends), undefined, at)
		else if (Array.isArray(depends)) {
			addEdges(
				depends.filter((item): item is string => typeof item === 'string').map((item) => item.trim()),
				undefined,
				at,
			)
		}
	} else {
		for (const comment of comments.filter((c) => c.end < firstHeading)) {
			readComment(comment, undefined)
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
	headings.forEach((heading, index) => {
		let expected = heading.last + 1
		for (const comment of comments.filter(
			(c) => c.start >= expected && c.start < (headings[index + 1]?.line ?? Number.POSITIVE_INFINITY),
		)) {
			if (comment.start !== expected) break
			readComment(comment, index)
			expected = comment.end + 1
		}
	})

	const total = source.endsWith('\n') ? lines.length - 1 : lines.length
	const bodyLine = front ? front.lines : 0
	const bodyStart = front ? (offsets[bodyLine] ?? source.length) : 0
	const preambleEnd = headings[0] ? (offsets[headings[0].line] as number) : source.length
	const preamble: InstructionRange | undefined =
		bodyStart < preambleEnd
			? { start: bodyStart, end: preambleEnd, startLine: bodyLine + 1, endLine: headings[0] ? headings[0].line : total }
			: undefined
	const owned = ownedRanges(sections, preamble)
	return resolveInstructionEdges({
		path: filePath,
		version,
		optIn,
		sections,
		edges,
		entries,
		problems,
		owned,
		...(region ? { trailingRegion: { start: offsets[region.start] as number, startLine: region.start + 1 } } : {}),
	})
}
