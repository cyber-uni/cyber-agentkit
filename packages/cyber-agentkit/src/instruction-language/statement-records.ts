import { annotateInstructionId, type InstructionAnnotate } from './annotate-instruction-id.js'
import { findDeclaration } from './declaration.js'
import type { InstructionSection } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import type { StatementState } from './states.js'

/** What is recorded about the state of a section or a statement. */
export type InstructionStatement =
	| InstructionNoModel
	| {
			status: 'found'
			kind: 'section' | 'entry'
			idPath: string
			/** Its own state, else that of the nearest section above it; absent when it makes no claim. */
			state?: StatementState
			/** Who or what that state came from (the key `from`), as recorded where the state is written. */
			from?: string
			/** The id path of the section the state is written on, when it is not its own. */
			inheritedFrom?: string
	  }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }

/**
 * Looks up the state of the section or statement an address names, and who or what it came from. Text with a bold ID
 * stands for itself, so it takes no state from above; a section named by its anchor takes the nearest one above it.
 */
export function findStatementSource(text: string, path: string, address: string): InstructionStatement {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	const own = found.kind === 'section' ? model.sections[found.index] : model.entries?.[found.index]
	const answer = { status: 'found' as const, kind: found.kind, idPath: found.idPath }
	if (own?.state !== undefined)
		return { ...answer, state: own.state, ...(own.from === undefined ? {} : { from: own.from }) }
	// A bold ID stands for itself, whatever is above it.
	if (found.kind === 'entry' || found.id !== headingAnchorId(model.sections[found.index])) return answer
	let level = model.sections[found.index]?.level ?? 1
	for (let index = found.index - 1; index >= 0; index--) {
		const above = model.sections[index] as InstructionSection
		if (above.level >= level) continue
		level = above.level
		if (above.state !== undefined)
			return {
				...answer,
				state: above.state,
				...(above.from === undefined ? {} : { from: above.from }),
				...(above.idPath === undefined ? {} : { inheritedFrom: above.idPath }),
			}
	}
	return answer
}

/** The id of a section that no bold ID names, which is the one that takes a state from above. */
function headingAnchorId(section: InstructionSection | undefined): string | undefined {
	return section === undefined || /^\*\*[A-Z]{1,3}\d+(?:\.\d+)*\*\*/.test(section.heading) ? undefined : section.id
}

/** What sealing a section answers. */
export type InstructionSeal = InstructionAnnotate | { status: 'not-settled' }

/**
 * Writes the `seal` of a section whose state is approved, decided, or accepted: the fingerprint of the text the state
 * covers now. Renewing a seal says the owner confirmed that text, so only call it on their answer.
 */
export function sealInstructionSection(text: string, path: string, address: string): InstructionSeal {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	const covered = found.kind === 'section' ? model.sections[found.index]?.covered : undefined
	if (covered === undefined) return { status: 'not-settled' }
	return annotateInstructionId(text, path, address, 'seal', [covered])
}
