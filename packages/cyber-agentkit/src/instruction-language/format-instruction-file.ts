import { type Annotation, isEmptyAnnotation, isPrefixedKey, mergedKeys, renderAnnotation } from './annotations.js'
import { checkInstructionModel, type InstructionCheckProblem } from './check-instruction-file.js'
import { readHeadingRun } from './heading-annotation-run.js'
import type { InstructionModel } from './instruction-model.js'
import { migrateIdKeys } from './migrate-id-keys.js'
import {
	type InstructionLayout,
	type InstructionLayoutComment,
	parseInstructionFile,
	readInstructionLayout,
} from './parse-instruction-file.js'
import { itemColumn } from './read-markdown.js'
import { findRepeatedDeclaration } from './repeated-declaration.js'
import type { InstructionAssetLookup, InstructionFileLookup } from './resolve-edges.js'
import { asWritten, normalizedText } from './source-text.js'

/**
 * A problem that keeps format from writing a file (instruction-format K2): one `checkInstructionFile` reports, the same
 * key in two annotations of one element (`repeated-key`), or a rendering that would change the model (`unsafe-format`).
 */
export type InstructionFormatProblem = Omit<InstructionCheckProblem, 'code'> & {
	code: InstructionCheckProblem['code'] | 'repeated-key' | 'unsafe-format' | 'renamed-address'
}

/** What formatting a file answers. `canonical` carries the text unchanged; `formatted` carries the new text. */
export type InstructionFormat =
	| { status: 'not-opted-in' }
	| { status: 'refused'; problems: InstructionFormatProblem[] }
	/** `problems` warns of each address a migration renamed, which another file may still write. */
	| { status: 'canonical' | 'formatted'; text: string; problems?: InstructionFormatProblem[] }

/** The warning that refuses a file besides every error the check fails on (K2): a tagged comment the model skips. */
const refusingWarnings: readonly string[] = ['unplaced-annotation', 'malformed-annotation']

/** The errors about states, which say nothing about where comments go, so they do not refuse a file. */
const stateCodes: readonly string[] = [
	'state-without-id',
	'invalid-qualifiers',
	'undeclared-qualifier',
	'section-qualifier',
	'missing-state',
	'missing-source',
	'broken-seal',
]

/** One output line: its text and its line ending, or `undefined` for a line format writes, which takes the file's. */
type Row = { text: string; eol?: string }

/** The annotations of one element (the file, a section, or an entry), in file order. */
type Group = { key: string; comments: InstructionLayoutComment[] }

/**
 * The model without its positions or messages, with `id` and `depends` keys ahead of the rest as format writes them
 * and its problems unordered, so two renderings of one file compare equal (R19).
 */
function shape(model: InstructionModel | undefined): string {
	const drop = new Set(['range', 'reach', 'ranges', 'root', 'line', 'startLine', 'endLine', 'start', 'end', 'message'])
	const plain = JSON.parse(JSON.stringify(model ?? null, (key, value) => (drop.has(key) ? undefined : value)))
	// format moves `id` and `depends` ahead of the other keys (R1), which the other keys' order must not hide (R19)
	if (plain?.keys) {
		const order = ['depends', 'plugin', 'seal', 'from']
		const rank = (one: { key: string }) => order.indexOf(one.key) + 1 || order.length + 1
		plain.keys = (plain.keys as { key: string }[])
			.map((one, index) => ({ one, index }))
			.sort((a, b) => rank(a.one) - rank(b.one) || a.index - b.index)
			.map(({ one }) => one)
	}
	// Merging the comments of a block is what clears this one.
	if (plain?.problems)
		plain.problems = (plain.problems as { code: string }[])
			.filter((one) => one.code !== 'multiple-comments')
			.map((one) => JSON.stringify(one))
			.sort()
	// The order the reader set the fields in follows the order a comment writes its keys, which format changes.
	return JSON.stringify(plain, (_, value) =>
		value && typeof value === 'object' && !Array.isArray(value)
			? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
			: value,
	)
}

