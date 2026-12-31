/**
 * Qualifiers: the values a tool writes beside a statement's state, as in `(decided, beta, must)`. The file declares what
 * each slot holds in `metadata.ail.qualifiers`, such as `sdd.grade, sdd.class`. The language reads each value by its
 * slot's name and does not judge it.
 */

import { isPrefixedKey, splitItems } from './annotations.js'
import { type StatementState, statementStates } from './states.js'

/** The key of the front matter `metadata` map that declares a file's qualifier slots. */
export const qualifiersKey = 'ail.qualifiers'

/** What a slot holds when the statement skips it. */
export const skippedSlot = '-'

const word = statementStates.join('|')
/**
 * A comma and the value of one slot, which may be wrapped onto the next line. A value starts and ends with no space, so
 * each space matches in one way only, and a long mark that is never closed costs no more than reading it.
 */
const slot = '\\s*,(?:\\s*[^,()\\s](?:[^,()\\n]*[^,()\\s])?)?'
/** One slot or more, with the space before the closing parenthesis. */
const slots = `(?:${slot})+\\s*`

/**
 * The source of a mark: a state, then any qualifiers, or `-` for no state, then at least one comma, as `-` alone stays
 * ordinary text. Group 1 is the state and group 2 its slots; group 3 is the slots of a mark with no state.
 */
export const markSource = `\\((?:(${word})((?:${slots})?)|${skippedSlot}(${slots}))\\)`

/** The source of a mark that holds at least one comma, so it is more than a state alone. */
export const qualifiedMarkSource = `\\((?:${word}|${skippedSlot})${slots}\\)`

/** What a mark says: its state, when it has one, and the value of each slot up to the last one filled. */
export type StatementMark = { state?: StatementState; slots: (string | undefined)[] }

/** Reads the groups `markSource` captures. */
export function readMark(
	state: string | undefined,
	after: string | undefined,
	bare: string | undefined,
): StatementMark {
	const slots = (after ?? bare ?? '')
		.split(',')
		.slice(1)
		.map((value) => value.trim().replace(/\s+/g, ' '))
		.map((value) => (value === '' || value === skippedSlot ? undefined : value))
	while (slots.length > 0 && slots.at(-1) === undefined) slots.pop()
	return { ...(state === undefined ? {} : { state: state as StatementState }), slots }
}

/** The values of a mark under the names of the slots that hold them, and those that have no declared slot. */
export function namedQualifiers(mark: StatementMark, names: readonly string[]) {
	const qualifiers: Record<string, string> = {}
	const undeclared: string[] = []
	mark.slots.forEach((value, at) => {
		if (value === undefined) return
		const name = names[at]
		if (name === undefined) undeclared.push(value)
		else qualifiers[name] ??= value
	})
	return { qualifiers, undeclared }
}

/**
 * The slot names `metadata.ail.qualifiers` declares, in order, and those that cannot name a slot. A name that cannot is
 * kept in its place, so the slots after it keep theirs.
 */
export function declaredQualifiers(value: unknown): { names: string[]; invalid: string[] } {
	const names =
		typeof value === 'string' ? splitItems(value) : Array.isArray(value) ? value.map((item) => String(item).trim()) : []
	const invalid = names.filter(
		(name, at) => !isPrefixedKey(name) || name.startsWith('ail.') || names.indexOf(name) !== at,
	)
	return { names, invalid }
}

/** A bold ID at the start of a paragraph or list item, then its mark. */
const markedPattern = new RegExp(`^(\\*\\*[A-Z]{1,3}\\d+(?:\\.\\d+)*\\*\\*[.:]?)[ \\t]+${markSource}(?=$|[\\s.,:])`)

/** A mark that starts a statement's words, the bold ID already left out, and the space after it. */
const leadingMarkPattern = new RegExp(`^${markSource}(?=$|[\\s.,:])\\s*`)

/**
 * The words a seal covers, in a file that declares slots. A mark with qualifiers is written as one object, the state and
 * then each value under its slot's name, in name order, so that the seal says which name a value has and not where it
 * stands. A value in a slot with no name is listed as written. A mark with no value left covers what the state alone
 * covers, so that a statement without qualifiers seals as it did before there were any.
 */
export function sealedMarkWords(words: string, names: readonly string[]): string {
	const match = leadingMarkPattern.exec(words)
	if (match === null) return words
	const mark = readMark(match[1], match[2], match[3])
	const { qualifiers, undeclared } = namedQualifiers(mark, names)
	const after = words.slice(match[0].length)
	const values = Object.entries(qualifiers).sort(([a], [b]) => (a < b ? -1 : 1))
	const state = mark.state === undefined ? [] : [['state', mark.state]]
	const written =
		values.length || undeclared.length
			? `(${JSON.stringify(Object.fromEntries([...state, ...values, ...(undeclared.length ? [['undeclared', undeclared]] : [])]))})`
			: mark.state === undefined
				? ''
				: `(${mark.state})`
	return `${written}${written !== '' && /\s$/.test(match[0]) ? ' ' : ''}${after}`
}

/** The mark written right after the bold ID that `text` starts with, and where the text of the mark starts in it. */
export function statementMarkOf(text: string): (StatementMark & { at: number }) | undefined {
	const match = markedPattern.exec(text)
	if (match === null) return undefined
	return { ...readMark(match[2], match[3], match[4]), at: match[0].indexOf('(', (match[1] as string).length) }
}
