import { readHeadingRun, withHeadingComment } from '../instruction-language/heading-annotation-run.js'
import {
	type InstructionLayout,
	parseInstructionFile,
	readInstructionLayout,
} from '../instruction-language/parse-instruction-file.js'
import { whyNoModel } from '../instruction-language/repeated-declaration.js'
import { matchSection } from '../instruction-language/section-address.js'
import type { DeclaredSections } from '../section-history/declared-sections.js'
import { normalizeText } from '../section-history/declared-sections.js'
import { recogniseSections, sourceOf } from './recognise-sections.js'

export type AdoptRefusalCode = 'repeated-declaration' | 'blocked' | 'unknown-confirmation' | 'not-accepted'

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
 * Writes `comment` as the id comment under the heading whose next line is `from`, in `lines` in place, as
 * `withHeadingComment` does, but over only the lines the write reaches: the run under the heading, the blank lines after
 * it, and the line of text that follows.
 */
function insertHeadingComment(lines: string[], from: number, comment: string): void {
	const run = readHeadingRun(lines, from)
	let text = run.belongs ? run.end : from
	while (text < lines.length && (lines[text] as string).trim() === '') text++
	const reach = lines.slice(from, text + 1)
	lines.splice(from, reach.length, ...withHeadingComment(reach, 0, comment))
}

/** How many tagged comments of the file annotate nothing. */
const unread = (layout: InstructionLayout) =>
	layout.comments.filter((comment) => comment.annotation !== undefined && comment.target === undefined).length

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
	const bom = input.text.startsWith('\uFEFF') ? '\uFEFF' : ''
	const eol = input.text.includes('\r\n') ? '\r\n' : '\n'
	const why = whyNoModel(input.text, input.path)
	if (why.status === 'repeated-declaration') return refuse(why.status, `${why.path}:${why.line}: ${why.message}`)
	const recognition = recogniseSections(input)
	if (recognition.blocked !== undefined)
		return refuse('blocked', `${input.path} does not opt in and cannot be opted in: ${recognition.blocked}`)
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
	const { source } = sourceOf(input.text)
	const lines = source.split('\n')
	for (const one of [...tagged].sort((a, b) => b.line - a.line)) {
		const bare = one.id.includes('/') ? one.id.slice(one.id.lastIndexOf('/') + 1) : one.key
		// the canonical form of instruction-format R5, the id first in the run of comments under the heading, so an
		// annotation already there is still read (R88)
		insertHeadingComment(lines, afterHeading(lines, one.line - 1 + recognition.shift), `<!-- ail id: ${bare} -->`)
	}
	const next = lines.join('\n')
	const read = readInstructionLayout(next, input.path)
	if (!read) return refuse('not-accepted', `${input.path} would not opt in after the write, so nothing is written`)
	// an annotation the file held that the write would leave unread, such as one pushed past a blank line under a heading
	const before = readInstructionLayout(source, input.path)
	if (unread(read.layout) > (before ? unread(before.layout) : 0))
		return refuse(
			'not-accepted',
			`an annotation of ${input.path} would no longer be read after the write, so nothing is written`,
		)
	for (const one of tagged)
		if (matchSection(read.model.sections, one.key).status !== 'found')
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
