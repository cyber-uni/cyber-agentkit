import { type Annotation, isToolOnly, parseAnnotation, renderAnnotation } from './annotations.js'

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
 * passed over, then each comment, a comment over several lines too, is part of the run, and blank lines between those
 * comments do not end it (instruction-heading-comments R1). The first line that is neither blank nor a comment ends it.
 * A comment that does not close ends it. Lines may end in `\r`.
 */
export function readHeadingRun(lines: readonly string[], from: number): HeadingRun {
	let start = from
	while (start < lines.length && (lines[start] as string).trim() === '') start++
	const comments: HeadingRunComment[] = []
	let end = start
	let cursor = start
	while (cursor < lines.length) {
		if ((lines[cursor] as string).trim() === '') {
			cursor++
			continue
		}
		if (!commentStart.test(lines[cursor] as string)) break
		const comment = readComment(lines, cursor)
		if (!comment) break
		const annotation = parseAnnotation(comment.text)
		comments.push({ ...comment, ...(annotation ? { annotation } : {}) })
		cursor = comment.end + 1
		end = cursor
	}
	const gap = start > from
	const annotated = comments.some((comment) => comment.annotation !== undefined)
	return { start, end, gap, comments, annotated, belongs: comments.length > 0 && (annotated || !gap) }
}

/**
 * The run's comments with `added` merged into the language's annotation as format writes it (instruction-format R1,
 * R27): one `ail` comment, in the place of the run's first one of the language, holding the keys of `added` and of every
 * such annotation of the run in canonical order, and every other comment, a tool's too, where it stood. `undefined` when
 * the run holds no annotation of the language, or one with text after its `-->`, which format keeps as written (R26).
 */
function mergedRun(lines: readonly string[], run: HeadingRun, added: Annotation): string[] | undefined {
	const own = run.comments.filter((comment) => comment.annotation && !isToolOnly(comment.annotation))
	if (own.length === 0 || own.some((comment) => comment.trailing !== undefined)) return undefined
	const merged = renderAnnotation([added, ...own.map((comment) => comment.annotation as Annotation)])
	return run.comments.flatMap((comment) => {
		if (comment === own[0]) return [merged]
		if (own.includes(comment)) return []
		return lines.slice(comment.start, comment.end + 1)
	})
}

/** The run's comments with `comment`, a tool's, after its last annotation, or `undefined` when it holds none. */
function afterAnnotations(lines: readonly string[], run: HeadingRun, comment: string): string[] | undefined {
	const last = run.comments.filter((one) => one.annotation).at(-1)
	if (last === undefined) return undefined
	return [...lines.slice(run.start, last.end + 1), comment, ...lines.slice(last.end + 1, run.end)]
}

/**
 * Writes `comment`, one tagged comment line, into the run under the heading whose next line is `from`, in the canonical
 * form of instruction-format R1, R5 and R27, as `formatInstructionFile` would leave it: one blank line between the heading
 * and the run, and one blank line before the text after it. When the run holds an annotation of the language, the keys of
 * `comment` go into it, one `ail` comment in the place of its first one (`renderAnnotation`); otherwise `comment` is the
 * run's first line, the run's own comments right after it. A tool's comment is never merged (design D16): one given as
 * `comment` goes after the run's last annotation. Each annotation of the run is still read. A run that does
 * not stay with the heading (`belongs`) is left as the text it is, after the new comment. Blank lines that end the lines
 * given are kept as they are.
 */
export function withHeadingComment(lines: readonly string[], from: number, comment: string): string[] {
	const run = readHeadingRun(lines, from)
	const added = parseAnnotation(comment)
	const write = added && isToolOnly(added) ? () => afterAnnotations(lines, run, comment) : undefined
	const merged = run.belongs && added ? (write ? write() : mergedRun(lines, run, added)) : undefined
	// without an annotation to merge into (or one that cannot be read), `comment` is the run's first line
	const prepended = [comment, ...(run.belongs ? lines.slice(run.start, run.end) : [])]
	const head = merged ?? prepended
	const rest = lines.slice(run.belongs ? run.end : from)
	const text = rest.findIndex((line) => line.trim() !== '')
	const after = text === -1 ? rest : ['', ...rest.slice(text)]
	return [...lines.slice(0, from), '', ...head, ...after]
}
