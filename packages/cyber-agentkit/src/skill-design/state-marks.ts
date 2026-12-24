/**
 * The state marks of a text and what records them (design decision D14): the input hashes leave them out, so a change of
 * state alone leaves a passing result current, and a result records the marks it ran with.
 */

import { statementStates } from '../instruction-language/index.js'

const word = `(?:${statementStates.join('|')})`
/** A state alone on the line under a heading, the heading's comment between them or not, and the blank line after it. */
const underHeading = new RegExp(
	`^(#{1,6}[ \\t]+[^\\n]*\\n(?:[ \\t]*\\n)*(?:[ \\t]*<!--[\\s\\S]*?-->[ \\t]*\\n(?:[ \\t]*\\n)*)?)[ \\t]*\\((${word})\\)[ \\t]*(?:\\n|$)(?:[ \\t]*\\n)?`,
	'gm',
)
/** A state right after a bold ID. */
const afterId = new RegExp(`(\\*\\*([^*\\n]+)\\*\\*)[ \\t]+\\((${word})\\)`, 'g')
const comment = /<!--[ \t]*ail\b([\s\S]*?)-->[ \t]*\n?/g
const record = /^\s*(?:from|seal|plugin)\s*:/

/** A text without its state marks, and without the `from`, `seal`, and `plugin` records of its comments. */
export function withoutStateRecords(text: string): string {
	return text
		.replace(underHeading, '$1')
		.replace(afterId, '$1')
		.replace(comment, (all, inner: string) => {
			const items = inner.split(';')
			const kept = items.filter((item) => !record.test(item))
			if (kept.length === items.length) return all
			const body = kept.join(';').trim()
			// A comment left with nothing but its version, or with nothing, says nothing.
			return /^(?:\d+\.\d+)?$/.test(body) ? '' : `<!-- ail ${body} -->${all.endsWith('\n') ? '\n' : ''}`
		})
}

/** Where a state mark lies, what it is on, by its heading or bold ID, and the state. */
export type StateMark = { at: number; on: string; state: string }

/** The state marks of a Markdown text, in order. */
export function stateMarks(text: string): StateMark[] {
	const marks: StateMark[] = []
	for (const found of text.matchAll(underHeading)) {
		const heading = (found[1] as string).split('\n')[0] as string
		const on = heading.replace(/^#+[ \t]+/, '').trim()
		marks.push({ at: found.index, on, state: found[2] as string })
	}
	for (const found of text.matchAll(afterId))
		marks.push({ at: found.index, on: found[2] as string, state: found[3] as string })
	return marks.sort((a, b) => a.at - b.at)
}
