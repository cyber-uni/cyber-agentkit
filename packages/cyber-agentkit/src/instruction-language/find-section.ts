import type { InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { matchAddress } from './section-address.js'

/** What finding an address answers: the section or the entry it names, or why there is none. */
export type FoundSection =
	| {
			status: 'found'
			/** What the address names: a section, or an entry (a paragraph or list item, instruction-model K12). */
			kind: 'section' | 'entry'
			/** For an entry, `paragraph` or `list-item`; absent for a section. */
			entryKind?: 'paragraph' | 'list-item'
			/** The heading text of the section that declares the id; for an entry, of the section it sits in (empty at the file root). */
			heading: string
			/** The id the section or entry declares. */
			id: string
			/** The plugin namespace the id carries, when it carries one; an entry's id takes none. */
			namespace?: string
			/** The ids of its ancestors that declare one, then its own, joined by `/`; the first carries its namespace. */
			idPath: string
			/**
			 * Where it sits in the text as the file holds it, offsets in its characters: a section and every subsection under it, or
			 * an entry's own lines (the paragraph's, or the whole list item).
			 */
			range: InstructionRange
			/** The file's own text of that range, with its line ends: what an edge to the section reaches. */
			text: string
	  }
	| InstructionNoModel
	| { status: 'not-found' }
	/**
	 * The address matches more than one section or entry (under different parents or with different namespaces) and equals
	 * none's full id path with every other match differing from it by namespace alone; `paths` is each match's full id path.
	 */
	| { status: 'ambiguous'; paths: string[] }

/**
 * Finds the section or the entry of an instruction file that an address (an id, an id path, or its trailing part) names,
 * by the matcher an edge uses (instruction-model R57). It is pure: the caller passes the text and the file's path. An id
 * declared twice under one parent is on the first section only, which is the one found, and the model keeps reporting the
 * duplicate; an address that matches sections or entries under different parents or with different namespaces is
 * `ambiguous`, unless it equals one's full id path and every other match differs from it by namespace alone, which names
 * that one (a top-level `b` beside `a/b` stays `ambiguous` for `b`).
 */
export function findInstructionSection(
	text: string,
	path: string,
	address: string,
	given?: Record<string, unknown>,
): FoundSection {
	const model = parseInstructionFile(text, path, given)
	if (!model) return given === undefined ? whyNoModel(text, path) : { status: 'not-opted-in' }
	const match = matchAddress(model, address)
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	if (match.status === 'none') return { status: 'not-found' }
	const place = (range: InstructionRange) => {
		const start = originalOffset(text, range.start)
		const end = originalOffset(text, range.end)
		return { range: { ...range, start, end }, text: text.slice(start, end) }
	}
	if (match.kind === 'entry') {
		const entry = model.entries?.[match.index]
		if (!entry || entry.id === undefined || entry.idPath === undefined) return { status: 'not-found' }
		return {
			status: 'found',
			kind: 'entry',
			entryKind: entry.kind,
			heading: entry.section === undefined ? '' : (model.sections[entry.section] as { heading: string }).heading,
			id: entry.id,
			idPath: entry.idPath,
			...place(entry.range),
		}
	}
	const section = model.sections[match.index]
	const reach = model.owned.sections.find((owned) => owned.section === match.index)?.reach
	if (!section || !reach || section.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	return {
		status: 'found',
		kind: 'section',
		heading: section.heading,
		id: section.id,
		...(section.namespace === undefined ? {} : { namespace: section.namespace }),
		idPath: section.idPath,
		...place(reach),
	}
}

/**
 * The offset in `text` as given of an offset in the model's text, which has no BOM and reads `\r\n` and `\r` as `\n`.
 * Skipping the BOM and counting each line end once gives the model's offset back.
 */
function originalOffset(text: string, modelOffset: number): number {
	let at = text.startsWith('﻿') ? 1 : 0
	for (let seen = 0; seen < modelOffset && at < text.length; seen++) {
		at += text[at] === '\r' && text[at + 1] === '\n' ? 2 : 1
	}
	return at
}
