import { locateTagged, parseKey, parseVersion } from './annotations.js'
import type { InstructionKeyRanges, InstructionRange } from './source-text.js'

/** One key of an annotation comment, its items, and where each is written. */
export type InstructionAnnotationKey = { key: string; values: string[] } & InstructionKeyRanges

/** Everything an annotation comment says. Positions count from the start of the comment given. */
export type InstructionAnnotationComment = {
	/** The version, when the comment writes one. */
	version?: string
	/** Where the version is written; present with `version`. */
	versionRange?: InstructionRange
	keys: InstructionAnnotationKey[]
	/** Each part that could not be read, as written without the space around it. */
	unread: { text: string; range: InstructionRange }[]
}

/** What an annotation comment is written from. What `readAnnotationComment` answers is one. */
export type InstructionAnnotationWrite = {
	version?: string
	keys: readonly { key: string; values: readonly string[] }[]
	/** Parts that were read but not understood. A comment that has any is not written, since they would be lost. */
	unread?: readonly unknown[]
}

/** What writing an annotation comment answers. */
export type InstructionAnnotationWritten =
	| { status: 'written'; text: string }
	| { status: 'invalid-version' }
	| { status: 'invalid-key'; key: string }
	| { status: 'invalid-value'; key: string }
	| { status: 'unread' }

/**
 * Reads one annotation comment, `<!-- ail ... -->`, without a file. A tagged comment that holds nothing, or only parts
 * that cannot be read, is still answered. Answers `undefined` for a string that is not one tagged comment.
 */
export function readAnnotationComment(comment: string): InstructionAnnotationComment | undefined {
	const trimmed = comment.trim()
	// A comment ends at its first `-->`, so one inside means the string is more than one comment.
	if (trimmed.slice(4, -3).includes('-->')) return undefined
	const located = locateTagged(comment)
	if (located === undefined) return undefined
	const range = ({ start, end }: { start: number; end: number }): InstructionRange => {
		const line = (at: number) => comment.slice(0, at).split('\n').length
		return { start, end, startLine: line(start), endLine: line(end) }
	}
	return {
		...(located.version === undefined ? {} : { version: located.version.text, versionRange: range(located.version) }),
		keys: located.keys.map(({ key, keySpan, value, items }) => ({
			key,
			values: items.map(({ text }) => text),
			range: range({ start: keySpan.start, end: value.end }),
			valueRange: range(value),
			itemRanges: items.map(range),
		})),
		unread: (located.malformed ?? []).map((part) => ({ text: part.text, range: range(part) })),
	}
}

/**
 * Writes one annotation comment, the version first and then the keys in the order given, and answers it only when reading
 * it back gives the same version, keys, and values. Nothing is dropped, merged, or reordered.
 */
export function writeAnnotationComment({
	version,
	keys,
	unread,
}: InstructionAnnotationWrite): InstructionAnnotationWritten {
	if (unread !== undefined && unread.length > 0) return { status: 'unread' }
	if (version !== undefined && parseVersion(version) === undefined) return { status: 'invalid-version' }
	const unnamed = keys.find(({ key }) => parseKey(key) === undefined)
	if (unnamed !== undefined) return { status: 'invalid-key', key: unnamed.key }
	// A line break can end the block the comment sits in, and `-->` ends the comment, as `--!>` does in HTML.
	const unsafe = keys.find(({ values }) => values.length === 0 || values.some((value) => /[\r\n]|--!?>/.test(value)))
	if (unsafe !== undefined) return { status: 'invalid-value', key: unsafe.key }
	const parts = [
		...(version === undefined ? [] : [version]),
		...keys.map(({ key, values }) => `${key}: ${values.join(', ')}`),
	]
	const text = parts.length === 0 ? '<!-- ail -->' : `<!-- ail ${parts.join('; ')} -->`
	const read = readAnnotationComment(text)
	const same = (key: string, values: readonly string[], at: number) => {
		const held = read?.keys[at]
		return held?.key === key && JSON.stringify(held.values) === JSON.stringify(values)
	}
	const wrong = keys.find(({ key, values }, at) => !same(key, values, at))
	if (wrong !== undefined) return { status: 'invalid-value', key: wrong.key }
	// Every key read back as given, so anything more is what the last value let through.
	if (read === undefined || read.unread.length > 0 || read.keys.length !== keys.length || read.version !== version)
		return { status: 'invalid-value', key: keys.at(-1)?.key ?? '' }
	return { status: 'written', text }
}
