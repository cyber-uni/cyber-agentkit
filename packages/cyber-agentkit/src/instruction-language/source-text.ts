/** A replacement: the text that takes the place of `start` to `end`. */
export type Span = { start: number; end: number; text: string }

/** The text the parser reads: line breaks as `\n`, and no byte order mark. */
export function normalizedText(text: string): string {
	return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

/**
 * `next`, a rewrite of `normalizedText(original)`, with the byte order mark and the line breaks `original` has. In a file
 * that mixes line breaks a line keeps its own, and a new line takes the one most lines have.
 */
export function asWritten(original: string, next: string): string {
	const mark = original.startsWith('\uFEFF') ? '\uFEFF' : ''
	const written = [...original.slice(mark.length).matchAll(/([^\r\n]*)(\r\n|\r|\n)/g)].map(([, line, ending]) => ({
		line: line as string,
		ending: ending as string,
	}))
	const counts = new Map<string, number>()
	for (const { ending } of written) counts.set(ending, (counts.get(ending) ?? 0) + 1)
	const [usual = '\n'] = [...counts].sort((a, b) => b[1] - a[1]).map(([ending]) => ending)
	if (counts.size < 2) return `${mark}${usual === '\n' ? next : next.replace(/\n/g, usual)}`
	const lines = next.split('\n')
	const last = lines.pop() as string
	// The lines before and after the change keep their place; between them, a line is found by its text.
	const most = Math.min(lines.length, written.length)
	let head = 0
	while (head < most && lines[head] === written[head]?.line) head++
	let tail = 0
	while (tail < most - head && lines.at(-1 - tail) === written.at(-1 - tail)?.line) tail++
	const byText = new Map<string, string[]>()
	for (const { line, ending } of written.slice(head, written.length - tail))
		byText.set(line, [...(byText.get(line) ?? []), ending])
	const endingOf = (line: string, index: number) => {
		if (index < head || lines.length === written.length) return written[index]?.ending
		const fromEnd = lines.length - index
		return fromEnd <= tail ? written.at(-fromEnd)?.ending : byText.get(line)?.shift()
	}
	return `${mark}${lines.map((line, index) => `${line}${endingOf(line, index) ?? usual}`).join('')}${last}`
}

/** `source` with each span replaced. The spans do not overlap. */
export function replaceSpans(source: string, spans: readonly Span[]): string {
	return [...spans]
		.sort((a, b) => b.start - a.start)
		.reduce((next, span) => `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`, source)
}

/**
 * Where a part of the file sits in the LF-normalized text, with a leading BOM dropped: character offsets from 0 (UTF-16
 * code units, end exclusive) and 1-based lines, `endLine` the line the last character is on.
 */
export type InstructionRange = { start: number; end: number; startLine: number; endLine: number }

/** Where a key is written: the key with its value, the value as a whole, and each item, in the order of the values. */
export type InstructionKeyRanges = {
	/** From the key's name to the end of its value. */
	range: InstructionRange
	/** The value as written, with its commas and without the space around it, and without the quotes YAML puts on it. */
	valueRange: InstructionRange
	itemRanges: InstructionRange[]
}
