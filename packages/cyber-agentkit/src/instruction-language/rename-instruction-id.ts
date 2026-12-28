import { findDeclaration } from './declaration.js'
import { declaresByLabel, renamedDeclaration } from './declaration-edit.js'
import { renamedAddress, under } from './find-uses.js'
import { followOverrides, type InstructionBrokenOverride, type InstructionRewrittenAcross } from './follow-overrides.js'
import { isIdentifier } from './identifier.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionReferenceOf } from './overrides.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { everySeal, type InstructionResealed } from './renew-seals.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { changeDeclarations, type InstructionChangeRefusal, withoutOthers } from './rewrite-uses.js'
import { addressSegment, headingAnchor } from './section-address.js'
import { normalizedText, replaceSpans } from './source-text.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

const claimNamePattern = new RegExp(`^${addressSegment}$`, 'u')

/** What renaming an address in one opted-in file answers (instruction-rename R1 to R6). */
export type InstructionRename =
	| InstructionNoModel
	| { status: 'rewritten'; text: string; resealed?: InstructionResealed[] }
	| { status: 'not-found' }
	| InstructionChangeRefusal

/** One named other file whose text an across-files rename rewrote. */
export type InstructionRenameFile = {
	path: string
	text: string
}

/** What renaming an address across named files answers (instruction-rename-across-files R1 to R12). */
export type InstructionRenameAcross =
	| InstructionNoModel
	| InstructionBrokenOverride
	| InstructionRewrittenAcross
	| { status: 'not-found' }
	| InstructionChangeRefusal

/**
 * Renames a declared id in an opted-in file and rewrites every same-file `depends` edge and mention whose address goes
 * through it (instruction-rename R1 to R7). Answers `not-opted-in` when the file does not opt in, and `repeated-declaration` when its front matter writes a declaration twice. The given text is not
 * changed.
 */
export function renameInstructionId(text: string, path: string, address: string, nextId: string): InstructionRename {
	return withoutOthers(renameInstructionIdAcross(text, path, address, nextId))
}

/**
 * Renames a declared id in an opted-in file and rewrites every `depends` edge and mention whose address goes through it,
 * in that file and in each named other file (instruction-rename-across-files R1 to R12). Answers `not-opted-in` when the
 * renamed file does not opt in. A named other file whose front matter writes a declaration twice refuses it, and one that does not opt in is left as written. When the rename is refused,
 * no named file is rewritten. The given texts are not changed.
 * `realPath` tells which paths name one file, and `referenceOf` which files are contributions to a reference, so that
 * each override of the changed file changes with it, and one that cannot refuses the change.
 */
export function renameInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	nextId: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionRenameAcross {
	const source = normalizedText(text)
	const model = parseInstructionFile(source, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, source, cites, referenceOf)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	// A section named by its heading's anchor is renamed by writing its new heading text, or a bold ID.
	const byAnchor = found.kind === 'section' && found.namespace === undefined && !declaresByLabel(source, path, found)
	const nextSegment = byAnchor && !isIdentifier(nextId) ? headingAnchor(nextId) : nextId
	if (nextSegment === undefined || /[\r\n]/.test(nextId)) return { status: 'invalid-id' }
	if (!byAnchor && !validNext(found.kind, declaresByLabel(source, path, found), nextId)) return { status: 'invalid-id' }
	// The declaration's own segment is the last of its path, which for a plugin's claim follows the namespace.
	const nextPath = `${found.idPath.slice(0, -found.id.length)}${nextSegment}`
	if ([...model.sections, ...(model.entries ?? [])].some((one) => one.idPath === nextPath))
		return { status: 'duplicate-id' }
	const nextPathOf = (idPath: string) =>
		under(idPath, found.idPath) ? `${nextPath}${idPath.slice(found.idPath.length)}` : idPath
	const changed = changeDeclarations(text, home, others, {
		bare: 'renamed',
		resealEdit: everySeal,
		address: (use) => renamedAddress(use, found.idPath, nextSegment),
		idPath: (use) => nextPathOf(use.idPath),
		edit: (rewritten) => {
			const span = renamedDeclaration(rewritten, path, found, nextId)
			return span === undefined ? { status: 'not-found' as const } : replaceSpans(rewritten, [span])
		},
	})
	const renamed = { kind: found.kind, id: found.id, idPath: found.idPath, nextId }
	return followOverrides(home, others, changed, { moved: nextPathOf, renamed })
}

function validNext(kind: 'section' | 'entry', identifier: boolean, nextId: string): boolean {
	if (identifier || kind === 'entry') return isIdentifier(nextId)
	return claimNamePattern.test(nextId)
}
