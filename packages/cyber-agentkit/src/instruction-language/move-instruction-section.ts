import { type InstructionUse, under } from './find-uses.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionResealed, sealsWithin } from './renew-seals.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { changeDeclarations, type InstructionChangeRefusal, withoutOthers } from './rewrite-uses.js'
import { matchAddress, matchSection } from './section-address.js'
import { sectionsEnd, shiftHeadings, subtreeEnd } from './shift-headings.js'
import { normalizedText } from './source-text.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

/** What moving a section in one opted-in file answers (instruction-move R1 to R7). */
export type InstructionMove =
	| InstructionNoModel
	| { status: 'rewritten'; text: string; resealed?: InstructionResealed[] }
	| { status: 'not-found' }
	| { status: 'invalid-destination' }
	| { status: 'invalid-level' }
	| InstructionChangeRefusal

/** One named other file whose text an across-files move rewrote. */
export type InstructionMoveFile = {
	path: string
	text: string
}

/** What moving a section across named files answers (instruction-move-across-files R1 to R13). */
export type InstructionMoveAcross =
	| InstructionNoModel
	| { status: 'rewritten'; text: string; others: InstructionMoveFile[]; resealed?: InstructionResealed[] }
	| { status: 'not-found' }
	| { status: 'invalid-destination' }
	| { status: 'invalid-level' }
	| InstructionChangeRefusal

/**
 * Moves a declared section and the subsections under it under another parent of the same opted-in file
 * (instruction-move R1 to R8). `destination` is a section address, or omitted for the file root.
 * Answers `not-opted-in` when the file does not opt in, and `repeated-declaration` when its front matter writes a declaration twice. The given text is not changed.
 */
export function moveInstructionSection(
	text: string,
	path: string,
	address: string,
	destination?: string,
): InstructionMove {
	return withoutOthers(moveInstructionSectionAcross(text, path, address, destination))
}

/**
 * Moves a declared section in an opted-in file and rewrites every `depends` edge and mention that named a declaration in
 * the moved text, in that file and in each named other file (instruction-move-across-files R1 to R13). Answers
 * `not-opted-in` when the moved file does not opt in. A named other file whose front matter writes a declaration twice refuses it, and one that does not opt in is left as written. When the
 * move is refused, no named file is rewritten. The given texts are not changed.
 * `realPath` tells which paths name one file.
 */
export function moveInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	destination?: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
): InstructionMoveAcross {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, normalizedText(text), cites)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const plan = planMove(model, address, destination)
	if (plan.status !== 'planned') return plan
	return changeDeclarations(text, home, others, {
		address: (use) => followed(use, plan.from, plan.to),
		idPath: (use) => followed(use, plan.from, plan.to) ?? use.idPath,
		once: true,
		resealEdit: (before, after) => sealsWithin(before, plan.section, after, plan.to),
		edit: (rewritten) => placeSection(rewritten, path, plan.section, plan.parent),
	})
}

/** The full id path a use has once what is at `from` is at `to`, when the use names a declaration there. */
export function followed(use: InstructionUse, from: string, to: string): string | undefined {
	return under(use.idPath, from) ? `${to}${use.idPath.slice(from.length)}` : undefined
}

type MovePlan = {
	status: 'planned'
	/** The indexes in `sections` of the section to move and of its new parent; no parent is the file root. */
	section: number
	parent?: number
	/** The id path of the section now, and after the move. */
	from: string
	to: string
}

function planMove(
	model: InstructionModel,
	address: string,
	destination: string | undefined,
): MovePlan | Exclude<InstructionMove, { status: 'rewritten' }> {
	const moved = matchSection(model.sections, address)
	if (moved.status === 'none') return { status: 'not-found' }
	if (moved.status === 'ambiguous') return { status: 'ambiguous', paths: moved.paths }
	const section = model.sections[moved.index]
	if (section?.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	const dest = destination === undefined ? undefined : matchDestination(model, destination)
	if (dest !== undefined && dest.status !== 'found') return dest
	const parent = dest === undefined ? undefined : model.sections[dest.index]
	if (parent !== undefined && (parent.idPath === undefined || under(parent.idPath, section.idPath)))
		return { status: 'invalid-destination' }
	// A plugin's claim is the whole path, so it stays wherever the section goes.
	const own = section.idPath.slice(section.idPath.lastIndexOf('/') + 1)
	const above = parent ?? documentTitle(model.sections)
	const to =
		section.namespace !== undefined
			? section.idPath
			: above?.idPath === undefined || above === section
				? own
				: `${above.idPath}/${own}`
	if (to !== section.idPath && [...model.sections, ...(model.entries ?? [])].some((one) => one.idPath === to))
		return { status: 'duplicate-id' }
	return {
		status: 'planned',
		section: moved.index,
		...(dest === undefined ? {} : { parent: dest.index }),
		from: section.idPath,
		to,
	}
}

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
function documentTitle(sections: readonly InstructionSection[]): InstructionSection | undefined {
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

function matchDestination(
	model: InstructionModel,
	destination: string,
): { status: 'found'; index: number } | { status: 'not-found' } | { status: 'ambiguous'; paths: string[] } {
	const match = matchAddress(model, destination)
	if (match.status === 'none' || (match.status === 'found' && match.kind !== 'section')) return { status: 'not-found' }
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	return { status: 'found', index: match.index }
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
