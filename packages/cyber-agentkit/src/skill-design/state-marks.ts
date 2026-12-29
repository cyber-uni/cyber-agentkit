/**
 * The state marks of a text and what records them (design decision D14): the input hashes leave them out, so a change of
 * state alone leaves a passing result current, and a result records the marks it ran with. The hashes leave out every
 * tool's key too, which the language keeps and does not read. A mark or a comment in a code block or inline code is an
 * example, which the text teaches, so it is kept as it is written.
 */

import { isPrefixedKey } from '../instruction-language/annotations.js'
import { declarationOf } from '../instruction-language/declaration-keys.js'
import { statementStates } from '../instruction-language/index.js'
import { type MdNode, readMarkdown } from '../instruction-language/read-markdown.js'

const word = `(?:${statementStates.join('|')})`
/** A state alone on the line under a heading, the heading's comment between them or not, and the blank line after it. */
const underHeading = new RegExp(
	`^(#{1,6}[ \\t]+[^\\n]*\\n(?:[ \\t]*\\n)*(?:[ \\t]*<!--[\\s\\S]*?-->[ \\t]*\\n(?:[ \\t]*\\n)*)?)[ \\t]*\\((${word})\\)[ \\t]*(?:\\n|$)(?:[ \\t]*\\n)?`,
	'gm',
)
/** A state right after a bold ID. */
const afterId = new RegExp(`(\\*\\*([^*\\n]+)\\*\\*)[ \\t]+\\((${word})\\)`, 'g')
const comment = /<!--[ \t]*ail\b([\s\S]*?)-->[ \t]*\n?/g
const records = new Set(['from', 'seal', 'plugin'])

/** Whether one `key: value` part of a comment is left out of a hash: a record of the language, or a tool's key. */
function leftOut(item: string): boolean {
	const colon = item.indexOf(':')
	if (colon < 0) return false
	const key = item.slice(0, colon).trim()
	// `imports.<key>` and `implements.<key>` are the language's own declarations, not a tool's.
	return records.has(key) || (isPrefixedKey(key) && declarationOf(key) === undefined)
}

/** Whether an offset of a Markdown text lies in a code block or inline code. */
function codeIn(text: string): (at: number) => boolean {
	const spans: [number, number][] = []
	const walk = (node: MdNode) => {
		if ((node.type === 'code' || node.type === 'inlineCode') && node.position)
			spans.push([node.position.start.offset, node.position.end.offset])
		for (const child of node.children ?? []) walk(child)
	}
	walk(readMarkdown(text))
	return (at) => spans.some(([start, end]) => at >= start && at < end)
}

/** `text.replace` for the matches that start outside code; one inside code stays as it is written. */
function replaceOutsideCode(text: string, pattern: RegExp, to: (match: RegExpExecArray) => string): string {
	const found = [...text.matchAll(pattern)]
	if (!found.length) return text
	const inCode = codeIn(text)
	let out = ''
	let at = 0
	for (const match of found) {
		if (inCode(match.index)) continue
		out += text.slice(at, match.index) + to(match)
		at = match.index + match[0].length
	}
	return out + text.slice(at)
}

/** A text without its state marks, and without the `from`, `seal`, `plugin`, and tool keys of its comments. */
export function withoutStateRecords(text: string): string {
	const unmarked = replaceOutsideCode(
		replaceOutsideCode(text, underHeading, (match) => match[1] as string),
		afterId,
		(match) => match[1] as string,
	)
	return replaceOutsideCode(unmarked, comment, (match) => {
		const all = match[0]
		const items = (match[1] as string).split(';')
		const kept = items.filter((item) => !leftOut(item))
		if (kept.length === items.length) return all
		const body = kept.join(';').trim()
		// A comment left with nothing but its version, or with nothing, says nothing.
		return /^(?:\d+\.\d+)?$/.test(body) ? '' : `<!-- ail ${body} -->${all.endsWith('\n') ? '\n' : ''}`
	})
}

/** Where a state mark lies, what it is on, by its heading or bold ID, and the state. */
export type StateMark = { at: number; on: string; state: string }

/** The state marks of a Markdown text, in order, those in code left out. */
export function stateMarks(text: string): StateMark[] {
	const marks: StateMark[] = []
	for (const found of text.matchAll(underHeading)) {
		const heading = (found[1] as string).split('\n')[0] as string
		const on = heading.replace(/^#+[ \t]+/, '').trim()
		marks.push({ at: found.index, on, state: found[2] as string })
	}
	for (const found of text.matchAll(afterId))
		marks.push({ at: found.index, on: found[2] as string, state: found[3] as string })
	const inCode = marks.length ? codeIn(text) : () => false
	return marks.filter((mark) => !inCode(mark.at)).sort((a, b) => a.at - b.at)
}
