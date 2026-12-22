import { deleteInstructionId } from './delete-instruction-id.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { followed, placeSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import type { InstructionUnlocatedEdge } from './parse-instruction-tree.js'
import { ambiguousUse, asWritten, normalizedText, rewriteOthers, rewriteUses } from './rewrite-uses.js'
import { matchSection } from './section-address.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

/** What merging two sections in one opted-in file answers (instruction-merge R1 to R7). */
export type InstructionMerge =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-merge' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/** One named other file whose text an across-files merge rewrote. */
export type InstructionMergeFile = {
	path: string
	text: string
}

/** What merging two sections across named files answers (instruction-merge-across-files R1 to R14). */
export type InstructionMergeAcross =
	| { status: 'rewritten'; text: string; others: InstructionMergeFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-merge' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/**
 * Merges two declared sections of the same parent: keeps the first id, places the second section
 * under the first, drops the second id, and rewrites every same-file `depends` edge that named
 * either section or a declaration under the second (instruction-merge R1 to R8).
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function mergeInstructionSection(
	text: string,
	path: string,
	keep: string,
	from: string,
): InstructionMerge | undefined {
	const source = normalizedText(text)
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const plan = planMerge(model, keep, from)
	if (plan.status !== 'planned') return plan
	const home = { path, model }
	const rewritten = rewriteUses(source, path, home, (use) => followed(use, plan.from, plan.kept))
	if (typeof rewritten !== 'string') return rewritten
	const placed = placeSection(rewritten, path, plan.fromIndex, plan.keptIndex)
	if (typeof placed !== 'string') return placed
	const dropped = deleteInstructionId(placed, path, `${plan.kept}/${plan.id}`)
	if (dropped === undefined || dropped.status === 'has-dependents') return { status: 'not-found' }
	if (dropped.status !== 'rewritten') return dropped
	const after = parseInstructionFile(dropped.text, path)
	if (after?.problems.some((problem) => problem.code === 'duplicate-id')) return { status: 'duplicate-id' }
	const paths = after === undefined ? undefined : ambiguousUse(source, dropped.text, path, home, after)
	if (paths !== undefined) return { status: 'ambiguous', paths }
	return { status: 'rewritten', text: asWritten(text, dropped.text) }
}

/**
 * Merges two declared sections of the same parent and rewrites every `depends` edge that named the dropped section,
 * or a declaration under it, in that file and in each named other file (instruction-merge-across-files R1 to R14).
 * Answers `undefined` when the merged file does not opt in. A named other file that does not opt in is left as written.
 * When the merge is refused, no named file is rewritten. The given texts are not changed.
 */
export function mergeInstructionSectionAcross(
	text: string,
	path: string,
	keep: string,
	from: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionMergeAcross | undefined {
	const merged = mergeInstructionSection(text, path, keep, from)
	if (merged?.status !== 'rewritten') return merged
	const model = parseInstructionFile(text, path) as InstructionModel
	const plan = planMerge(model, keep, from)
	if (plan.status !== 'planned') return plan
	const rewritten = rewriteOthers({ path, model }, merged.text, others, (use) => followed(use, plan.from, plan.kept))
	return Array.isArray(rewritten) ? { ...merged, others: rewritten } : rewritten
}

type MergePlan = {
	status: 'planned'
	keptIndex: number
	fromIndex: number
	/** The id path of the section that stays, and of the one merged into it, whose own id is `id`. */
	kept: string
	from: string
	id: string
}

function planMerge(
	model: InstructionModel,
	keep: string,
	from: string,
): MergePlan | Exclude<InstructionMerge, { status: 'rewritten' }> {
	const kept = matchSection(model.sections, keep)
	if (kept.status === 'none') return { status: 'not-found' }
	if (kept.status === 'ambiguous') return { status: 'ambiguous', paths: kept.paths }
	const source = matchSection(model.sections, from)
	if (source.status === 'none') return { status: 'not-found' }
	if (source.status === 'ambiguous') return { status: 'ambiguous', paths: source.paths }
	if (kept.index === source.index) return { status: 'invalid-merge' }
	const keptSection = model.sections[kept.index]
	const fromSection = model.sections[source.index]
	if (keptSection?.idPath === undefined || fromSection?.idPath === undefined || fromSection.id === undefined)
		return { status: 'not-found' }
	if (parentPath(keptSection) !== parentPath(fromSection)) return { status: 'invalid-merge' }
	const placedPath = `${keptSection.idPath}/${fromSection.id}`
	if ([...model.sections, ...(model.entries ?? [])].some((one) => one.idPath === placedPath))
		return { status: 'duplicate-id' }
	return {
		status: 'planned',
		keptIndex: kept.index,
		fromIndex: source.index,
		kept: keptSection.idPath,
		from: fromSection.idPath,
		id: fromSection.id,
	}
}

function parentPath(section: InstructionSection): string | undefined {
	if (section.idPath === undefined) return undefined
	return section.idPath.includes('/') ? section.idPath.slice(0, section.idPath.lastIndexOf('/')) : undefined
}
