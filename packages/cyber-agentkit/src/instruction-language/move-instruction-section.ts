import { followed, under } from './find-uses.js'
import { followOverrides, type InstructionBrokenOverride, type InstructionRewrittenAcross } from './follow-overrides.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionModel } from './instruction-model.js'
import type { InstructionReferenceOf } from './overrides.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { documentTitle, placeSection } from './place-section.js'
import { type InstructionResealed, sealsWithin } from './renew-seals.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { changeDeclarations, type InstructionChangeRefusal, withoutOthers } from './rewrite-uses.js'
import { matchAddress, matchSection } from './section-address.js'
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
	| InstructionBrokenOverride
	| InstructionRewrittenAcross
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
 * `realPath` tells which paths name one file, and `referenceOf` which files are contributions to a reference, so that
 * each override of the changed file changes with it, and one that cannot refuses the change.
 */
export function moveInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	destination?: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionMoveAcross {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, normalizedText(text), cites, referenceOf)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const plan = planMove(model, address, destination)
	if (plan.status !== 'planned') return plan
	const changed = changeDeclarations(text, home, others, {
		address: (use) => followed(use, plan.from, plan.to),
		idPath: (use) => followed(use, plan.from, plan.to) ?? use.idPath,
		once: true,
		resealEdit: (before, after) => sealsWithin(before, plan.section, after, plan.to),
		edit: (rewritten) => placeSection(rewritten, path, plan.section, plan.parent),
	})
	const moved = (idPath: string) => (under(idPath, plan.from) ? `${plan.to}${idPath.slice(plan.from.length)}` : idPath)
	return followOverrides(home, others, changed, { moved })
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

function matchDestination(
	model: InstructionModel,
	destination: string,
): { status: 'found'; index: number } | { status: 'not-found' } | { status: 'ambiguous'; paths: string[] } {
	const match = matchAddress(model, destination)
	if (match.status === 'none' || (match.status === 'found' && match.kind !== 'section')) return { status: 'not-found' }
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	return { status: 'found', index: match.index }
}
