import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { matchSection } from '../instruction-language/section-address.js'
import type { DeclaredSections } from '../section-history/declared-sections.js'
import { normalizeText } from '../section-history/declared-sections.js'
import { optInMarker, recogniseSections } from './recognise-sections.js'

export type AdoptRefusalCode = 'front-matter' | 'unknown-confirmation' | 'not-accepted'

export type AdoptResult =
	| {
			status: 'written'
			text: string
			/** Whether the opt-in marker was added. */
			optedIn: boolean
			/** The keys given an id, in file order. */
			tagged: string[]
	  }
	| { status: 'refused'; code: AdoptRefusalCode; message: string }

/** The line index after a section's heading: an ATX heading takes one line, a setext heading two. */
const afterHeading = (lines: string[], at: number) =>
	/^ {0,3}#{1,6}[ \t]/.test(lines[at] as string)
		? at + 1
		: /^ {0,3}(=+|-+)[ \t]*$/.test(lines[at + 1] ?? '')
			? at + 2
			: at + 1

/**
 * Applies the owner's approval of the opt-in to an `AGENTS.md`'s text (instruction-enhance#R64 to R72): adds the opt-in
 * marker when the file lacks it, and an id comment below the heading of each section recognised by its text, and of each
 * heading-only match whose key `confirm` names (R67, R72). A section not recognised is left untouched (R66). Pure: it
 * returns the new text and writes nothing. A leading BOM and CRLF line endings are kept. A file that opts in and holds
 * nothing to tag comes back unchanged, written as it was.
 */
export function adoptSections(input: {
	text: string
	path: string
	plugins: readonly DeclaredSections[]
	confirm?: readonly string[]
}): AdoptResult {
	const refuse = (code: AdoptRefusalCode, message: string): AdoptResult => ({ status: 'refused', code, message })
	const bom = input.text.startsWith('﻿') ? '﻿' : ''
	const eol = input.text.includes('\r\n') ? '\r\n' : '\n'
	const recognition = recogniseSections(input)
	if (recognition.frontMatter)
		return refuse(
			'front-matter',
			`${input.path} opens with front matter and does not opt in, so the comment form of the opt-in marker cannot be added to it`,
		)
	const confirm = input.confirm ?? []
	const offered = new Set(recognition.headingOnly.map((one) => one.key))
	for (const key of confirm)
		if (!offered.has(key))
			return refuse(
				'unknown-confirmation',
				`${key} is no section of ${input.path} that matches a plugin section by its heading only`,
			)
	// a nested section is tagged only when the section it sits in is tagged, or already is
	const chosen = [...recognition.recognised, ...recognition.headingOnly.filter((one) => confirm.includes(one.key))]
	const tagging = new Set(chosen.map((one) => one.key))
	const model = recognition.optedIn ? parseInstructionFile(normalizeText(input.text), input.path) : undefined
	const tagged = chosen.filter(
		(one) =>
			one.parent === undefined ||
			tagging.has(one.parent) ||
			(model && matchSection(model.sections, one.parent).status === 'found'),
	)
	const base = normalizeText(input.text)
	const lines = (recognition.optedIn ? base : `${optInMarker}\n\n${base}`).split('\n')
	const shift = recognition.optedIn ? 0 : 2
	for (const one of [...tagged].sort((a, b) => b.line - a.line)) {
		const at = one.line - 1 + shift
		const bare = one.id.includes('/') ? one.id.slice(one.id.lastIndexOf('/') + 1) : one.key
		lines.splice(afterHeading(lines, at), 0, `<!-- id: ${bare} -->`)
	}
	const next = lines.join('\n')
	const check = parseInstructionFile(next, input.path)
	if (!check) return refuse('not-accepted', `${input.path} would not opt in after the write, so nothing is written`)
	for (const one of tagged)
		if (matchSection(check.sections, one.key).status !== 'found')
			return refuse(
				'not-accepted',
				`${one.key} would not be found in ${input.path} after the write, so nothing is written`,
			)
	return {
		status: 'written',
		text: `${bom}${next.replaceAll('\n', eol)}`,
		optedIn: !recognition.optedIn,
		tagged: [...tagged].sort((a, b) => a.line - b.line).map((one) => one.key),
	}
}
