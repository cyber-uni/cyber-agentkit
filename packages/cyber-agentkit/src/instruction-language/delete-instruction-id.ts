import { findDeclaration } from './declaration.js'
import { droppedDeclaration } from './declaration-edit.js'
import { writtenAt } from './find-uses.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionReferenceOf } from './overrides.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { changeDeclarations, type InstructionChangeRefusal, movedPaths } from './rewrite-uses.js'
import { normalizedText, replaceSpans, type Span } from './source-text.js'
import { dependentsAcross, type InstructionTraceDependent, type InstructionTraceFile } from './trace-instruction-id.js'

/** What deleting an address in one opted-in file answers (instruction-delete R1 to R5). */
export type InstructionDelete =
	| InstructionNoModel
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionChangeRefusal
	| { status: 'has-dependents'; dependents: Pick<InstructionTraceDependent, 'target' | 'line' | 'mention' | 'key'>[] }

/** What deleting an address after checking named files answers (instruction-delete-across-files R1 to R11). */
export type InstructionDeleteAcross =
	| InstructionNoModel
	| { status: 'rewritten'; text: string; unclear?: string[] }
	| { status: 'not-found' }
	| InstructionChangeRefusal
	| { status: 'has-dependents'; dependents: InstructionTraceDependent[] }

/**
 * Deletes a declared id in an opted-in file so that address no longer names a section or an entry
 * (instruction-delete R1 to R6). Answers `not-opted-in` when the file does not opt in, and `repeated-declaration` when its front matter writes a declaration twice. The given text is not changed.
 */
export function deleteInstructionId(text: string, path: string, address: string): InstructionDelete {
	return deleteInstructionIdAcross(text, path, address)
}

/**
 * Deletes a declared id in an opted-in file after checking every `depends` edge and mention of that file and of each
 * named other file (instruction-delete-across-files R1 to R11). One whose address goes through the id, such as `#a/b` for
 * `a`, is a dependent too. Answers `not-opted-in` when the deleted file does not opt in. A named other file whose front matter writes a declaration twice refuses it, and one that does not
 * opt in adds no dependent. When a dependent remains, no named file is rewritten. The given texts are not changed.
 * `realPath` tells which paths name one file.
 */
export function deleteInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionDeleteAcross {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, normalizedText(text), cites, referenceOf)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	// A heading's anchor is no declaration that can be taken out: only a bold ID or a plugin's claim is.
	const source = normalizedText(text)
	if (droppedDeclaration(source, path, found) === undefined) return { status: 'invalid-id' }
	const dependents = dependentsAcross(
		home,
		others,
		(use) => writtenAt(use, found.idPath) !== undefined,
		undefined,
		(of) => of.kind === found.kind && of.index === found.index,
	)
	if (dependents.length > 0)
		return { status: 'has-dependents', dependents: dependents.map(({ section: _, entry: __, ...one }) => one) }
	const span = droppedDeclaration(source, path, found) as Span
	// The section takes its anchor for the id that goes, so what is under it moves to that path.
	const moved = movedPaths(model, parseInstructionFile(replaceSpans(source, [span]), path) ?? model)
	const changed = changeDeclarations(text, home, others, {
		address: () => undefined,
		idPath: (use) => moved.get(use.idPath) ?? use.idPath,
		edit: (source) => {
			const span = droppedDeclaration(source, path, found)
			return span === undefined ? { status: 'not-found' as const } : replaceSpans(source, [span])
		},
	})
	const unclear = home.unclear.length === 0 ? {} : { unclear: [...home.unclear] }
	return changed.status === 'rewritten' ? { status: 'rewritten', text: changed.text, ...unclear } : changed
}
