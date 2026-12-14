import type { InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'

/** What finding a section by id answers: the section, or why there is none. */
export type FoundSection =
	| {
			status: 'found'
			/** The heading text of the section that declares the id. */
			heading: string
			/** Where the section and every subsection under it sit in the LF-normalized text. */
			range: InstructionRange
			/** The text of that range: what an edge to the section reaches. */
			text: string
	  }
	| { status: 'not-opted-in' }
	| { status: 'not-found' }

/**
 * Finds the section of an instruction file that declares `id`. It is pure: the caller passes the text and the file's
 * path. The first section that declares an id is the one found, and the model keeps reporting the duplicate.
 */
export function findInstructionSection(text: string, path: string, id: string): FoundSection {
	const model = parseInstructionFile(text, path)
	if (!model) return { status: 'not-opted-in' }
	const index = model.sections.findIndex((section) => section.id === id)
	const section = model.sections[index]
	const reach = model.owned.sections.find((owned) => owned.section === index)?.reach
	if (!section || !reach) return { status: 'not-found' }
	const source = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n')
	return { status: 'found', heading: section.heading, range: reach, text: source.slice(reach.start, reach.end) }
}
