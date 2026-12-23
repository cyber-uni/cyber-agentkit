import { readHeadingRun, withHeadingComment } from '../instruction-language/heading-annotation-run.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { whyNoModel } from '../instruction-language/repeated-declaration.js'
import { matchSection } from '../instruction-language/section-address.js'
import { normalizeText } from '../section-history/declared-sections.js'
import { placementProblem } from '../section-judge/judge-sections.js'

/** One change the owner approved: rewrite a section's text, or add a section the file lacks. */
export type Enhancement = { kind: 'replace'; key: string; body: string } | { kind: 'add'; key: string; section: string }

export type EnhanceRefusalCode =
	| 'not-opted-in'
	| 'repeated-declaration'
	| 'section-not-found'
	| 'section-exists'
	| 'parent-missing'
	| 'not-accepted'
	| 'held-twice'
	| 'ambiguous'
	| 'heading-in-body'

export type ApplyResult =
	| { status: 'written'; text: string }
	| { status: 'refused'; code: EnhanceRefusalCode; message: string }

const refuse = (code: EnhanceRefusalCode, message: string): ApplyResult => ({ status: 'refused', code, message })

/** The offset after the heading line (ATX, or setext with its underline). */
function headingEnd(text: string): number {
	const lines = text.split('\n')
	const at = lines.findIndex((line) => line.trim() !== '')
	if (at < 0) return text.length
	const heading = /^ {0,3}#{1,6}[ \t].*$/.test(lines[at] as string)
		? 1
		: /^ {0,3}(=+|-+)[ \t]*$/.test(lines[at + 1] ?? '')
			? 2
			: 1
	let end = 0
	for (let i = 0; i < at + heading; i++) end += (lines[i] as string).length + 1
	return Math.min(end, text.length)
}

/** Whether the text opens with a heading line (ATX, or setext with its underline): a body never carries its own. */
function opensWithHeading(text: string): boolean {
	const lines = normalizeText(text).split('\n')
	const at = lines.findIndex((line) => line.trim() !== '')
	if (at < 0) return false
	return /^ {0,3}#{1,6}([ \t]|$)/.test(lines[at] as string) || /^ {0,3}(=+|-+)[ \t]*$/.test(lines[at + 1] ?? '')
}

/**
 * The length of the start of `rest`, the text after a heading, that stays with the heading: the run of comments under it
 * when the run holds its annotation or stands right under it (instruction-model R42, R61, amend#R88). A comment without the
 * tag after a blank line, with no annotation in its run, is the section's text.
 */
function headLength(rest: string): number {
	const lines = rest.split('\n')
	const run = readHeadingRun(lines, 0)
	if (!run.belongs) return 0
	const head = lines.slice(0, run.end).join('\n')
	// the line break after the run's last line belongs to it, unless that line is the last of `rest` and has none
	return run.end < lines.length ? head.length + 1 : head.length
}

/**
 * Applies one approved change to an instruction file's text (instruction-enhance#R18, R21). Pure: it returns the new
 * text and writes nothing. A `replace` rewrites the section found by its key, so it still reaches the section after its
 * heading was reworded; the heading line and the id comment stay. An `add` writes the section with its id comment, at
 * the end of the file, or of its parent section for a nested id path. A file that does not opt in is refused.
 */
