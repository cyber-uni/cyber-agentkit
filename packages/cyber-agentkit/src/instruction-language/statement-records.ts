import { annotateInstructionId, type InstructionAnnotate } from './annotate-instruction-id.js'
import { splitCommas } from './annotations.js'
import { findDeclaration } from './declaration.js'
import type { InstructionSection } from './instruction-model.js'
import { parseInstructionFile, readInstructionLayout } from './parse-instruction-file.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import {
	type InstructionSealedKey,
	isToolKeyName,
	sealedKey,
	sealedName,
	sealedNames,
	sealedWords,
	sealValue,
} from './seals.js'
import { normalizedText } from './source-text.js'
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
			/** The statement's own qualifiers, each under the name of its slot; absent when it has none. */
			qualifiers?: Record<string, string>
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
export function findStatementState(text: string, path: string, address: string): InstructionStatement {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	const own = found.kind === 'section' ? model.sections[found.index] : model.entries?.[found.index]
	const entry = found.kind === 'entry' ? model.entries?.[found.index] : undefined
	const answer = {
		status: 'found' as const,
		kind: found.kind,
		idPath: found.idPath,
		...(entry?.qualifiers === undefined ? {} : { qualifiers: entry.qualifiers }),
	}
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
export type InstructionSeal =
	| Exclude<InstructionAnnotate, { status: 'rewritten' | 'unchanged' }>
	| { status: 'not-settled' }
	| {
			status: 'rewritten' | 'unchanged'
			text: string
			/** The text the state covers, which the seal is the fingerprint of. */
			covered: string
			seal: string
			/** What `from` holds after the write; absent when the section records none. */
			from?: string
			/** Set when a seal that no longer matched is renewed and no `from` was given, so the old record stays. */
			oldFrom?: true
	  }

/**
 * The text of a file with the `seal` of a section whose state is approved, decided, or accepted: the fingerprint of the
 * text the state covers now. With `from`, the section's `from` is set in the same text. Renewing a seal says the owner
 * confirmed that text, so only write the answer on their word.
 */
export function sealInstructionSection(text: string, path: string, address: string, from?: string): InstructionSeal {
	const read = readInstructionLayout(normalizedText(text), path)
	if (read === undefined) return whyNoModel(text, path)
	const found = findDeclaration(read.model, address)
	if (found.status !== 'found') return found
	const section = found.kind === 'section' ? read.model.sections[found.index] : undefined
	const seal = section?.covered
	const covered = read.layout.covered.get(found.index)
	if (section === undefined || seal === undefined || covered === undefined) return { status: 'not-settled' }
	return writeSeal(text, path, address, from, {
		seal,
		covered,
		recorded: section.from,
		renewed: section.seal !== undefined && section.seal !== seal,
	})
}

/** What sealing a statement answers. */
export type InstructionStatementSeal =
	| Exclude<InstructionSeal, { status: 'not-settled' | 'rewritten' | 'unchanged' }>
	/** The address names a section, which `sealInstructionSection` seals. */
	| { status: 'not-a-statement' }
	/** A key to cover that is not a tool's `<tool>.<key>`, or that the statement does not hold. */
	| { status: 'not-a-tool-key' | 'key-not-held'; key: string }
	| (Extract<InstructionSeal, { status: 'rewritten' | 'unchanged' }> & {
			/** The statement's state; the seal says the owner confirmed the text only when it is a settled one. */
			state?: StatementState
			/** The tool keys the seal covers, when it names any. */
			sealedKeys?: InstructionSealedKey[]
	  })

/**
 * The text of a file with the `seal` of a statement, a list item or a paragraph with a bold ID, whatever its state: the
 * fingerprint of its state, qualifiers, and words now. With `from`, its `from` is set in the same text. On a settled state, writing or
 * renewing a seal says the owner confirmed that text, so only write the answer on their word. On any other state the seal
 * records the text as last written and confirms nothing. `cover` names the tool keys the seal covers beside them, as
 * the whole list; without it, the seal keeps the names it has.
 */
export function sealInstructionStatement(
	text: string,
	path: string,
	address: string,
	from?: string,
	cover?: readonly InstructionSealedKey[],
): InstructionStatementSeal {
	const read = readInstructionLayout(normalizedText(text), path)
	if (read === undefined) return whyNoModel(text, path)
	const found = findDeclaration(read.model, address)
	if (found.status !== 'found') return found
	const entry = found.kind === 'entry' ? read.model.entries?.[found.index] : undefined
	const covered = entry === undefined ? undefined : read.layout.coveredStatements.get(found.index)
	if (entry === undefined || covered === undefined) return { status: 'not-a-statement' }
	const names = cover ? [...new Set(cover.map(sealedName))] : sealedNames(entry.seal ?? '')
	const held = new Map<string, string[]>()
	for (const { key, values, entry: at } of read.model.keys)
		if (at === found.index) held.set(key, [...(held.get(key) ?? []), ...values])
	for (const name of names) {
		if (!isToolKeyName(name)) return { status: 'not-a-tool-key', key: name }
		if (!held.has(name)) return { status: 'key-not-held', key: name }
	}
	const seal = sealValue(covered, names, held)
	const answer = writeSeal(text, path, address, from, {
		seal,
		covered: sealedWords(covered, names, held),
		recorded: entry.from,
		renewed: entry.seal !== undefined && entry.seal !== seal,
	})
	if (answer.status !== 'rewritten' && answer.status !== 'unchanged')
		return answer as Exclude<InstructionStatementSeal, { status: 'rewritten' | 'unchanged' }>
	return {
		...answer,
		...(entry.state === undefined ? {} : { state: entry.state }),
		...(names.length ? { sealedKeys: names.map(sealedKey) } : {}),
	}
}

/** Writes `from`, when given, and then `seal` on the declaration the address names. */
function writeSeal(
	text: string,
	path: string,
	address: string,
	from: string | undefined,
	{
		seal,
		covered,
		recorded,
		renewed,
	}: { seal: string; covered: string; recorded: string | undefined; renewed: boolean },
): InstructionSeal {
	let next = text
	if (from !== undefined) {
		const items = splitCommas(from)
			.map((item) => item.text.trim())
			.filter(Boolean)
		if (items.length === 0) return { status: 'invalid-value' }
		const written = annotateInstructionId(next, path, address, 'from', items)
		if (written.status !== 'rewritten' && written.status !== 'unchanged') return written as InstructionSeal
		next = written.text
	}
	const sealed = annotateInstructionId(next, path, address, 'seal', [seal])
	if (sealed.status !== 'rewritten' && sealed.status !== 'unchanged') return sealed as InstructionSeal
	const now = from === undefined ? recorded : from.trim()
	return {
		status: sealed.text === text ? 'unchanged' : 'rewritten',
		text: sealed.text,
		covered,
		seal,
		...(now === undefined ? {} : { from: now }),
		...(from === undefined && renewed ? { oldFrom: true as const } : {}),
	}
}
