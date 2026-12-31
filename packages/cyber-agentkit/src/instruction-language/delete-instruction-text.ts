import { findDeclaration } from './declaration.js'
import type { InstructionUse } from './find-uses.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionModel } from './instruction-model.js'
import type { InstructionReferenceOf } from './overrides.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { matchAddress } from './section-address.js'
import { sectionsEnd, subtree } from './shift-headings.js'
import { asWritten, normalizedText } from './source-text.js'
import { dependentsAcross, type InstructionTraceDependent, type InstructionTraceFile } from './trace-instruction-id.js'

/** What removing a declaration with its text answers (instruction-delete R11 to R22). */
export type InstructionDeleteText =
	| InstructionNoModel
	/** `text` is the file without the removed text, and `removed` is that text. */
	| { status: 'rewritten'; text: string; removed: string; unclear?: string[] }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'has-dependents'; dependents: InstructionTraceDependent[] }
	/** The text that stays would not read as it does now, such as a list item that becomes part of a paragraph. */
	| { status: 'changes-kept-text' }

/**
 * Removes the whole entry an address names in an opted-in file, or the whole section with everything under it, and the
 * comments that describe something there. Refused while a `depends` edge, a mention, or a cited use outside that text
 * names a declaration in it; every such use is listed. The given text is not changed.
 */
export function deleteInstructionText(text: string, path: string, address: string): InstructionDeleteText {
	return deleteInstructionTextAcross(text, path, address)
}

/**
 * The same, after also checking the uses in each named other file (instruction-delete-across-files R16 to R22). A named
 * file that does not opt in adds no use. No named other file is ever rewritten.
 */