export function applyEnhancement(input: { text: string; path: string; change: Enhancement }): ApplyResult {
	const bom = input.text.startsWith('﻿') ? '﻿' : ''
	const eol = input.text.includes('\r\n') ? '\r\n' : '\n'
	const text = normalizeText(input.text)
	const model = parseInstructionFile(text, input.path)
	const why = model ? undefined : whyNoModel(text, input.path)
	if (why?.status === 'repeated-declaration') return refuse(why.status, `${why.path}:${why.line}: ${why.message}`)
	if (!model)
		return refuse(
			'not-opted-in',
			`${input.path} does not opt in to the instruction language, so nothing is written to it`,
		)
	const { change } = input
	const key = change.key
	const placed = placementProblem(model, key)
	if (placed) return refuse(placed.case, placed.message)
	const match = matchSection(model.sections, key)
	if (match.status === 'ambiguous')
		return refuse('ambiguous', `${key} names more than one section: ${match.paths.join(', ')}`)
	const done = (next: string): ApplyResult => {
		const written = next.replaceAll('\n', eol)
		const check = parseInstructionFile(next, input.path)
		const again = check ? matchSection(check.sections, key) : undefined
		if (again?.status !== 'found')
			return refuse('not-accepted', `${key} would not be found in ${input.path} after the write, so nothing is written`)
		return { status: 'written', text: `${bom}${written}` }
	}
	if (change.kind === 'replace') {
		if (match.status !== 'found') return refuse('section-not-found', `${input.path} holds no section ${key}`)
		if (opensWithHeading(change.body))
			return refuse(
				'heading-in-body',
				`the text for ${key} opens with a heading line; give the whole body of the section, without its heading or id comment, so nothing is written`,
			)
		const owned = model.owned.sections.find((one) => one.section === match.index)
		const ranges = owned?.ranges ?? []
		const first = ranges[0]
		if (!first) return refuse('section-not-found', `${input.path} holds no text for ${key}`)
		const lead = headingEnd(text.slice(first.start, first.end))
		const rest = text.slice(first.start + lead, first.end)
		const kept = headLength(rest)
		const start = first.start + lead + kept
		const old = text.slice(start, first.end)
		// one blank line after the run under the heading, as format writes it (instruction-format R5, R91): one line break
		// when the run's own ends it, two when it ends the file without one
		const oldLead = /^\s*/.exec(old)?.[0] ?? ''
		const oldTrail = /\s*$/.exec(old)?.[0] ?? ''
		const gap = kept > 0 ? (text[start - 1] === '\n' ? '\n' : '\n\n') : oldLead
		// one line break at the end of the file (R5, R22, R91); before more text, the blank lines as they were
		const tail = first.end >= text.length ? '\n' : oldTrail
		let body = change.body.trim()
		// an owner's text that sat after a subsection with an id stays after it, so it is not written ahead of it (R54)
		const keep = new Set<number>()
		for (let at = ranges.length - 1; at >= 1; at--) {
			const range = ranges[at] as { start: number; end: number }
			const own = text.slice(range.start, range.end).trim()
			if (own !== '' && body.endsWith(own)) {
				body = body.slice(0, body.length - own.length).trimEnd()
				keep.add(at)
			} else break
		}
		let next = `${text.slice(0, start)}${gap.includes('\n') ? gap : '\n'}${body}${tail.includes('\n') ? tail : '\n\n'}${text.slice(first.end)}`
		// the owner's own text that sat in later ranges (around a subsection with an id) is part of the merged body
		const shift = next.length - text.length
		for (const [at, range] of [...ranges.entries()].slice(1).reverse()) {
			if (keep.has(at)) continue
			next = `${next.slice(0, range.start + shift)}${next.slice(range.end + shift)}`
		}
		return done(next)
	}
	if (match.status === 'found') return refuse('section-exists', `${input.path} already holds the section ${key}`)
	const section = normalizeText(change.section).trim()
	const bare = key.includes('/') ? key.slice(key.lastIndexOf('/') + 1) : key
	const head = section.slice(0, headingEnd(section))
	// the canonical form of instruction-format R5, with the id first in the run of comments the section holds under its
	// heading, so each of them is still read (R88); only the blank lines around the id are written, none in the text
	const lines = section.split('\n')
	const headLines = head.endsWith('\n') ? head.slice(0, -1).split('\n').length : head.split('\n').length
	// a section that already carries an id is not given a second one: it is refused, not merged (instruction-enhance#R93)
	const held = readHeadingRun(lines, headLines).comments.some((one) =>
		one.annotation?.keys.some((annotated) => annotated.key === 'id'),
	)
	if (held)
		return refuse(
			'not-accepted',
			`the section for ${key} already carries an id in its annotation; give it without one, so nothing is written`,
		)
	const withId = withHeadingComment(lines, headLines, `<!-- ail id: ${bare} -->`).join('\n').trimEnd()
	const parentKey = key.includes('/') ? key.slice(0, key.lastIndexOf('/')) : undefined
	if (parentKey === undefined) {
		// before a managed region at the end of the file, so the region stays last and no section absorbs it (instruction-model R40)
		const region = model.trailingRegion?.start
		if (region !== undefined) return done(`${text.slice(0, region).trimEnd()}\n\n${withId}\n\n${text.slice(region)}`)
		return done(`${text.trimEnd()}\n\n${withId}\n`)
	}
	const parent = matchSection(model.sections, parentKey)
	if (parent.status !== 'found')
		return refuse('parent-missing', `${input.path} holds no section ${parentKey} to put ${key} in`)
	const reach = model.owned.sections.find((one) => one.section === parent.index)?.reach
	if (!reach) return refuse('parent-missing', `${input.path} holds no section ${parentKey} to put ${key} in`)
	const before = text.slice(0, reach.end).trimEnd()
	const after = text.slice(reach.end).replace(/^\s+/, '')
	// one blank line keeps whatever follows, such as a managed region, apart from the new section
	return done(`${before}\n\n${withId}\n${after === '' ? '' : `\n${after}`}`)
}
