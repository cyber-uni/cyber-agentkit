import { normalizeInstructionText } from 'cyber-agentkit/instruction-language'

/** A position as LSP counts it: a 0-based line and a UTF-16 offset in it. */
export type Position = { line: number; character: number }

/**
 * A document as the parser reads it, and the way back to the editor's positions. The parser's offsets are into the text
 * with its byte order mark dropped and every line break as `\n`, so the lines are the editor's, and only the first line
 * differs, by the mark.
 */
export function sourceText(text: string) {
	const mark = text.startsWith('\uFEFF') ? 1 : 0
	const source = normalizeInstructionText(text)
	const lines = source.split('\n')
	const starts: number[] = []
	let at = 0
	for (const line of lines) {
		starts.push(at)
		at += line.length + 1
	}
	const lineAt = (offset: number) => {
		let low = 0
		let high = starts.length - 1
		while (low < high) {
			const middle = Math.ceil((low + high) / 2)
			if ((starts[middle] as number) <= offset) low = middle
			else high = middle - 1
		}
		return low
	}
	const position = (line: number, character: number): Position => ({
		line,
		character: line === 0 ? character + mark : character,
	})
	return {
		source,
		lines,
		position,
		/** The offset into `source` of a position of the editor, kept inside its line. */
		offsetAt: ({ line, character }: Position) => {
			const at = Math.min(Math.max(line, 0), lines.length - 1)
			const offset = at === 0 ? character - mark : character
			return (starts[at] as number) + Math.min(Math.max(offset, 0), (lines[at] as string).length)
		},
		positionAt: (offset: number) => position(lineAt(offset), offset - (starts[lineAt(offset)] as number)),
	}
}

/**
 * Where an edit that ends at `end` and adds `close` has to end: an editor that pairs `<` with `>` leaves a `>` behind an
 * open comment, which goes once the comment is closed.
 */
export function closedEnd(source: string, end: number, close: string): number {
	const at = source.indexOf('\n', end)
	const lineEnd = at < 0 ? source.length : at
	return close.endsWith('-->') && /^[ \t]*>[ \t]*$/.test(source.slice(end, lineEnd)) ? lineEnd : end
}

/** What may have to close what the writer has left open at `offset`, the least first. */
export function closings(source: string, offset: number): string[] {
	const front = /^---\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(source)?.[0].length ?? 0
	if (offset < front) return ['', '"', "'", ']', '"]', "']"]
	const commented = source.lastIndexOf('<!--', offset - 1) > source.lastIndexOf('-->', offset - 1)
	return commented ? ['', ' -->', ']', '] -->'] : ['', ']']
}
