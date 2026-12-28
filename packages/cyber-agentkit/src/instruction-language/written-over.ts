import { replaced, withItemComment } from './annotate-instruction-id.js'
import { withKey, withoutKey } from './annotations.js'
import { type InstructionLayoutComment, readInstructionLayout } from './parse-instruction-file.js'
import { asWritten, normalizedText } from './source-text.js'

/** What a statement a section writes, or one its `remove` names, was written over (design D17). */
export type InstructionWrittenOver = {
	/** The index of the section in the model; none for the text before the first heading. */
	section?: number | undefined
	id: string
	over: string
	/** The section's `remove` names it. */
	removes: boolean
}

/**
 * The text with an `over` on each statement given, the first one of its ID in its section, and beside each `remove` that
 * has a value for every ID it names. One that cannot be placed is left out. The given text is not changed.
 */
export function writeWrittenOver(text: string, path: string, records: readonly InstructionWrittenOver[]): string {
	let source = normalizedText(text)
	for (const { section, id, over } of records.filter(({ removes }) => !removes))
		source = onStatement(source, path, section, id, over)
	for (const section of new Set(records.flatMap((one) => (one.removes ? [one.section] : []))))
		source = besideRemove(
			source,
			path,
			section,
			new Map(records.flatMap((one) => (one.removes && one.section === section ? [[one.id, one.over] as const] : []))),
		)
	return asWritten(text, source)
}

function onStatement(source: string, path: string, section: number | undefined, id: string, over: string): string {
	const read = readInstructionLayout(source, path)
	const index = read?.model.entries?.findIndex((one) => one.id === id && one.section === section) ?? -1
	const entry = read?.model.entries?.[index]
	if (!read || !entry || entry.over === over) return source
	const { lines, comments } = read.layout
	const own = comments.filter(({ target }) => target?.kind === 'entry' && target.entry === index)
	const comment = own.find(holdsKey('over')) ?? own.find(({ annotation }) => annotation !== undefined)
	const drafts = comment
		? replaced(lines, comment, withKey(comment.text, 'over', over))
		: withItemComment(lines, entry.range, `<!-- ail over: ${over} -->`)
	return (
		drafts
			.map((draft) => draft.join('\n'))
			.find((draft) => readInstructionLayout(draft, path)?.model.entries?.[index]?.over === over) ?? source
	)
}

/** The values stand in the order of all the IDs the section removes, so they are written once, by its last `remove`. */
function besideRemove(source: string, path: string, section: number | undefined, overs: Map<string, string>): string {
	const commentsOf = (text: string) =>
		(readInstructionLayout(text, path)?.layout.comments ?? []).filter(
			({ target }) => target?.kind === 'section' && target.section === section,
		)
	const removes =
		section === undefined ? [] : (readInstructionLayout(source, path)?.model.sections[section]?.removes ?? [])
	const values = removes.map(({ id }) => overs.get(id))
	if (!values.length || values.includes(undefined)) return source
	let next = source
	for (let held = commentsOf(next).find(holdsKey('over')); held; held = commentsOf(next).find(holdsKey('over')))
		next = write(next, held, withoutKey(held.text, 'over'))
	const last = commentsOf(next).filter(holdsKey('remove')).at(-1)
	return last ? write(next, last, withKey(last.text, 'over', values.join(', '))) : source
}

const holdsKey = (key: string) => (comment: InstructionLayoutComment) =>
	comment.annotation?.keys.some((one) => one.key === key) === true

const write = (source: string, comment: InstructionLayoutComment, text: string) =>
	(replaced(source.split('\n'), comment, text)[0] ?? []).join('\n')
