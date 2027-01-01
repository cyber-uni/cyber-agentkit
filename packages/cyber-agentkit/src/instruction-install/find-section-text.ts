/** Where an installed section is in its file now, and the file without it. */
import { headingsOf, type MarkdownHeading } from './instruction-text.js'

/** `present` is as installed; `edited` can still be told apart by its heading; `lost` cannot be told apart. */
export type SectionPlace = { state: 'present' | 'edited'; start: number; end: number } | { state: 'lost' }

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const linesToRegex = (text: string) =>
	new RegExp(text.replace(/\r\n/g, '\n').trimEnd().split('\n').map(escapeRegex).join('\\r?\\n'), 'g')

/** A heading's words without the comments on it, such as an annotation added since the install. */
const title = (heading: MarkdownHeading) =>
	heading.text
		.split('<!--')
		.map((part, at) => (at ? part.slice(part.indexOf('-->') + 3) : part))
		.join('')
		.trim()

/**
 * Finds the section installed as `text`. `others` are the texts of the other installs in the same file: one that
 * follows is not an edit of this one.
 */
export function findSectionText(content: string, text: string, others: readonly string[] = []): SectionPlace {
	const headings = headingsOf(content)
	const own = headingsOf(text)
	const first = own[0]?.line === 0 ? own[0] : undefined
	const lineStart = (line: number) => {
		let at = 0
		for (let n = 0; n < line; n++) at = content.indexOf('\n', at) + 1
		return at
	}
	const headingAt = (at: number) => headings.find((one) => lineStart(one.line) === at)
	const alone = (start: number, end: number) => {
		if (!/(^\uFEFF?|\n[ \t]*\r?\n)$/.test(content.slice(0, start))) return false
		const after = content.slice(end)
		if (after.trim() === '') return true
		const blank = /^(?:[ \t]*\r?\n)+/.exec(after)?.[0]
		if (!blank) return false
		const next = end + blank.length
		if (others.some((other) => linesToRegex(other).exec(content.slice(next))?.index === 0)) return true
		// Without a heading of its own, what follows a blank line is not part of it.
		if (!first) return true
		const heading = headingAt(next)
		return heading !== undefined && heading.level <= first.level
	}
	for (const match of content.matchAll(linesToRegex(text))) {
		const start = match.index
		let end = start + match[0].length
		if (first && !headingAt(start)) continue
		if (!alone(start, end)) continue
		end += /^\r?\n/.exec(content.slice(end))?.[0].length ?? 0
		return { state: 'present', start, end }
	}
	if (!first) return { state: 'lost' }
	const at = headings.findIndex((one) => one.level === first.level && title(one) === title(first))
	if (at < 0) return { state: 'lost' }
	const names = new Set(own.map(title))
	const next = headings.slice(at + 1).find((one) => one.level <= first.level && !names.has(title(one)))
	return {
		state: 'edited',
		start: lineStart(headings[at]!.line),
		end: next ? lineStart(next.line) : content.length,
	}
}

/** The file without the range. At the end of the file the newlines install added before it go too. */
export function cutSection(content: string, { start, end }: { start: number; end: number }, gap: string): string {
	const before = content.slice(0, start)
	const after = content.slice(end).replace(/^(?:[ \t]*\r?\n)+/, '')
	if (after !== '' || !gap) return before + after
	return before.replace(new RegExp(`(?:\\r?\\n){${gap.length}}$`), '')
}
