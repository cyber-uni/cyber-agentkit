import { parse } from 'yaml'
import { type AnnotationEntry, parseAnnotation, reservedSyntax, splitItems } from './annotations.js'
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

/** `line` is the first line of the heading and `last` its last: a setext heading takes two. */
type Heading = { line: number; last: number; level: number; text: string }
type Comment = { start: number; end: number; text: string }

const idPattern = /^[A-Za-z][A-Za-z0-9-]*$/
const headingPattern = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const setextPattern = /^ {0,3}(=+|-+)[ \t]*$/
const fencePattern = /^ {0,3}(`{3,}|~{3,})/

/** Whether a line can be the text of a setext heading: not blank, and not a comment, quote, list item, or rule. */
function isParagraphText(line: string): boolean {
	return !/^\s*$|^ {0,3}(<!--|>|[-*+][ \t]|\d+[.)][ \t]|([-*_][ \t]*){3,}$)|^ {4}/.test(line)
}

/**
 * Whether a line ends the block before it, so the next line can start a setext heading: a blank line, the
 * end of a comment, or an ATX heading. A comment ends at `-->` only, as CommonMark's HTML block does.
 * String checks, not a regex, so a copy of this code in a bundle trips no HTML-filter scanner.
 */
function endsBlock(line: string): boolean {
	return line.trim() === '' || line.trimEnd().endsWith('-->') || headingPattern.test(line)
}

/** Finds the headings and the standalone comments outside fenced code, from line `from` (0-based). */
function scan(lines: string[], from: number): { headings: Heading[]; comments: Comment[] } {
	const headings: Heading[] = []
	const comments: Comment[] = []
	let fence: string | undefined
	for (let i = from; i < lines.length; i++) {
		const line = lines[i] as string
		const mark = fencePattern.exec(line)?.[1]
		if (fence) {
			if (mark?.[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = undefined
			continue
		}
		if (mark) {
			fence = mark
			continue
		}
		const heading = headingPattern.exec(line)
		if (heading) {
			headings.push({ line: i, last: i, level: (heading[1] as string).length, text: (heading[2] as string).trim() })
			continue
		}
		const underline = setextPattern.exec(lines[i + 1] ?? '')?.[1]
		if (underline && isParagraphText(line) && (i === from || endsBlock(lines[i - 1] as string))) {
			headings.push({ line: i, last: i + 1, level: underline[0] === '=' ? 1 : 2, text: line.trim() })
			i++
			continue
		}
		if (/^ {0,3}<!--/.test(line)) {
			for (let j = i; j < lines.length; j++) {
				const at = (lines[j] as string).indexOf('-->', j === i ? line.indexOf('<!--') + 4 : 0)
				if (at < 0) continue
				const last = lines[j] as string
				if (last.slice(at + 3).trim() === '') {
					comments.push({ start: i, end: j, text: [...lines.slice(i, j), last].join('\n').trim() })
					i = j
				}
				break
			}
		}
	}
	return { headings, comments }
}

function frontmatterOf(text: string) {
	const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)
	if (!match) return undefined
	let value: unknown
	try {
		value = parse(match[1] as string)
	} catch {
		value = undefined
	}
	const lines = match[0].split('\n').length - (match[0].endsWith('\n') ? 1 : 0)
	return { raw: match[1] as string, value, lines }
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
export function parseInstructionFile(text: string, path: string): InstructionModel | undefined {
	const source = text.replace(/\r\n?/g, '\n')
	const filePath = normalizePath(path)
	const lines = source.split('\n')
	const offsets: number[] = []
	let at = 0
	for (const line of lines) {
		offsets.push(at)
		at += line.length + 1
	}
	const front = frontmatterOf(source)
	const { headings, comments } = scan(lines, front ? front.lines : 0)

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
			const hash = target.indexOf('#')
			const file = hash < 0 ? target : target.slice(0, hash)
			const id = hash < 0 ? undefined : target.slice(hash + 1)
			const invalid = target === '' || (id !== undefined && !idPattern.test(id))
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
		else if (annotation.key === 'instruction-lang' && section === undefined && !front) {
			version ??= annotation.items[0]
		} else entries.push({ key: annotation.key, values: annotation.items, ...at, line })
	}
	const seen = new Map<string, number>()
	const declareId = (items: string[], section: number, line: number) => {
		const own = sections[section] as InstructionSection
		if (own.id !== undefined) {
			problems.push({
				code: 'extra-id',
				message: `the section already has the id \`${own.id}\`, so \`${items.join(', ')}\` is not taken`,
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
		if (!idPattern.test(id)) {
			problems.push({ code: 'invalid-id', message: `the id \`${id}\` is not a name`, section, line })
			return
		}
		const first = seen.get(id)
		if (first !== undefined) {
			problems.push({
				code: 'duplicate-id',
				message: `the id \`${id}\` is already declared on line ${first}, so this section does not take it`,
				section,
				line,
			})
			return
		}
		seen.set(id, line)
		own.id = id
	}

	const firstHeading = headings[0]?.line ?? lines.length
	if (front) {
		const metadata = (front.value as { metadata?: unknown } | undefined)?.metadata
		const meta = metadata && typeof metadata === 'object' ? (metadata as Record<string, unknown>) : {}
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
			for (const annotation of parseAnnotation(comment.text) ?? []) entry(annotation, undefined, comment.start + 1)
		}
	}
	if (version === undefined) return undefined

	headings.forEach((heading, index) => {
		const total = source.endsWith('\n') ? lines.length - 1 : lines.length
		const next = headings[index + 1]?.line ?? total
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
			for (const annotation of parseAnnotation(comment.text) ?? []) entry(annotation, index, comment.start + 1)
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
	return resolveInstructionEdges({ path: filePath, version, optIn, sections, edges, entries, problems, owned })
}
