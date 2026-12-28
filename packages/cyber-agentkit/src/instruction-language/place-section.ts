import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { sectionsEnd, shiftHeadings, subtreeEnd } from './shift-headings.js'

/**
 * Places a section and the subsections under it at the end of another section, or of the file, with the heading levels
 * that place gives them. Rewrites no edge. Takes and answers normalized text.
 */
export function placeSection(
	source: string,
	path: string,
	index: number,
	parentIndex: number | undefined,
): string | { status: 'not-found' } | { status: 'invalid-level' } {
	const before = parseInstructionFile(source, path)?.sections
	const section = before?.[index]
	if (before === undefined || section === undefined) return { status: 'not-found' }
	const parent = parentIndex === undefined ? undefined : before[parentIndex]
	const level = parent === undefined ? rootLevel(before, index) : parent.level + 1
	const text = shiftHeadings(source, path, index, subtreeEnd(before, index), level - section.level)
	if (text === undefined) return { status: 'invalid-level' }
	// The places are read again: a changed level changes the length of the text and what each section holds.
	const model = parseInstructionFile(text, path) as InstructionModel
	const fileEnd = sectionsEnd(text, model)
	const start = (model.sections[index] as InstructionSection).range.start
	const stop = model.sections[subtreeEnd(before, index)]?.range.start ?? fileEnd
	const last = parentIndex === undefined ? before.length : subtreeEnd(before, parentIndex)
	const end = model.sections[last]?.range.start ?? fileEnd
	const block = text.slice(start, stop)
	const without = `${text.slice(0, start)}${text.slice(stop)}`
	return place(without, end > start ? end - block.length : end, block)
}

/** The one level-1 heading a file starts with, which holds the whole document: moving to the file root stays in it. */
export function documentTitle(sections: readonly InstructionSection[]): InstructionSection | undefined {
	const [first] = sections
	return first?.level === 1 && sections.filter((one) => one.level === 1).length === 1 ? first : undefined
}

/** The heading level that puts a section at the end of the file under no section with an id, or its own when that does. */
function rootLevel(sections: InstructionSection[], index: number): number {
	const section = sections[index] as InstructionSection
	const inside = `${section.idPath}/`
	const title = documentTitle(sections)
	const levels = sections
		.filter((one) => one !== section && one !== title && !one.idPath?.startsWith(inside))
		.map((one) => one.level)
	return Math.min(section.level, ...levels)
}

function place(text: string, at: number, block: string): string {
	const before = text.slice(0, at)
	const after = text.slice(at)
	const placed = `${before}${joint(before, block)}${block}`
	return `${placed}${joint(placed, after)}${after}`
}

/** The line breaks to put between two texts so that what starts the second is not read into the end of the first. */
function joint(before: string, after: string): string {
	if (before === '' || after === '') return ''
	const has = /\n*$/.exec(before)?.[0].length ?? 0
	// Only a `#` heading can follow a paragraph with no blank line between.
	return '\n'.repeat(Math.max(0, (/^ {0,3}#/.test(after) ? 1 : 2) - has))
}