/** The same key, or a version, in two annotations of one element: format would merge them, so it refuses (K2). */
function repeatedKeys(groups: Group[], model: InstructionModel): InstructionFormatProblem[] {
	const problems: InstructionFormatProblem[] = []
	for (const group of groups) {
		const first = new Map<string, InstructionLayoutComment>()
		for (const comment of group.comments) {
			const annotation = comment.annotation as Annotation
			// The language's lists and records merge (design D16). A tool's key is never joined or dropped.
			const names = new Set([...annotation.keys.map((one) => one.key).filter((key) => !mergedKeys.includes(key))])
			for (const name of names) {
				const earlier = first.get(name)
				if (earlier === undefined) {
					first.set(name, comment)
					continue
				}
				const section =
					comment.target?.kind === 'section'
						? comment.target.section
						: comment.target?.kind === 'entry'
							? model.entries?.[comment.target.entry]?.section
							: undefined
				problems.push({
					severity: 'error',
					code: 'repeated-key',
					message: `\`${name}\` is in the annotation on line ${earlier.start + 1} and again on line ${comment.start + 1} of the same ${comment.target?.kind ?? 'file'}, and format does not merge them`,
					...(section === undefined ? {} : { section }),
					line: comment.start + 1,
				})
			}
		}
	}
	return problems
}

/**
 * Whether a comment before the first heading is a tool's: it holds a key with a dot and is not the one that opts the file
 * in. It stays apart from that one, since such a key in the opt-in comment would be read as the language's own
 * (instruction-model/imports R16, R22).
 */
const isToolComment = ({ annotation, target }: InstructionLayoutComment) =>
	target?.kind === 'file' &&
	annotation !== undefined &&
	annotation.version === undefined &&
	annotation.keys.some(({ key }) => isPrefixedKey(key))

/** The annotations of each element, keyed by what they annotate, in file order; the file's tools have their own group. */
function groupsOf(layout: InstructionLayout): Group[] {
	const groups = new Map<string, InstructionLayoutComment[]>()
	for (const comment of layout.comments) {
		const target = comment.target
		if (!target) continue
		const key =
			target.kind === 'file'
				? isToolComment(comment)
					? 'tool'
					: 'file'
				: target.kind === 'section'
					? `section:${target.section}`
					: `entry:${target.entry}`
		groups.set(key, [...(groups.get(key) ?? []), comment])
	}
	// An empty comment that is alone on its element stays as written; beside another it is merged into it.
	return [...groups]
		.filter(([, comments]) => comments.length > 1 || !isEmptyAnnotation((comments[0] as InstructionLayoutComment).text))
		.map(([key, comments]) => ({ key, comments }))
}

/**
 * Renders the text of an opted-in instruction file in canonical form (instruction-format K1), or says why it does not: it
 * does not opt in, or it is refused (K2) with its problems. Only annotation comments and the blank lines around them
 * change (R5, R6). `lookup` finds the other files its edges name, and `assets` the assets, as `checkInstructionModel`
 * takes them. It is pure.
 */
export function formatInstructionFile(
	text: string,
	path: string,
	lookup?: InstructionFileLookup,
	assets?: InstructionAssetLookup,
): InstructionFormat {
	// A file that still writes the key `id` is migrated first, and then formatted like any other.
	const holdsIdKey = parseInstructionFile(text, path)?.problems.some((one) => one.code === 'removed-id-key')
	if (!holdsIdKey) return formatRead(text, path, lookup, assets)
	const migrated = migrateIdKeys(normalizedText(text), path)
	if (migrated === undefined)
		return {
			status: 'refused',
			problems: [
				{
					severity: 'error',
					code: 'unsafe-format',
					message:
						'a paragraph is named by an `id` that is no bold ID: give it one, such as `**R1**`, and name it by that',
					line: 1,
				},
			],
		}
	const next = asWritten(text, migrated.text)
	const formatted = formatRead(next, path, lookup, assets)
	if (formatted.status === 'refused' || formatted.status === 'not-opted-in') return formatted
	const problems = migrated.renamed.map(({ line, from, to }): InstructionFormatProblem => {
		const now = to === undefined ? 'names nothing now: give that paragraph a bold ID' : `is now \`#${to}\``
		return {
			severity: 'warning',
			code: 'renamed-address',
			message: `\`#${from}\` ${now}; change each reference to it in other files`,
			line,
		}
	})
	return {
		status: formatted.text === text ? 'canonical' : 'formatted',
		text: formatted.text,
		...(problems.length ? { problems } : {}),
	}
}

