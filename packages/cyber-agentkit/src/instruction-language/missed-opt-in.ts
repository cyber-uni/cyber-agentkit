import { effectiveFrontMatter, frontMatterBlock } from './front-matter.js'
import { optInKey, optInMarker } from './language-version.js'
import { readBlocks } from './read-markdown.js'

/** The first comment written for the instruction language in a file that does not opt in, and how the file would opt in. */
export type MissedOptIn = { line: number; message: string }

/** `ail` as a word of its own at the start of a comment, in any case when a version follows: a misspelled tag still shows it. */
const taggedWord = /^ail(?![A-Za-z_-])/
const taggedVersion = /^ail[\s:v]*\d/i

function looksTagged(comment: string): boolean {
	const inner = comment.trim().slice('<!--'.length, -'-->'.length).trim()
	return taggedWord.test(inner) || taggedVersion.test(inner)
}

/**
 * Finds the sign that a file that does not opt in was meant to: a comment that starts with `ail` and stands where the
 * reader looks for one, so not in a code block or a code span (instruction-check R42). Only for a file already known not
 * to opt in. It asks no question of the wording: whichever way the opt-in is misspelled, the comments are what show it.
 */
export function findMissedOptIn(text: string): MissedOptIn | undefined {
	// Most files hold no such comment, and reading Markdown costs far more than this look.
	if (!/<!--\s*ail/i.test(text)) return undefined
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const front = frontMatterBlock(source)
	const { comments } = readBlocks(source.split('\n'), front?.lines ?? 0)
	const first = comments.find((comment) => looksTagged(comment.text))
	if (!first) return undefined
	const fix = effectiveFrontMatter(front?.value)
		? `write \`metadata.${optInKey}\` in its front matter`
		: `write \`${optInMarker}\` before the first heading`
	return {
		line: first.start + 1,
		message: `the file has an \`ail\` comment but does not opt in to the instruction language, so nothing in it is checked; to opt in, ${fix}`,
	}
}