export function deleteInstructionTextAcross(
	text: string,
	path: string,
	address: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionDeleteText {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const source = normalizedText(text)
	const home = instructionHome(path, model, others, realPath, source, cites, referenceOf)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	const regions = regionsOf(source, path)
	const span =
		found.kind === 'entry'
			? found.range
			: withoutLeadIn(source, subtree(model.sections, found.index, sectionsEnd(source, model)), regions)
	// What is in the text goes by where it is written: an id path does not nest one entry in another.
	const gone = declaredWithin(model, span)
	const firstLine = lineOf(source, span.start)
	const lastLine = lineOf(source, span.end - 1)
	const stays = (use: InstructionUse, file?: InstructionTraceFile) =>
		file !== undefined || use.edge.line < firstLine || use.edge.line > lastLine
	const namesGone = (use: InstructionUse) => {
		const match = matchAddress(home.model, use.address)
		return match.status === 'found' && gone.has(`${match.kind} ${match.index}`)
	}
	const dependents = dependentsAcross(
		home,
		others,
		(use, file) => stays(use, file) && namesGone(use),
		undefined,
		(of) => gone.has(`${of.kind} ${of.index}`),
	)
	if (dependents.length > 0)
		return { status: 'has-dependents', dependents: dependents.map(({ section: _, entry: __, ...one }) => one) }
	const before = source.slice(0, span.start)
	let after = source.slice(span.end)
	// Where two blank lines would meet, the ones that followed the removed text go.
	if (/(^|\n)[ \t]*\n$/.test(before)) after = after.replace(/^([ \t]*\n)+/, '')
	const next = `${before}${after}`
	const splits = regions.some(({ begin, end }) => within(span, begin) !== within(span, end))
	if (splits || !readsAsBefore(source, next, path, span)) return { status: 'changes-kept-text' }
	return {
		status: 'rewritten',
		text: asWritten(text, next),
		removed: writtenLines(text, firstLine, lastLine),
		...(home.unclear.length === 0 ? {} : { unclear: [...home.unclear] }),
	}
}

/** A comment on lines of its own, not indented as one of a list item is, that is no annotation of the language, at the very end of a text. */
const trailingComment = /(?<=\n)<!--(?!\s*ail\s)(?:(?!-->)[\s\S])*-->[ \t]*\n$/

/** Where the two comments of each managed region start: `<name>:begin` and the `<name>:end` that closes it. */
type Region = { begin: number; end: number }

const regionMarker = /^<!--\s*(\S+?):(begin|end)\s*-->$/

/** The managed regions of a file, as instruction-model R40 reads one. A comment with no partner makes none. */
function regionsOf(source: string, path: string): Region[] {
	const open = new Map<string, number[]>()
	const regions: Region[] = []
	const read = ({ kind, range, children }: InstructionTreeNode) => {
		const marker = kind === 'html' ? regionMarker.exec(source.slice(range.start, range.end).trim()) : null
		if (marker !== null) {
			const [, name, side] = marker as unknown as [string, string, string]
			const begins = open.get(name) ?? []
			open.set(name, begins)
			const begin = side === 'end' ? begins.pop() : undefined
			if (side === 'begin') begins.push(range.start)
			else if (begin !== undefined) regions.push({ begin, end: range.start })
		}
		children.forEach(read)
	}
	const tree = parseInstructionTree(source, path)
	if (tree !== undefined) read(tree.root)
	return regions
}

const within = (span: { start: number; end: number }, at: number) => at >= span.start && at < span.end

/**
 * A section's text without the comments that sit right above the next heading, which lead into what follows. The end of
 * a region that began in the section goes with it.
 */
function withoutLeadIn(
	source: string,
	span: { start: number; end: number },
	regions: readonly Region[],
): { start: number; end: number } {
	if (span.end >= source.length) return span
	let end = span.end
	for (;;) {
		const comment = trailingComment.exec(source.slice(span.start, end))
		if (comment === null) return { start: span.start, end }
		const at = span.start + comment.index
		if (regions.some((region) => region.end === at && within(span, region.begin))) return { start: span.start, end }
		end = at
	}
}

/**
 * Whether the text that stays reads as it did: the same Markdown blocks and links, and each section, entry, and edge
 * with the same id, state, and annotations.
 */
function readsAsBefore(source: string, next: string, path: string, span: { start: number; end: number }): boolean {
	const before = parseInstructionTree(source, path)
	const after = parseInstructionTree(next, path)
	if (before === undefined || after === undefined) return false
	const kept = ({ start, end }: { start: number; end: number }) => start < span.start || end > span.end
	// A block is told with the blocks it is in, so that one that moves into a list item is seen. A list is told by its
	// items, so that two lists left side by side may become one.
	const blocks = (node: InstructionTreeNode, counts: (node: InstructionTreeNode) => boolean, within = ''): string[] => {
		const at = node.kind === 'list' ? within : `${within}/${node.kind}`
		return [
			...(node.kind !== 'list' && counts(node) ? [at] : []),
			...node.children.flatMap((child) => blocks(child, counts, at)),
		]
	}
	if (blocks(before.root, ({ range }) => kept(range)).join() !== blocks(after.root, () => true).join()) return false
	const was = records(before.model, ({ start }) => start < span.start || start >= span.end)
	const now = records(after.model, () => true)
	return was.length === now.length && was.every((one, index) => same(one, now[index] as Read))
}

type Read = { idPath?: string | undefined; facts: string }

/** Each section and entry, with what is said of it: its state, its source, its seal, its edges, and its keys. */
function records(model: InstructionModel, kept: (range: { start: number; end: number }) => boolean): Read[] {
	const of = (kind: 'section' | 'entry', declared: InstructionModel['sections'] | InstructionModel['entries'] = []) =>
		declared.flatMap((one, index): Read[] => {
			if (!kept(one.range)) return []
			const holds = (held: { section?: number; entry?: number }) =>
				kind === 'entry' ? held.entry === index : held.entry === undefined && held.section === index
			const facts = [
				one.state,
				'qualifiers' in one ? one.qualifiers : undefined,
				one.from,
				'seal' in one ? one.seal : undefined,
				model.edges.filter(holds).map(({ target }) => target),
				model.keys.filter(holds).map(({ key, values }) => [key, values]),
			]
			return [{ idPath: one.idPath, facts: JSON.stringify([kind, facts]) }]
		})
	return [...of('section', model.sections), ...of('entry', model.entries)]
}

/** A declaration that had no id may gain one, as a repeated id does once the first is gone, and is then read whole. */
function same(before: Read, after: Read): boolean {
	if (before.idPath === undefined && after.idPath !== undefined) return true
	return before.facts === after.facts && before.idPath === after.idPath
}

/** Every section and entry that starts in the text, each as its kind and index in the model. */
function declaredWithin(model: InstructionModel, span: { start: number; end: number }): ReadonlySet<string> {
	const within = (kind: string, declared: readonly { range: { start: number } }[]) =>
		declared.flatMap(({ range }, index) =>
			range.start >= span.start && range.start < span.end ? [`${kind} ${index}`] : [],
		)
	return new Set([...within('section', model.sections), ...within('entry', model.entries ?? [])])
}

/** The 1-based line a place of the normalized text is on. */
function lineOf(source: string, at: number): number {
	return source.slice(0, at).split('\n').length
}

/** The lines `first` to `last` of a file, with the line breaks it has there. */
function writtenLines(text: string, first: number, last: number): string {
	const lines = text.replace(/^\uFEFF/, '').match(/[^\r\n]*(\r\n|\r|\n)|[^\r\n]+$/g) ?? []
	return lines.slice(first - 1, last).join('')
}
