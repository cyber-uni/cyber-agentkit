import { annotationFrameSpans } from './annotations.js'
import { frontMatterAil, isDeclarationKey } from './front-matter.js'
import { type InstructionLayoutComment, readInstructionLayout } from './parse-instruction-file.js'
import { declaresShortKey } from './short-keys.js'

/** A stretch of a text as character offsets, the end excluded. */
type TextSpan = { start: number; end: number }

/** The quick look: a text that holds none of these declares nothing. */
const mayDeclare = /(?:imports|implements)\./

/** The comment that opts a file in: the first one before the first heading that carries a version (instruction-model R51). */
export function optInComment(comments: readonly InstructionLayoutComment[]): InstructionLayoutComment | undefined {
	return comments.find((comment) => comment.target?.kind === 'file' && comment.annotation?.version !== undefined)
}

/** What to cut of an opt-in comment to take out its declarations, each with one of the `;` beside it. */
function declaredParts(comment: string): TextSpan[] {
	const frame = annotationFrameSpans(comment)
	if (frame === undefined) return []
	const ends = [...frame.semicolons.map(({ start }) => start), frame.close.start]
	const parts = ends.map((end, index) => {
		const start = index === 0 ? frame.open.end : (frame.semicolons[index - 1] as TextSpan).end
		const part = comment.slice(start, end).trim()
		return { start, end, blank: part === '', declares: declaresShortKey(part) }
	})
	const lastKept = parts.map(({ blank, declares }) => !blank && !declares).lastIndexOf(true)
	const endsDeclaring = parts.slice(lastKept + 1).some(({ declares }) => declares)
	return parts.flatMap(({ start, end, blank, declares }, index) => {
		// A `;` that ends the comment after a declaration goes with it.
		if (!declares && !(blank && endsDeclaring && index > lastKept)) return []
		if (index < lastKept) return [{ start, end: end + 1 }]
		// After the last part that stays, the `;` before the part goes with it.
		return [{ start: start - 1, end: start + comment.slice(start, end).trimEnd().length }]
	})
}

/**
 * Where an opted-in file writes its declarations of short keys (instruction-model K18), as offsets into its text with
 * LF line ends and no byte order mark. None when the file does not opt in or declares nothing. `given` is the front
 * matter to read in place of the text's own, as `parseInstructionFile` takes it.
 */
export function declarationSpans(text: string, given?: Record<string, unknown>): TextSpan[] {
	if (!mayDeclare.test(text)) return []
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const read = readInstructionLayout(source, '', given)
	if (read === undefined) return []
	if (read.model.optIn === 'frontmatter')
		return given === undefined ? (frontMatterAil(source)?.declarations ?? []).map(({ whole }) => whole) : []
	const comment = optInComment(read.layout.comments)
	if (comment === undefined) return []
	const line = read.layout.lines.slice(0, comment.start).reduce((at, one) => at + one.length + 1, 0)
	const at = source.indexOf(comment.text, line)
	return declaredParts(comment.text).map((part) => ({ start: at + part.start, end: at + part.end }))
}

/**
 * The text of an opted-in file without its declarations of short keys, so an edit to them alone leaves it the same to a
 * reader that takes any run of whitespace as one space. As many spaces as were cut stand at the end of the line a cut
 * ends on, so the text after that line keeps its place. A file that declares nothing is answered as it is given, byte
 * for byte; any other has LF line ends and no byte order mark.
 */
export function withoutDeclarations(text: string, given?: Record<string, unknown>): string {
	const spans = declarationSpans(text, given)
	if (spans.length === 0) return text
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	let out = ''
	let at = 0
	let owed = 0
	const copyTo = (end: number) => {
		const piece = source.slice(at, end)
		const line = piece.indexOf('\n')
		out += owed > 0 && line >= 0 ? `${piece.slice(0, line)}${' '.repeat(owed)}${piece.slice(line)}` : piece
		if (line >= 0) owed = 0
	}
	for (const span of spans) {
		copyTo(span.start)
		owed += span.end - span.start
		at = span.end
	}
	copyTo(source.length)
	return out + ' '.repeat(owed)
}

/** Front matter without the declarations of short keys in its `metadata`; the same object when it holds none. */
export function withoutDeclarationKeys(front: Record<string, unknown>): Record<string, unknown> {
	const metadata = front['metadata']
	if (typeof metadata !== 'object' || metadata === null || Array.isArray(metadata)) return front
	const entries = Object.entries(metadata)
	const kept = entries.filter(([key]) => !isDeclarationKey(key))
	return kept.length === entries.length ? front : { ...front, metadata: Object.fromEntries(kept) }
}
