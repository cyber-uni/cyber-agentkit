import { findDeclaration } from './declaration.js'
import { type InstructionRealPath, instructionHome } from './instruction-home.js'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionNoModel, repeatedAmong, whyNoModel } from './repeated-declaration.js'
import { asWritten, type InstructionUse, normalizedText } from './rewrite-uses.js'
import { matchAddress } from './section-address.js'
import { sectionsEnd, subtree } from './shift-headings.js'
import { dependentsAcross, type InstructionTraceDependent, type InstructionTraceFile } from './trace-instruction-id.js'

/** What removing a declaration with its text answers (instruction-delete R11 to R20). */
export type InstructionDeleteText =
	| InstructionNoModel
	/** `text` is the file without the removed text, and `removed` is that text. */
	| { status: 'rewritten'; text: string; removed: string }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'has-dependents'; dependents: InstructionTraceDependent[] }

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
): InstructionDeleteText {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const source = normalizedText(text)
	const home = instructionHome(path, model, others, realPath, source, cites)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	const span = found.kind === 'entry' ? found.range : subtree(model.sections, found.index, sectionsEnd(source, model))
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
	const dependents = dependentsAcross(home, others, (use, file) => stays(use, file) && namesGone(use))
	if (dependents.length > 0)
		return { status: 'has-dependents', dependents: dependents.map(({ section: _, entry: __, ...one }) => one) }
	const before = source.slice(0, span.start)
	let after = source.slice(span.end)
	// Where two blank lines would meet, the ones that followed the removed text go.
	if (/(^|\n)[ \t]*\n$/.test(before)) after = after.replace(/^([ \t]*\n)+/, '')
	return {
		status: 'rewritten',
		text: asWritten(text, `${before}${after}`),
		removed: writtenLines(text, firstLine, lastLine),
	}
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
