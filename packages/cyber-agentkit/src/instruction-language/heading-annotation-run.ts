import { type Annotation, parseAnnotation } from './annotations.js'

/**
 * A comment of the body: its first and last line (indexes into the lines given), its text up to and with its `-->`, and
 * `trailing`, the text after the `-->` on its last line, when there is any.
 */
export type BodyComment = { start: number; end: number; text: string; trailing?: string }

/**
 * The comment that starts on line `start`, ending at the first `-->` after its `<!--`, as CommonMark's HTML block does,
 * or `undefined` when none closes it. The end is found with string checks, not a regex, so a copy of this code in a bundle
 * trips no HTML-filter scanner.
 */
export function readComment(lines: readonly string[], start: number): BodyComment | undefined {
	const first = lines[start] as string
	for (let j = start; j < lines.length; j++) {
		const line = lines[j] as string
		const at = line.indexOf('-->', j === start ? first.indexOf('<!--') + 4 : 0)
		if (at < 0) continue
		const text = [...lines.slice(start, j), line.slice(0, at + 3)].join('\n').trim()
		const trailing = line.slice(at + 3).trim()
		return { start, end: j, text, ...(trailing === '' ? {} : { trailing }) }
	}
	return undefined
}

/** A comment of a heading's run, with what it reads to when it is an annotation (a tagged comment that parses). */
export type HeadingRunComment = BodyComment & { annotation?: Annotation }

/**
 * The comments under a heading, as the instruction parser reads them (instruction-model R42, R58, R61). Lines index the
 * lines given; `end` is the line after the run's last comment line, and `start` when the run holds no comment.
 */
export type HeadingRun = {
	/** The first non-blank line after the heading: where the run starts. */
	start: number
	end: number
	/** Whether blank lines stand between the heading and `start`. */
	gap: boolean
	comments: HeadingRunComment[]
	/** Whether a comment of the run is an annotation: the run is then the heading's annotation. */
	annotated: boolean
	/**
	 * Whether the run stays with the heading, apart from its text: it holds an annotation, or it stands right under the
	 * heading. A run of comments without the tag after a blank line is the section's text, as it was written.
	 */
	belongs: boolean
}

/** A line that opens a comment the parser can read under a heading: `<!--` indented by at most three spaces. */
const commentStart = /^ {0,3}<!--/

/**
 * Reads the run of comments under a heading, from `from`, the line after the heading's last line: the blank lines are
 * passed over, then each comment on consecutive lines, a comment over several lines too, is part of the run, until a
 * blank line or any other line. A comment that does not close ends it. Lines may end in `\r`.
 */
export function readHeadingRun(lines: readonly string[], from: number): HeadingRun {
	let start = from
	while (start < lines.length && (lines[start] as string).trim() === '') start++
	const comments: HeadingRunComment[] = []
	let end = start
	while (end < lines.length && commentStart.test(lines[end] as string)) {
		const comment = readComment(lines, end)
		if (!comment) break
		const annotation = parseAnnotation(comment.text)
		comments.push({ ...comment, ...(annotation ? { annotation } : {}) })
		end = comment.end + 1
	}
	const gap = start > from
	const annotated = comments.some((comment) => comment.annotation !== undefined)
	return { start, end, gap, comments, annotated, belongs: comments.length > 0 && (annotated || !gap) }
}

/**
 * Writes `comment`, one tagged comment line, as the first line of the run under the heading whose next line is `from`,
 * in the canonical form of instruction-format R5 and R27: one blank line between the heading and the run, the run's own
 * comments on the lines right after the new one, so each annotation of it is still read, and one blank line before the
 * text after it. A run that does not stay with the heading (`belongs`) is left as the text it is, after the new comment.
 * Blank lines that end the lines given are kept as they are.
 */
export function withHeadingComment(lines: readonly string[], from: number, comment: string): string[] {
	const run = readHeadingRun(lines, from)
	const kept = run.belongs ? lines.slice(run.start, run.end) : []
	const rest = lines.slice(run.belongs ? run.end : from)
	const text = rest.findIndex((line) => line.trim() !== '')
	const after = text === -1 ? rest : ['', ...rest.slice(text)]
	return [...lines.slice(0, from), '', comment, ...kept, ...after]
}
