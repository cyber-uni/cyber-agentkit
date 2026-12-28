import type { Declaration } from './declaration.js'
import { followed, type InstructionUse, under } from './find-uses.js'
import { followOverrides, type InstructionBrokenOverride, type InstructionRewrittenAcross } from './follow-overrides.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'
import type { InstructionReferenceOf } from './overrides.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { placeSection } from './place-section.js'
import type { InstructionResealed } from './renew-seals.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { changeDeclarations, type InstructionChangeRefusal, withoutOthers } from './rewrite-uses.js'
import { matchSection } from './section-address.js'
import { normalizedText } from './source-text.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

/** What merging two sections in one opted-in file answers (instruction-merge R1 to R7). */
export type InstructionMerge =
	| InstructionNoModel
	| { status: 'rewritten'; text: string; resealed?: InstructionResealed[] }
	| { status: 'not-found' }
	| { status: 'invalid-merge' }
	| { status: 'invalid-level' }
	| InstructionChangeRefusal

/** One named other file whose text an across-files merge rewrote. */
export type InstructionMergeFile = {
	path: string
	text: string
}

/** What merging two sections across named files answers (instruction-merge-across-files R1 to R14). */
export type InstructionMergeAcross =
	| InstructionNoModel
	| InstructionBrokenOverride
	| InstructionRewrittenAcross
	| { status: 'not-found' }
	| { status: 'invalid-merge' }
	| { status: 'invalid-level' }
	| InstructionChangeRefusal

/**
 * Merges two declared sections of the same parent: keeps the first id, places the second section
 * under the first, drops the second id, and rewrites every same-file `depends` edge that named
 * either section or a declaration under the second (instruction-merge R1 to R8).
 * Answers `not-opted-in` when the file does not opt in, and `repeated-declaration` when its front matter writes a declaration twice. The given text is not changed.
 */
export function mergeInstructionSection(text: string, path: string, keep: string, from: string): InstructionMerge {
	return withoutOthers(mergeInstructionSectionAcross(text, path, keep, from))
}

/**
 * Merges two declared sections of the same parent and rewrites every `depends` edge that named the dropped section,
 * or a declaration under it, in that file and in each named other file (instruction-merge-across-files R1 to R14).
 * Answers `not-opted-in` when the merged file does not opt in. A named other file whose front matter writes a declaration twice refuses it, and one that does not opt in is left as written.
 * When the merge is refused, no named file is rewritten. The given texts are not changed.
 * `realPath` tells which paths name one file, and `referenceOf` which files are contributions to a reference, so that
 * each override of the changed file changes with it, and one that cannot refuses the change.
 */
export function mergeInstructionSectionAcross(
	text: string,
	path: string,
	keep: string,
	from: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionMergeAcross {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, normalizedText(text), cites, referenceOf)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const plan = planMerge(model, keep, from)
	if (plan.status !== 'planned') return plan
	// The merged section keeps its heading, so what named it names the section that stays, and what it holds moves with it.
	const merged = (use: InstructionUse) => {
		if (use.idPath === plan.from.idPath) return plan.kept
		if (plan.from.namespace !== undefined) return undefined
		return followed(use, plan.from.idPath, `${plan.kept}/${plan.from.id}`)
	}
	const changed = changeDeclarations(text, home, others, {
		address: merged,
		idPath: (use) => merged(use) ?? use.idPath,
		once: true,
		edit: (rewritten) => placeSection(rewritten, path, plan.from.index, plan.keptIndex),
	})
	// What named the merged section names the one that stays, but its text is under it.
	const moved = (idPath: string) =>
		plan.from.namespace === undefined && under(idPath, plan.from.idPath)
			? `${plan.kept}/${plan.from.id}${idPath.slice(plan.from.idPath.length)}`
			: idPath
	return followOverrides(home, others, changed, { moved })
}

type MergePlan = {
	status: 'planned'
	/** The section that stays, by its index in `sections`, and its id path. */
	keptIndex: number
	kept: string
	/** The section merged into it. */
	from: Declaration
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
		kept: keptSection.idPath,
		from: {
			kind: 'section',
			index: source.index,
			id: fromSection.id,
			idPath: fromSection.idPath,
			range: fromSection.range,
			...(fromSection.namespace === undefined ? {} : { namespace: fromSection.namespace }),
		},
	}
}

function parentPath(section: InstructionSection): string | undefined {
	if (section.idPath === undefined) return undefined
	return section.idPath.includes('/') ? section.idPath.slice(0, section.idPath.lastIndexOf('/')) : undefined
}
