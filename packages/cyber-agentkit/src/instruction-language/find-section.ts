import type { InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'

/** What finding a section by id answers: the section, or why there is none. */
export type FoundSection =
	| {
			status: 'found'
			/** The heading text of the section that declares the id. */
			heading: string
			/** Where the section and every subsection under it sit in the text as the file holds it, offsets in its characters. */
			range: InstructionRange
			/** The file's own text of that range, with its line ends: what an edge to the section reaches. */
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
	const start = originalOffset(text, reach.start)
	const end = originalOffset(text, reach.end)
	return {
		status: 'found',
		heading: section.heading,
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
