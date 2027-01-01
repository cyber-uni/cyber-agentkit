import type { TextEdit } from 'vscode-languageserver'
import { sourceText } from './source-text.js'

/**
 * The edits that turn `before` into `after`, each no larger than the part of a line that differs, so that an editor keeps
 * its cursors and the file its line breaks. Where the two differ in their number of lines, one edit takes the lines
 * between the first and the last that differ.
 */
export function textEdits(before: string, after: string): TextEdit[] {
	const old = sourceText(before)
	const next = sourceText(after).lines
	const was = old.lines
	if (was.length === next.length) {
		return was.flatMap((line, at): TextEdit[] => {
			const now = next[at] as string
			if (line === now) return []
			const start = sameStart(line, now)
			const end = sameEnd(line.slice(start), now.slice(start))
			return [
				{
					range: { start: old.position(at, start), end: old.position(at, line.length - end) },
					newText: now.slice(start, now.length - end),
				},
			]
		})
	}
	const text = next.join('\n')
	let start = sameStart(old.source, text)
	// A line break of the file can be two characters, so an edit never starts or ends inside one: it takes whole lines.
	start = old.source.lastIndexOf('\n', start - 1) + 1
	const end = sameEnd(old.source.slice(start), text.slice(start))
	const eol = /\r\n|\r|\n/.exec(before)?.[0] ?? '\n'
	return [
		{
			range: { start: old.positionAt(start), end: old.positionAt(old.source.length - end) },
			newText: text.slice(start, text.length - end).replaceAll('\n', eol),
		},
	]
}

/** How many characters two texts share from their start. Half of a surrogate pair is never counted. */
function sameStart(a: string, b: string): number {
	let at = 0
	while (at < a.length && at < b.length && a[at] === b[at]) at++
	return at > 0 && /[\uD800-\uDBFF]/.test(a[at - 1] as string) ? at - 1 : at
}

function sameEnd(a: string, b: string): number {
	let at = 0
	while (at < a.length && at < b.length && a[a.length - 1 - at] === b[b.length - 1 - at]) at++
	return at > 0 && /[\uDC00-\uDFFF]/.test(a[a.length - at] as string) ? at - 1 : at
}
