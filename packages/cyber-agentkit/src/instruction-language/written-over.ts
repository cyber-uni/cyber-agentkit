import { takesKey, withKey, withoutKey } from './annotations.js'
import type { InstructionModel } from './instruction-model.js'
import {
	type InstructionLayout,
	type InstructionLayoutComment,
	parseInstructionFile,
	readInstructionLayout,
} from './parse-instruction-file.js'
import { itemColumn } from './read-markdown.js'
import { asWritten, normalizedText, replaceSpans, type Span } from './source-text.js'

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
 *
 * A guide can hold hundreds of them, so the text is read once to place them all and once to see that each reads back.
 */
export function writeWrittenOver(text: string, path: string, records: readonly InstructionWrittenOver[]): string {
	const source = normalizedText(text)
	const read = readInstructionLayout(source, path)
	if (read === undefined) return text
	const places = placesIn(source, read.layout)
	const removals = [...bySection(records)].flatMap(([section, overs]) =>
		besideRemove(places, read.model, section, overs),
	)
	let statements = onStatements(places, read, records)
	for (;;) {
		const next = replaceSpans(source, [...statements.map(({ drafts }) => drafts[0] as Span), ...removals])
		const entries = statements.length === 0 ? [] : parseInstructionFile(next, path)?.entries
		// One that does not read back can keep those after it from it too, so only the first is placed another way.
		const failed = statements.find(({ entry, over }) => entries?.[entry]?.over !== over)
		if (failed === undefined) return asWritten(text, next)
		failed.drafts.shift()
		statements = statements.filter(({ drafts }) => drafts.length > 0)
	}
}

/** An `over` to write on a statement, by its index in the model, and the ways left to write it, best first. */
type OnStatement = { entry: number; over: string; drafts: Span[] }

/** Where the comments and the lines of a text are. */
type Places = {
	/** The comments of a declaration, in file order. */
	of: (kind: 'section' | 'entry', index: number) => readonly InstructionLayoutComment[]
	lines: readonly string[]
	/** The offset a line ends at, before its line break. */
	endOf: (line: number) => number
	/** A comment's text replaced. A comment replaced by nothing takes the line it stood alone on with it. */
	replaced: (comment: InstructionLayoutComment, text: string) => Span
}

function placesIn(source: string, { lines, comments }: InstructionLayout): Places {
	const starts = [0]
	for (const line of lines) starts.push((starts.at(-1) as number) + line.length + 1)
	const startOf = (line: number) => starts[line] as number
	const endOf = (line: number) => startOf(line + 1) - 1
	const held = new Map<string, InstructionLayoutComment[]>()
	for (const comment of comments) {
		const { target } = comment
		if (target === undefined || target.kind === 'file') continue
		const key = `${target.kind} ${target.kind === 'entry' ? target.entry : target.section}`
		held.set(key, [...(held.get(key) ?? []), comment])
	}
	return {
		of: (kind, index) => held.get(`${kind} ${index}`) ?? [],
		lines,
		endOf,
		replaced: (comment, text) => {
			const [from, to] = [startOf(comment.start), endOf(comment.end)]
			const start = source.indexOf(comment.text, from)
			const end = start + comment.text.length
			const isAlone = text === '' && `${source.slice(from, start)}${source.slice(end, to)}`.trim() === ''
			return isAlone ? { start: from, end: to + 1, text } : { start, end, text }
		},
	}
}

/** The first statement of each ID in its section, with the ways its `over` can be written. */
function onStatements(
	places: Places,
	{ model: { entries = [] } }: { model: InstructionModel },
	records: readonly InstructionWrittenOver[],
): OnStatement[] {
	const keyOf = (section: number | undefined, id: string) => `${section ?? ''} ${id}`
	const overs = new Map(
		records.flatMap((one) => (one.removes ? [] : [[keyOf(one.section, one.id), one.over] as const])),
	)
	return entries.flatMap(({ id, section, over: held, range }, entry): OnStatement[] => {
		const key = id === undefined ? undefined : keyOf(section, id)
		const over = key === undefined ? undefined : overs.get(key)
		if (key === undefined || over === undefined) return []
		overs.delete(key)
		if (over === held) return []
		const own = places.of('entry', entry)
		const comment =
			own.find(holdsKey('over')) ?? own.find(({ annotation }) => annotation && takesKey(annotation, 'over'))
		if (comment) return [{ entry, over, drafts: [places.replaced(comment, withKey(comment.text, 'over', over))] }]
		// After the item's last line, or else after a blank one, for an item that ends in HTML, which only a blank line ends.
		// At one line, the comment of a nested item stands before that of the item that holds it, which the model gives first.
		const at = places.endOf(range.endLine - 1)
		const line = `${' '.repeat(itemColumn(places.lines[range.startLine - 1] ?? ''))}<!-- ail over: ${over} -->`
		return [{ entry, over, drafts: ['\n', '\n\n'].map((gap) => ({ start: at, end: at, text: `${gap}${line}` })) }]
	})
}

/** The values recorded for the IDs each section removes. */
function bySection(records: readonly InstructionWrittenOver[]): Map<number, Map<string, string>> {
	const all = new Map<number, Map<string, string>>()
	for (const { section, id, over, removes } of records)
		if (removes && section !== undefined)
			all.set(section, (all.get(section) ?? new Map<string, string>()).set(id, over))
	return all
}

/** The values stand in the order of all the IDs the section removes, so they are written once, by its last `remove`. */
function besideRemove(places: Places, model: InstructionModel, section: number, overs: Map<string, string>): Span[] {
	const values = (model.sections[section]?.removes ?? []).map(({ id }) => overs.get(id))
	if (!values.length || values.includes(undefined)) return []
	const own = places.of('section', section)
	const last = own.filter(holdsKey('remove')).at(-1)
	if (last === undefined) return []
	return own.flatMap((comment) => {
		let text = comment.text
		for (let next = withoutKey(text, 'over'); next !== text; next = withoutKey(text, 'over')) text = next
		if (comment === last) text = withKey(text, 'over', values.join(', '))
		return text === comment.text ? [] : [places.replaced(comment, text)]
	})
}

const holdsKey = (key: string) => (comment: InstructionLayoutComment) =>
	comment.annotation?.keys.some((one) => one.key === key) === true
