import type { InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { matchSection } from './section-address.js'

/** What finding a section by id answers: the section, or why there is none. */
export type FoundSection =
	| {
			status: 'found'
			/** The heading text of the section that declares the id. */
			heading: string
			/** The id the section declares. */
			id: string
			/** The plugin namespace the id carries, when it carries one. */
			namespace?: string
			/** The ids of its ancestors that declare one, then its own, joined by `/`; the first carries its namespace. */
			idPath: string
			/** Where the section and every subsection under it sit in the text as the file holds it, offsets in its characters. */
			range: InstructionRange
			/** The file's own text of that range, with its line ends: what an edge to the section reaches. */
			text: string
	  }
	| { status: 'not-opted-in' }
	| { status: 'not-found' }
	/**
	 * The address matches more than one section (under different parents or with different namespaces) and equals no
	 * section's full id path with every other match differing from it by namespace alone; `paths` is each match's full id path.
	 */
	| { status: 'ambiguous'; paths: string[] }

/**
 * Finds the section of an instruction file that an address (an id, an id path, or its trailing part) names. It is pure: the caller passes the text and the file's
 * path. An id declared twice under one parent is on the first section only, which is the one found, and the model keeps reporting the duplicate; an address that matches sections under different parents or with different namespaces is `ambiguous`, unless it equals one section's full id path and every other match differs from it by namespace alone, which names that section (a top-level `b` beside `a/b` stays `ambiguous` for `b`).
 */
export function findInstructionSection(text: string, path: string, address: string): FoundSection {
	const model = parseInstructionFile(text, path)
	if (!model) return { status: 'not-opted-in' }
	const match = matchSection(model.sections, address)
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	const index = match.status === 'found' ? match.index : -1
	const section = model.sections[index]
	const reach = model.owned.sections.find((owned) => owned.section === index)?.reach
	if (!section || !reach || section.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	const start = originalOffset(text, reach.start)
	const end = originalOffset(text, reach.end)
	return {
		status: 'found',
		heading: section.heading,
		id: section.id,
		...(section.namespace === undefined ? {} : { namespace: section.namespace }),
		idPath: section.idPath,
		range: { ...reach, start, end },
		text: text.slice(start, end),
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
