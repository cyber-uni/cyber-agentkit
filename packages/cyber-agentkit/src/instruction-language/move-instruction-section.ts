import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import type { InstructionUnlocatedEdge } from './parse-instruction-tree.js'
import {
	ambiguousUse,
	asWritten,
	type InstructionUse,
	normalizedText,
	rewriteOthers,
	rewriteUses,
} from './rewrite-uses.js'
import { matchAddress, matchSection } from './section-address.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

const headingPattern = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const fencePattern = /^ {0,3}(`{3,}|~{3,})/

/** What moving a section in one opted-in file answers (instruction-move R1 to R7). */
export type InstructionMove =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-destination' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/** One named other file whose text an across-files move rewrote. */
export type InstructionMoveFile = {
	path: string
	text: string
}

/** What moving a section across named files answers (instruction-move-across-files R1 to R13). */
export type InstructionMoveAcross =
	| { status: 'rewritten'; text: string; others: InstructionMoveFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-destination' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/**
 * Moves a declared section and the subsections under it under another parent of the same opted-in file
 * (instruction-move R1 to R8). `destination` is a section address, or omitted for the file root.
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function moveInstructionSection(
	text: string,
	path: string,
	address: string,
	destination?: string,
): InstructionMove | undefined {
	const source = normalizedText(text)
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const plan = planMove(model, address, destination)
	if (plan.status !== 'planned') return plan
	const home = { path, model }
	const rewritten = rewriteUses(source, path, home, (use) => followed(use, plan.from, plan.to))
	if (typeof rewritten !== 'string') return rewritten
	const placed = placeSection(rewritten, path, plan.section, plan.parent)
	if (typeof placed !== 'string') return placed
	const after = parseInstructionFile(placed, path)
	const paths = after === undefined ? undefined : ambiguousUse(source, placed, path, home, after)
	if (paths !== undefined) return { status: 'ambiguous', paths }
	return { status: 'rewritten', text: asWritten(text, placed) }
}

/**
 * Moves a declared section in an opted-in file and rewrites every `depends` edge that named a declaration in the moved
 * text, in that file and in each named other file (instruction-move-across-files R1 to R13). Answers `undefined` when
 * the moved file does not opt in. A named other file that does not opt in is left as written. When the move is refused,
 * no named file is rewritten. The given texts are not changed.
 */
export function moveInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	destination?: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionMoveAcross | undefined {
	const moved = moveInstructionSection(text, path, address, destination)
	if (moved?.status !== 'rewritten') return moved
	const model = parseInstructionFile(text, path) as InstructionModel
	const plan = planMove(model, address, destination)
	if (plan.status !== 'planned') return plan
	const rewritten = rewriteOthers({ path, model }, moved.text, others, (use) => followed(use, plan.from, plan.to))
	return Array.isArray(rewritten) ? { ...moved, others: rewritten } : rewritten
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
	if (duplicates(model, section, parent)) return { status: 'duplicate-id' }
	return {
		status: 'planned',
		section: moved.index,
		...(dest === undefined ? {} : { parent: dest.index }),
		from: section.idPath,
		to: parent?.idPath === undefined ? section.id : `${parent.idPath}/${section.id}`,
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
	const sections = parseInstructionFile(source, path)?.sections
	const section = sections?.[index]
	if (sections === undefined || section === undefined) return { status: 'not-found' }
	const parent = parentIndex === undefined ? undefined : sections[parentIndex]
	const bounds = subtree(sections, index, source.length)
	const block = adjustHeadings(
		source.slice(bounds.start, bounds.end),
		(parent === undefined ? rootLevel(sections, index) : parent.level + 1) - section.level,
	)
	if (block === undefined) return { status: 'invalid-level' }
	const end = parentIndex === undefined ? source.length : subtree(sections, parentIndex, source.length).end
	const without = `${source.slice(0, bounds.start)}${source.slice(bounds.end)}`
	return place(without, end > bounds.start ? end - (bounds.end - bounds.start) : end, block)
}

/** The heading level that puts a section at the end of the file under no section with an id, or its own when that does. */
function rootLevel(sections: InstructionSection[], index: number): number {
	const section = sections[index] as InstructionSection
	const inside = `${section.idPath}/`
	const levels = sections
		.filter((one) => one !== section && one.idPath !== undefined && !one.idPath.startsWith(inside))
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

function under(path: string, ancestor: string): boolean {
	return path === ancestor || path.startsWith(`${ancestor}/`)
}

function duplicates(
	model: InstructionModel,
	section: InstructionSection,
	parent: InstructionSection | undefined,
): boolean {
	const parentPath = parent?.idPath
	return model.sections.some((other) => {
		if (other.id !== section.id || other.idPath === undefined || other.idPath === section.idPath) return false
		const otherParent = other.idPath.includes('/') ? other.idPath.slice(0, other.idPath.lastIndexOf('/')) : undefined
		return otherParent === parentPath
	})
}

export function subtree(
	sections: InstructionSection[],
	index: number,
	fileEnd: number,
): { start: number; end: number } {
	const section = sections[index] as InstructionSection
	const next = sections.slice(index + 1).find((one) => one.level <= section.level)
	return { start: section.range.start, end: next?.range.start ?? fileEnd }
}

export function adjustHeadings(block: string, delta: number): string | undefined {
	if (delta === 0) return block
	const lines = block.split('\n')
	let fence: string | undefined
	const next = lines.map((line) => {
		const fenceMark = fencePattern.exec(line)
		if (fenceMark) {
			const mark = fenceMark[1] as string
			fence = fence === undefined ? mark[0] : fence === mark[0] ? undefined : fence
			return line
		}
		if (fence !== undefined) return line
		const heading = headingPattern.exec(line)
		if (heading === null) return line
		const level = (heading[1] as string).length + delta
		if (level < 1 || level > 6) return undefined
		return `${'#'.repeat(level)}${line.slice((heading[1] as string).length)}`
	})
	if (next.some((line) => line === undefined)) return undefined
	return next.join('\n')
}

function place(text: string, at: number, block: string): string {
	const before = text.slice(0, at)
	const after = text.slice(at)
	const lead = before.length === 0 || before.endsWith('\n') ? '' : '\n'
	const tail = block.endsWith('\n') || after.length === 0 ? '' : '\n'
	return `${before}${lead}${block}${tail}${after}`
}