function formatRead(
	text: string,
	path: string,
	lookup?: InstructionFileLookup,
	assets?: InstructionAssetLookup,
): InstructionFormat {
	const read = readInstructionLayout(text, path)
	if (!read) {
		const repeated = findRepeatedDeclaration(text)
		return repeated ? { status: 'refused', problems: [{ severity: 'error', ...repeated }] } : { status: 'not-opted-in' }
	}
	const { model, layout } = read
	const checked = checkInstructionModel(model, lookup, { assets })
	const groups = groupsOf(layout)
	const all = [...checked.failing, ...checked.warnings]
	const repeated = repeatedKeys(groups, model)
	const refuses = (problem: InstructionFormatProblem) =>
		(problem.severity === 'error' && !stateCodes.includes(problem.code)) || refusingWarnings.includes(problem.code)
	if (all.some(refuses) || repeated.length > 0) {
		const problems: InstructionFormatProblem[] = [...all.filter(refuses), ...repeated].sort((a, b) => a.line - b.line)
		return { status: 'refused', problems }
	}

	const bom = text.startsWith('\uFEFF')
	const raw = bom ? text.slice(1) : text
	// The text's own lines with their endings; the reader splits on the same endings, so line numbers agree (R12).
	const rows: Row[] = []
	const split = /\r\n|\r|\n/g
	let at = 0
	for (let match = split.exec(raw); match; match = split.exec(raw)) {
		rows.push({ text: raw.slice(at, match.index), eol: match[0] })
		at = match.index + match[0].length
	}
	rows.push({ text: raw.slice(at), eol: '' })
	const eol = /\r\n|\r|\n/.exec(raw)?.[0] ?? '\n'
	const blank = (index: number) => (rows[index]?.text.trim() ?? '') === ''

	// What replaces a line, none when it is removed, and what goes before a line.
	const replaced = new Map<number, Row[]>()
	const inserts = new Map<number, Row[]>()
	const replace = (from: number, to: number, by: Row[]) => {
		replaced.set(from, by)
		for (let index = from + 1; index <= to; index++) replaced.set(index, [])
	}
	const comments = layout.comments
	const toolRows = new Set<Row>()
	const toolRow = (one: string): Row => {
		const row = { text: one }
		toolRows.add(row)
		return row
	}

	for (const group of groups) {
		if (group.key === 'file') continue
		if (group.key === 'tool') {
			if (group.comments.some((comment) => comment.trailing !== undefined)) continue
			const [head, ...others] = group.comments as [InstructionLayoutComment, ...InstructionLayoutComment[]]
			const all = group.comments.map((comment) => comment.annotation as Annotation)
			replace(head.start, head.end, [toolRow(renderAnnotation(all))])
			for (const comment of others) {
				replace(comment.start, comment.end, [])
				// The blank lines before one that goes would stand beside those after it.
				for (let index = comment.start - 1; index > head.end && blank(index); index--) replaced.set(index, [])
			}
			continue
		}
		// An annotation with text after its `-->` keeps its element's annotations as written (R26).
		if (group.comments.some((comment) => comment.trailing !== undefined)) continue
		const first = group.comments[0] as InstructionLayoutComment
		const last = group.comments.at(-1) as InstructionLayoutComment
		const anchor = first.anchor
		// A comment that is not an annotation and follows the same element stays where it is, byte for byte (R6, R27). The
		// annotations sit in a run of comment lines, as the reader reads them (instruction-model R42): from the first comment
		// the element takes to the last of the comment lines right after its last annotation.
		const same = (comment: InstructionLayoutComment) =>
			!comment.annotation && JSON.stringify(comment.anchor) === JSON.stringify(anchor)
		// A line that ends a comment that is not an annotation: format adds or removes no line after one (R42).
		const afterComment = (index: number) => comments.some((comment) => !comment.annotation && comment.end === index)
		let start = first.start
		for (;;) {
			// no blank line before a list item's annotation (R5), as after a loose list item, unless a comment precedes it (R42)
			if (anchor?.kind === 'list-item' && start - 1 >= layout.body && blank(start - 1) && !afterComment(start - 2)) {
				replaced.set(start - 1, [])
				start--
				continue
			}
			const before = comments.find((comment) => comment.end === start - 1 && same(comment))
			if (!before) break
			start = before.start
		}
		let end = last.end
		for (let after = comments.find((comment) => comment.start === end + 1 && same(comment)); after; ) {
			end = after.end
			after = comments.find((comment) => comment.start === end + 1 && same(comment))
		}
		if (anchor?.kind === 'heading') {
			const run = readHeadingRun(layout.lines, anchor.last + 1)
			const lastComment = run.comments.at(-1)
			if (lastComment) {
				start = Math.min(start, run.start)
				end = Math.max(end, lastComment.end)
			}
		}
		// A line that is neither blank nor a comment between the element and its last annotation never reaches here: the
		// check refuses the file as `unplaced-annotation` first (E15).
		const indent = anchor?.kind === 'list-item' ? ' '.repeat(itemColumn(layout.lines[anchor.line] as string)) : ''
		// The merged annotation takes the place of the block's first one, and the others go (R1, R27).
		const merged = renderAnnotation(group.comments.map((comment) => comment.annotation as Annotation))
		for (const comment of group.comments)
			replace(comment.start, comment.end, comment === first ? [{ text: `${indent}${merged}` }] : [])
		if (anchor?.kind !== 'heading') continue
		// One blank line between a heading and its comments, and none inside the run (heading-block R1, R4).
		const gap = anchor.last + 1
		if (gap === start) inserts.set(start, [{ text: '' }])
		else replace(gap, start - 1, [{ text: '' }])
		for (let index = start; index <= end; index++) if (blank(index)) replaced.set(index, [])
		// After the last comment, keep a blank line when the source had one, and write none when it had none
		// (heading-block R2). Extra blank lines collapse to one. The end of the file is handled below.
		let next = end + 1
		while (next < rows.length && blank(next)) next++
		if (next >= rows.length) continue
		if (next > end + 1) replace(end + 1, next - 1, [{ text: '' }])
	}

	// The file annotation of a file that opts in with the comment form (R2, R20, R23).
	const fileComments = groups.find((group) => group.key === 'file')?.comments ?? []
	let fileRow: Row | undefined
	const removed = new Set<number>()
	if (fileComments.length > 0 && !fileComments.some((comment) => comment.trailing !== undefined)) {
		fileRow = { text: renderAnnotation(fileComments.map((comment) => comment.annotation as Annotation)) }
		for (const comment of fileComments) {
			for (let index = comment.start; index <= comment.end; index++) removed.add(index)
			// The blank lines after the comment go with it when they would otherwise stand where it was: after a blank line, at
			// the start of the body, or before the heading, where the comment goes back with its own blank line (R23). A comment
			// between two lines of text keeps them apart.
			let next = comment.end + 1
			while (next < rows.length && blank(next)) next++
			if (
				comment.start === layout.body ||
				(comment.start - 1 >= layout.body && blank(comment.start - 1)) ||
				next === layout.headings[0]?.line
			)
				for (let index = comment.end + 1; index < next; index++) removed.add(index)
		}
	}

	const out: Row[] = []
	const heading = layout.headings[0]?.line
	const preambleEnd = heading ?? rows.length
	let textBefore = false
	const ofTool = (index: number) =>
		comments.some((one) => isToolComment(one) && one.trailing === undefined && index >= one.start && index <= one.end)
	if (fileRow) {
		for (let index = layout.body; index < preambleEnd; index++)
			if (!removed.has(index) && !blank(index) && !ofTool(index)) textBefore = true
	}
	for (let index = 0; index < rows.length; index++) {
		if (fileRow && index === layout.body && (!textBefore || heading === undefined)) {
			out.push(fileRow, { text: '' })
			// the blank lines before the first text or heading give way to the one after the comment
			while (index < preambleEnd && (removed.has(index) || blank(index))) index++
			if (index >= rows.length) break
		}
		// with text before the heading, the comment goes right before it, with the one blank line Prettier writes (R23)
		if (fileRow && textBefore && heading !== undefined && index === heading) out.push(fileRow, { text: '' })
		if (removed.has(index)) continue
		// One blank line between a tool's comment and the heading, as after the file's own comment (R23).
		if (index === heading && toolRows.has(out.at(-1) as Row)) out.push({ text: '' })
		out.push(...(inserts.get(index) ?? []), ...(replaced.get(index) ?? [rows[index] as Row]))
	}
	// One line ending at the end of the file, and no blank line before it (R5, R22).
	while (out.length > 0 && (out.at(-1) as Row).text.trim() === '') out.pop()
	const end = out.at(-1)
	if (end && !end.eol) out[out.length - 1] = { text: end.text }
	const rendered = `${bom ? '\uFEFF' : ''}${out.map((row) => `${row.text}${row.eol ?? eol}`).join('')}`
	if (rendered === text) return { status: 'canonical', text }
	// Format never changes what the file means: the rendered text is parsed again, the only parse besides the input's own, and a
	// rendering whose model differs from the input's `model` is refused (R19, R25).
	if (shape(parseInstructionFile(rendered, path)) !== shape(model))
		return {
			status: 'refused',
			problems: [
				{
					severity: 'error',
					code: 'unsafe-format',
					message: 'formatting would change what the file reads to, so it is left as written',
					// the problem is of the whole file, not of one annotation (E14), so it sits on the first line
					line: 1,
				},
			],
		}
	return { status: 'formatted', text: rendered }
}
