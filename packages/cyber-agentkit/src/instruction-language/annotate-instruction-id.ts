import { annotationFrameSpans, annotationItemSpans, parseAnnotation, parseKey, splitItems } from './annotations.js'
import { findDeclaration } from './declaration.js'
import { withHeadingComment } from './heading-annotation-run.js'
import type { InstructionModel } from './instruction-model.js'
import { type InstructionLayoutComment, readInstructionLayout } from './parse-instruction-file.js'
import { itemColumn } from './read-markdown.js'
import { asWritten, normalizedText } from './rewrite-uses.js'

/** What setting or removing one key of a declaration answers (instruction-annotate R1 to R7). */
export type InstructionAnnotate =
	| { status: 'not-opted-in' }
	| { status: 'rewritten' | 'unchanged'; text: string }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	/** `id` is changed by a rename or a delete, and any other text is no key. */
	| { status: 'invalid-key' }
	/** The value would not read back as the items given, such as one that holds a `;`. */
	| { status: 'invalid-value' }
	/** Two annotations of the declaration hold the key, so which one to change is the author's choice. */
	| { status: 'repeated-key'; lines: number[] }

/**
 * Sets one annotation key of a declared section or entry to `items`, or removes the key when there are none
 * (instruction-annotate R1 to R7). It writes into the declaration's own annotation, or adds one where the language places
 * it. Every other character stays, and the result is read back before it is answered. The given text is not changed.
 */
export function annotateInstructionId(
	text: string,
	path: string,
	address: string,
	key: string,
	items: readonly string[],
): InstructionAnnotate {
	const source = normalizedText(text)
	const read = readInstructionLayout(source, path)
	if (read === undefined) return { status: 'not-opted-in' }
	if (key === 'id' || parseKey(key) === undefined) return { status: 'invalid-key' }
	const found = findDeclaration(read.model, address)
	if (found.status !== 'found') return found
	const { lines, headings, comments } = read.layout
	const own = comments.filter(
		({ target }) =>
			(target?.kind === 'section' && found.kind === 'section' && target.section === found.index) ||
			(target?.kind === 'entry' && found.kind === 'entry' && target.entry === found.index),
	)
	const holding = own.filter((comment) => comment.annotation?.keys.some((one) => one.key === key))
	const times = holding.flatMap((one) => one.annotation?.keys.filter((part) => part.key === key) ?? [])
	if (times.length > 1) return { status: 'repeated-key', lines: holding.map((comment) => comment.start + 1) }
	const value = items.join(', ')
	if (splitItems(value).join('\n') !== items.join('\n') || /[\n;]|--/.test(value)) return { status: 'invalid-value' }
	const comment = holding[0] ?? own[0]
	if (items.length === 0 && holding.length === 0) return { status: 'unchanged', text }
	const next =
		comment !== undefined
			? replaced(lines, comment, items.length === 0 ? withoutKey(comment.text, key) : withKey(comment.text, key, value))
			: found.kind === 'section'
				? withHeadingComment(lines, (headings[found.index]?.last ?? 0) + 1, `<!-- ail ${key}: ${value} -->`)
				: withItemComment(lines, found.range, `<!-- ail ${key}: ${value} -->`)
	const written = next.join('\n')
	if (written === source) return { status: 'unchanged', text }
	const after = readInstructionLayout(written, path)?.model
	if (after === undefined || !readsBack(read.model, after, found, key, items)) return { status: 'invalid-value' }
	return { status: 'rewritten', text: asWritten(text, written) }
}

/** Whether the declaration now holds the key as asked, and nothing else is declared or reported otherwise than before. */
function readsBack(
	before: InstructionModel,
	after: InstructionModel,
	{ kind, index, idPath }: { kind: 'section' | 'entry'; index: number; idPath: string },
	key: string,
	items: readonly string[],
): boolean {
	const paths = (model: InstructionModel) =>
		[...model.sections, ...(model.entries ?? [])].flatMap((one) => one.idPath ?? []).join('\n')
	const others = (model: InstructionModel) =>
		model.problems
			.map((one) => one.code)
			.filter((code) => code !== 'unresolved-edge')
			.sort()
			.join('\n')
	const declared = kind === 'section' ? after.sections[index] : after.entries?.find((one) => one.idPath === idPath)
	const at = kind === 'section' ? index : after.entries?.findIndex((one) => one.idPath === idPath)
	const owns = (one: { section?: number; entry?: number }) =>
		kind === 'section' ? one.section === at && one.entry === undefined : one.entry === at
	const values =
		key === 'depends'
			? [...new Set(after.edges.filter(owns).map((edge) => edge.group ?? edge.target))]
			: after.keys.filter((one) => one.key === key && owns(one)).flatMap((one) => one.values)
	return (
		declared?.idPath === idPath &&
		values.join('\n') === [...new Set(items)].join('\n') &&
		paths(before) === paths(after) &&
		others(before) === others(after)
	)
}

/** The comment with the key set: its value replaced where it stands, or the key added as the last one. */
function withKey(comment: string, key: string, value: string): string {
	const at = parseAnnotation(comment)?.keys.findIndex((one) => one.key === key) ?? -1
	const items = annotationItemSpans(comment)?.[at]?.items ?? []
	const first = items[0]
	const last = items.at(-1)
	if (first && last) return `${comment.slice(0, first.start)}${value}${comment.slice(last.end)}`
	const close = annotationFrameSpans(comment)?.close.start ?? comment.length
	const body = comment.slice(0, close).trimEnd()
	return `${body}${body.endsWith(';') ? '' : ';'} ${key}: ${value}${comment.slice(body.length)}`
}

/** The comment without the key, or nothing when it holds no other part. */
function withoutKey(comment: string, key: string): string {
	const parsed = parseAnnotation(comment)
	const frame = annotationFrameSpans(comment)
	const span = annotationItemSpans(comment)?.[parsed?.keys.findIndex((one) => one.key === key) ?? -1]
	if (!parsed || !frame || !span) return comment
	if (parsed.keys.length === 1 && parsed.version === undefined && !parsed.malformed?.length) return ''
	const start = span.keySpan.start
	const end = span.items.at(-1)?.end ?? span.keySpan.end
	const after = frame.semicolons.find((mark) => mark.start >= end)
	if (after) return `${comment.slice(0, start)}${comment.slice(after.end).trimStart()}`
	const before = frame.semicolons.filter((mark) => mark.end <= start).at(-1)
	return `${comment.slice(0, before?.start ?? start)}${comment.slice(end)}`
}

/** The lines with a comment's text replaced; a comment replaced by nothing takes its own lines with it. */
function replaced(lines: readonly string[], comment: InstructionLayoutComment, next: string): string[] {
	const written = lines.slice(comment.start, comment.end + 1).join('\n')
	const at = written.indexOf(comment.text)
	const line = `${written.slice(0, at)}${next}${written.slice(at + comment.text.length)}`
	return [...lines.slice(0, comment.start), ...(line.trim() === '' ? [] : [line]), ...lines.slice(comment.end + 1)]
}

/** The lines with a comment on the last line of a list item, indented to the item's text. */
function withItemComment(
	lines: readonly string[],
	range: { startLine: number; endLine: number },
	comment: string,
): string[] {
	const indent = ' '.repeat(itemColumn(lines[range.startLine - 1] ?? ''))
	return [...lines.slice(0, range.endLine), `${indent}${comment}`, ...lines.slice(range.endLine)]
}
