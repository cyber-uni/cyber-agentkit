import {
	annotationFrameSpans,
	annotationItemSpans,
	coreKeys,
	isPrefixedKey,
	parseAnnotation,
	reservedSyntax,
	splitCommas,
	withoutKey,
} from './annotations.js'
import { type DeclarationIndex, findDeclaration } from './declaration.js'
import { withHeadingComment } from './heading-annotation-run.js'
import type { InstructionModel } from './instruction-model.js'
import { type InstructionLayoutComment, readInstructionLayout } from './parse-instruction-file.js'
import { itemColumn } from './read-markdown.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { asWritten, normalizedText } from './rewrite-uses.js'

/** What setting or removing one key of a declaration answers (instruction-annotate R1 to R7). */
export type InstructionAnnotate =
	| InstructionNoModel
	| { status: 'rewritten' | 'unchanged'; text: string }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	/** `id` is changed by a rename or a delete; any other bare name is the language's to define, and `check` warns of it. */
	| { status: 'invalid-key' }
	/** The value would not read back as the items given, such as one that holds a `;`. */
	| { status: 'invalid-value' }
	/** The declaration holds the key more than once, on these lines, so which one to change is the author's choice. */
	| { status: 'repeated-key'; lines: number[] }
	/** No place for the annotation leaves the rest of the file saying what it did, such as in an unclosed code block. */
	| { status: 'unplaceable' }

/**
 * Sets one annotation key of a declared section or entry to `items`, or removes the key when there are none
 * (instruction-annotate R1 to R7). It writes into the declaration's own annotation, or adds one where the language places
 * it, with blank lines around it as format writes them. All other text stays, and the result is read back before it is
 * answered. The given text is not changed.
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
	if (read === undefined) return whyNoModel(text, path)
	if (key === 'id' || !(coreKeys.includes(key) || isPrefixedKey(key))) return { status: 'invalid-key' }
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
	const annotation = `<!-- ail ${key}: ${value} -->`
	if (items.length > 0 && !holds(annotation, key, items)) return { status: 'invalid-value' }
	if ((times[0]?.items ?? []).join('\n') === items.join('\n')) return { status: 'unchanged', text }
	const comment = holding[0] ?? own[0]
	const drafts =
		comment !== undefined
			? replaced(lines, comment, items.length === 0 ? withoutKey(comment.text, key) : withKey(comment.text, key, value))
			: found.kind === 'section'
				? [withHeadingComment(lines, (headings[found.index]?.last ?? 0) + 1, annotation)]
				: withItemComment(lines, found.range, annotation)
	for (const written of drafts.map((draft) => draft.join('\n'))) {
		const after = readInstructionLayout(written, path)?.model
		if (after && readsBack(read.model, after, { before: source, after: written }, found, key, items))
			return { status: 'rewritten', text: asWritten(text, written) }
	}
	return { status: 'unplaceable' }
}

/** Whether an annotation of one key reads as exactly these items, and could be written over one line. */
function holds(annotation: string, key: string, items: readonly string[]): boolean {
	const parsed = parseAnnotation(annotation)
	const [only, ...more] = parsed?.keys ?? []
	return (
		only?.key === key &&
		more.length === 0 &&
		only.items.join('\n') === items.join('\n') &&
		reservedSyntax(only).length === 0 &&
		!/[\n;]|--/.test(items.join())
	)
}

/** The text with each closed comment taken out, found with string checks as `readComment` does. */
function withoutComments(text: string): string {
	let kept = ''
	let at = 0
	for (;;) {
		const start = text.indexOf('<!--', at)
		const end = start < 0 ? -1 : text.indexOf('-->', start + 4)
		if (end < 0) return kept + text.slice(at)
		kept += text.slice(at, start)
		at = end + 3
	}
}

/** Whether the declaration now holds the key as asked, and the file says all else that it did, with no new problem. */
function readsBack(
	before: InstructionModel,
	after: InstructionModel,
	texts: { before: string; after: string },
	{ kind, index }: DeclarationIndex,
	key: string,
	items: readonly string[],
): boolean {
	const owns = (one: { section?: number; entry?: number }) =>
		kind === 'section' ? one.section === index && one.entry === undefined : one.entry === index
	const values =
		key === 'depends'
			? after.edges.filter(owns).map((edge) => edge.group ?? edge.target)
			: [
					...after.keys.filter((one) => one.key === key && owns(one)).flatMap((one) => one.values),
					...recorded(after, { kind, index }, key),
				]
	const said = (model: InstructionModel, text: string) =>
		JSON.stringify([
			// Annotations aside, each declaration covers the text it did.
			[...model.sections, ...(model.entries ?? [])].map(({ idPath, range }) => [
				// A claim renames its section and what is under it.
				key === 'plugin' ? undefined : idPath,
				withoutComments(text.slice(range.start, range.end)).replace(/\s+/g, ' ').trim(),
			]),
			(model.mentions ?? []).map(({ target, section, entry }) => [target, section, entry]),
			model.edges
				.filter((one) => key !== 'depends' || !owns(one))
				.map(({ target, section, entry }) => [target, section, entry]),
			model.keys
				.filter((one) => one.key !== key || !owns(one))
				.map((one) => [one.key, one.values, one.section, one.entry]),
		])
	const known = before.problems.map((one) => one.code)
	const added = after.problems.filter(({ code }) => {
		const at = known.indexOf(code)
		if (at >= 0) known.splice(at, 1)
		// `instruction check` reports an edge that leads nowhere; the thing it names may be written next.
		return at < 0 && code !== 'unresolved-edge'
	})
	return (
		[...new Set(values)].join('\n') === [...new Set(items)].join('\n') &&
		said(before, texts.before) === said(after, texts.after) &&
		added.length === 0
	)
}

/** The value of a record the model holds on the declaration itself, not among its `keys`. */
function recorded(model: InstructionModel, { kind, index }: DeclarationIndex, key: string): string[] {
	const one = kind === 'section' ? model.sections[index] : model.entries?.[index]
	if (one === undefined) return []
	if (key === 'from' && one.from !== undefined) return splitCommas(one.from).map(({ text }) => text.trim())
	const section = kind === 'section' ? model.sections[index] : undefined
	if (key === 'seal' && section?.seal !== undefined) return [section.seal]
	if (key === 'plugin' && section?.namespace !== undefined) return [section.idPath as string]
	return []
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

/**
 * The lines with a comment's text replaced. A comment replaced by nothing takes its own lines with it, or else leaves one
 * blank line, for where it was what kept the text after it apart.
 */
function replaced(lines: readonly string[], comment: InstructionLayoutComment, next: string): string[][] {
	const written = lines.slice(comment.start, comment.end + 1).join('\n')
	const at = written.indexOf(comment.text)
	const line = `${written.slice(0, at)}${next}${written.slice(at + comment.text.length)}`
	const kept = line.trim() === '' ? [[], ['']] : [[line]]
	return kept.map((middle) => [...lines.slice(0, comment.start), ...middle, ...lines.slice(comment.end + 1)])
}

/**
 * The lines with a comment after the last line of a list item, indented to the item's text, or else after a blank line,
 * for an item that ends in HTML, which only a blank line ends.
 */
function withItemComment(
	lines: readonly string[],
	range: { startLine: number; endLine: number },
	comment: string,
): string[][] {
	const line = `${' '.repeat(itemColumn(lines[range.startLine - 1] ?? ''))}${comment}`
	return [[line], ['', line]].map((added) => [
		...lines.slice(0, range.endLine),
		...added,
		...lines.slice(range.endLine),
	])
}
