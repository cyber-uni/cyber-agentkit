import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { readInstructionLayout } from './parse-instruction-file.js'
import { replaceSpans, type Span } from './rewrite-uses.js'

/** The end of the text sections can hold: the end of the file, or the start of a managed region there. */
export function sectionsEnd(source: string, model: Pick<InstructionModel, 'trailingRegion'>): number {
	return model.trailingRegion?.start ?? source.length
}

/** The index after the last subsection of a section. */
export function subtreeEnd(sections: readonly InstructionSection[], index: number): number {
	const level = sections[index]?.level ?? 0
	const next = sections.findIndex((one, at) => at > index && one.level <= level)
	return next < 0 ? sections.length : next
}

/** The text of a section and of the subsections under it. */
export function subtree(
	sections: readonly InstructionSection[],
	index: number,
	fileEnd: number,
): { start: number; end: number } {
	const section = sections[index] as InstructionSection
	return { start: section.range.start, end: sections[subtreeEnd(sections, index)]?.range.start ?? fileEnd }
}

/**
 * Changes the level of the headings `from` to `to` (exclusive) by `delta`; `undefined` when one would leave 1 to 6. Only
 * a line the parser reads as a heading changes. An underlined heading below level 2 is written with `#`.
 */
export function shiftHeadings(
	source: string,
	path: string,
	from: number,
	to: number,
	delta: number,
): string | undefined {
	if (delta === 0) return source
	const read = readInstructionLayout(source, path)
	if (read === undefined) return undefined
	const { lines, headings } = read.layout
	const spans: Span[] = []
	for (let index = from; index < to; index++) {
		const section = read.model.sections[index] as InstructionSection
		const heading = headings[index] as { line: number; last: number }
		const level = section.level + delta
		if (level < 1 || level > 6) return undefined
		const { start } = section.range
		const title = lines[heading.line] as string
		if (heading.last === heading.line) {
			const mark = start + title.indexOf('#')
			spans.push({ start: mark, end: mark + section.level, text: '#'.repeat(level) })
			continue
		}
		const underline = lines[heading.last] as string
		const end = start + title.length + 1 + underline.length
		const text =
			level <= 2
				? `${title}\n${underline.replace(/[=-]/g, level === 1 ? '=' : '-')}`
				: `${'#'.repeat(level)} ${title.trim()}`
		spans.push({ start, end, text })
	}
	return replaceSpans(source, spans)
}
