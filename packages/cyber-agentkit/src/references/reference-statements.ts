import { boldIdentifierPattern } from '../instruction-language/identifier.js'
import { optInMarker } from '../instruction-language/language-version.js'
import { parseInstructionFile, readInstructionLayout } from '../instruction-language/parse-instruction-file.js'
import { fingerprint } from '../instruction-language/states.js'
import type { WarnFn } from './reference-codes.js'

/*
 * How the labelled statements of one section are laid over those of the section below it (statement-override): text in,
 * text out, with where each statement came from.
 */

/** A labelled list item or paragraph of a section's text; `start` and `end` are offsets into that text. */
export type Statement = { id: string; start: number; end: number }

const opened = `${optInMarker}\n\n`
const listMarker = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/

/** The start of the line `at` is on, when only blanks stand before it, so an item is read with its indent. */
const lineStart = (text: string, at: number) => {
	const start = text.lastIndexOf('\n', at - 1) + 1
	return text.slice(start, at).trim() ? at : start
}

/** The labelled statements of the text of one section, in order; an ID it declares twice is there twice. */
export function statementsOf(text: string): Statement[] {
	if (!text.includes('**')) return []
	const model = parseInstructionFile(`${opened}${text}`, 'section.md', {})
	return (model?.entries ?? []).flatMap(({ range }): Statement[] => {
		const start = lineStart(text, range.start - opened.length)
		const own = text.slice(start, range.end - opened.length).trimEnd()
		const id = boldIdentifierPattern.exec(own.replace(listMarker, '').trimStart())?.[1]
		return id === undefined ? [] : [{ id, start, end: start + own.length }]
	})
}

const holds = (one: Statement, other: Statement) =>
	one !== other && one.start <= other.start && one.end >= other.end && one.end - one.start > other.end - other.start
const nestedIn = (all: readonly Statement[], held: Statement) => all.filter((one) => holds(held, one))
const topLevel = (all: readonly Statement[]) => all.filter((one) => !all.some((other) => holds(other, one)))

/** The value a `seal` of this one statement would hold, which is what `over` records (statement-override K54). */
export function printOf(statement: string): string {
	const width = /^[ \t]*/.exec(statement)?.[0].length ?? 0
	const flush = statement
		.split('\n')
		.map((line) => line.slice(Math.min(width, line.search(/\S|$/))))
		.join('\n')
	const covered = readInstructionLayout(`${opened}${flush}`, 'statement.md', {})?.layout.coveredStatements.get(0)
	return fingerprint(covered ?? '')
}

/**
 * A statement a composed section holds: the file that supplied it, and the text an override's `over` is held against,
 * which no `user`, `local`, or managed file counts for (statement-override R278). An ID held twice has two of them.
 */
export type HeldStatement = { id: string; by: string; shared?: readonly string[] }

/** The statements of a section's text, in order, with those a personal or managed file took out of it by name. */
export type Held = { statements: readonly HeldStatement[]; gone: ReadonlyMap<string, readonly string[] | undefined> }

export const nothingHeld: Held = { statements: [], gone: new Map() }

/** A record of which text a statement was removed or replaced over. */
export type WrittenOver = { id: string; over?: string }

/** What a section of an override says of the statements below: the ones it takes out, and what it wrote each over. */
export type SectionOverride = { removes: readonly WrittenOver[]; overs: readonly WrittenOver[] }

/**
 * A statement of the author's an override replaces or removes: the `over` it says, and the value that is right now
 * (statement-override R275, R276).
 */
export type Overridden = {
	by: string
	path: string
	/** The index of the override's section in the model of its file; none for the text before the first heading. */
	section?: number | undefined
	id: string
	over?: string | undefined
	print: string
	removes: boolean
}

/** A statement an override's `remove` took out, and the file that did (statement-override R284). */
export type RemovedStatement = { path: string; id: string; by: string }

/** Who lays a section over another, and what it tells as it does. */
export type Laying = {
	/** The heading path of the section, for a message. */
	path: string
	/** The label of the file that is laid over. */
	by: string
	/** The file is a `user`, `local`, or managed one: what it changes is no change of the author's. */
	personal: boolean
	/** The text with each citation as its author wrote it. */
	restore: (text: string) => string
	warn: WarnFn
	/** The index of the override's section in the model of its file. */
	section?: number | undefined
	overridden: Overridden[]
	removed: RemovedStatement[]
}

/** What a file's own text of a section holds, before anything is laid over it. */
export function heldBy(text: string, { by, personal, restore }: Pick<Laying, 'by' | 'personal' | 'restore'>): Held {
	return {
		statements: statementsOf(text).map(({ id, start, end }) => ({
			id,
			by,
			...(personal ? {} : { shared: [printOf(restore(text.slice(start, end)))] }),
		})),
		gone: new Map(),
	}
}

export const joinHeld = (below: Held, above: Held): Held => ({
	statements: [...below.statements, ...above.statements],
	gone: below.gone,
})

type Shape = { indent: string; mark: string }

const shapeOf = (statement: string): Shape => {
	const [, indent = '', mark = ''] = /^([ \t]*)((?:[-*+]|\d+[.)])[ \t]+)?/.exec(statement) as RegExpExecArray
	return { indent, mark }
}

/** `statement` with the indent and the list marker of the statement it stands in place of, or after. */
function shaped(statement: string, { indent, mark }: Shape): string {
	const from = shapeOf(statement)
	const width = from.indent.length + from.mark.length
	const [first = '', ...rest] = statement.split('\n')
	const pad = indent + ' '.repeat(mark.length)
	const moved = rest.map((line) => (line.trim() ? pad + line.slice(Math.min(width, line.search(/\S/))) : ''))
	return [indent + mark + first.slice(width), ...moved].join('\n')
}

type Cut = { start: number; end: number; text?: string }

/**
 * `text` with each cut taken out, or its text put there. A cut that leaves two blank lines together takes one of them, and
 * one that leaves nothing after it takes the line breaks before it.
 */
function edited(text: string, cuts: readonly Cut[]): string {
	return [...cuts]
		.sort((a, b) => b.start - a.start)
		.reduce((left, { start, end, text: put }) => {
			if (put !== undefined) return left.slice(0, start) + put + left.slice(end)
			const before = left.slice(0, start)
			const after = left.slice(end).replace(/^[ \t]*\n/, '')
			if (!after.trim()) return before.trimEnd()
			return before + (/(?:^|\n)[ \t]*\n$|^$/.test(before) ? after.replace(/^(?:[ \t]*\n)+/, '') : after)
		}, text)
}

/** Warns of what an override says of the statements below in a section that does not merge by statement (R257). */
export function warnUnused(
	{ removes, overs }: SectionOverride,
	why: string,
	{ path, warn }: Pick<Laying, 'path' | 'warn'>,
	own: boolean,
): void {
	for (const { id } of removes)
		warn('statement-unmatched', `it removes ${id} from "${path}", which removes nothing: ${why}`, { own })
	for (const { id } of overs)
		warn('statement-unmatched', `the \`over\` of ${id} in "${path}" has nothing to act on: ${why}`, { own })
}

/**
 * An override's section laid over the one below, statement by statement (statement-override R246 to R248, R251, R252,
 * R255, R260, R297). A statement whose ID the section below holds takes that one's place, a removed one is left out, and
 * each other one goes after the last. Other text of the override goes last, with a warning, since nothing says whether it
 * adds to the text below or stands for it.
 */
export function mergeStatements(
	below: { text: string; held: Held },
	above: { text: string } & SectionOverride,
	laying: Laying,
): { text: string; held: Held } {
	const { path, by, personal, warn } = laying
	const under = statementsOf(below.text)
	const written = statementsOf(above.text)
	const writes = new Set(written.map(({ id }) => id))
	const heldAt = new Map(under.map((one, at) => [one, below.held.statements[at]] as const))
	const sharedOf = (id: string) => {
		const held = under.filter((one) => one.id === id).map((one) => heldAt.get(one)?.shared)
		return held.some((one) => one !== undefined) ? held.flatMap((one) => one ?? []) : undefined
	}

	const removes = above.removes.filter(({ id }) => {
		if (writes.has(id))
			warn('statement-unmatched', `it writes ${id} in "${path}" and removes it too; the statement it writes stays`, {
				own: true,
			})
		return !writes.has(id)
	})
	const removed = new Set(removes.map(({ id }) => id))
	const acted = topLevel(under.filter(({ id }) => writes.has(id) || removed.has(id)))
	const present = new Set(under.map(({ id }) => id))

	/** Holds what the override says a statement was written over against what it says now. */
	const compare = ({ id, over }: WrittenOver, isRemoval: boolean) => {
		if (!present.has(id)) {
			// Missing only because a personal or managed file took it out by name: no news to whoever wrote this one.
			const gone = below.held.gone.has(id)
			const shared = below.held.gone.get(id)
			if (gone && (over === undefined || shared === undefined || shared.includes(over))) return
			if (over !== undefined)
				warn(
					'statement-changed',
					`${isRemoval ? 'it removes' : 'it replaces'} ${id} in "${path}", ${gone ? 'which says something else now than what it was written over' : `which the section below no longer holds${isRemoval ? '' : ', so it is added as a new statement'}`}; check whether the change still fits`,
				)
			else if (isRemoval)
				warn('statement-unmatched', `it removes ${id} from "${path}", which the section below does not hold`)
			return
		}
		const shared = sharedOf(id)
		if (shared === undefined) return
		laying.overridden.push({
			by,
			path,
			section: laying.section,
			id,
			over,
			print: shared[0] as string,
			removes: isRemoval,
		})
		if (over !== undefined && !shared.includes(over))
			warn(
				'statement-changed',
				`${isRemoval ? 'it removes' : 'it replaces'} ${id} in "${path}", which says something else now than what it was written over; check whether the change still fits, then write \`over: ${shared[0]}\``,
			)
	}
	for (const one of removes) compare(one, true)
	for (const id of writes) compare({ id, ...above.overs.find((one) => one.id === id) }, false)

	// Each statement the override writes goes where the section below holds its ID, or stays inside the one that holds it.
	const placed = new Map<string, Statement>()
	for (const one of written) if (!placed.has(one.id) && acted.some(({ id }) => id === one.id)) placed.set(one.id, one)
	const moved = [...placed.values()]
	const textOf = (one: Statement) =>
		edited(
			above.text.slice(one.start, one.end),
			topLevel(moved.filter((other) => holds(one, other))).map(({ start, end }) => ({
				start: start - one.start,
				end: end - one.start,
			})),
		).trimEnd()
	const cuts = acted.map((one): Cut => {
		for (const { id: lost } of nestedIn(under, one))
			if (!writes.has(lost) && !removed.has(lost))
				warn('statement-lost', `${lost} in "${path}" goes with ${one.id}, which holds it and which this file changes`)
		if (removed.has(one.id)) {
			laying.removed.push({ path, id: one.id, by })
			return { start: one.start, end: one.end }
		}
		const own = textOf(placed.get(one.id) as Statement)
		return { start: one.start, end: one.end, text: shaped(own, shapeOf(below.text.slice(one.start, one.end))) }
	})
	for (const { id } of removes)
		if (present.has(id) && !acted.some((one) => one.id === id)) laying.removed.push({ path, id, by })

	const added = topLevel(written).filter((one) => placed.get(one.id) !== one)
	const text = withAdded(below.text, under, cuts, added.map(textOf))
	const other = edited(
		above.text,
		topLevel(written).map(({ start, end }) => ({ start, end })),
	).trim()
	if (other)
		warn(
			'section-mixed',
			`"${path}" holds labelled statements and other text: the statements below are kept, and the other text goes last; mark the section \`<!-- merge: replace -->\` to replace it whole, or give that text a label`,
		)
	const result = other ? [text.trimEnd(), other].filter(Boolean).join('\n\n') : text

	const kept = new Map<string, HeldStatement[]>()
	for (const one of under)
		if (!writes.has(one.id)) kept.set(one.id, [...(kept.get(one.id) ?? []), heldAt.get(one) ?? { id: one.id, by }])
	// Of an ID that goes in both places it is held, the ones that went with another statement are not left.
	for (const one of acted)
		for (const lost of nestedIn(under, one)) {
			const left = kept.get(lost.id)?.filter((held) => held !== heldAt.get(lost))
			if (left) kept.set(lost.id, left)
		}
	const own = new Map(heldBy(above.text, laying).statements.map((one) => [one.id, one]))
	const statements = statementsOf(result).map(({ id }): HeldStatement => {
		const mine = own.get(id)
		if (!mine) return kept.get(id)?.shift() ?? { id, by }
		const shared = personal ? sharedOf(id) : mine.shared
		return { id, by, ...(shared ? { shared } : {}) }
	})
	const gone = new Map(below.held.gone)
	if (personal) for (const { id } of removes) if (present.has(id)) gone.set(id, sharedOf(id))
	return { text: result, held: { statements, gone } }
}

/**
 * The text below with its cuts made and the new statements after the last one left at its top level and all that one
 * holds, or where the last one stood when none is left (R297). Each takes that one's list marker, the next number of a
 * numbered list included.
 */
function withAdded(below: string, under: readonly Statement[], cuts: readonly Cut[], added: readonly string[]): string {
	if (!added.length) return edited(below, cuts)
	const top = topLevel(under)
	const isCut = (one: Statement) =>
		cuts.some(({ start, end, text }) => text === undefined && start <= one.start && end >= one.end)
	const left = top.filter((one) => !isCut(one))
	const last = (left.at(-1) ?? top.at(-1)) as Statement
	const like = shapeOf(below.slice(last.start, last.end))
	const number = left.length ? Number(/^\d+/.exec(like.mark)?.[0] ?? 0) : 0
	const isLoose = top.some(
		(one, at) => at > 0 && /\n[ \t]*\n[ \t]*$/.test(below.slice((top[at - 1] as Statement).end, one.start)),
	)
	const gap = like.mark && !isLoose ? '\n' : '\n\n'
	const text = added
		.map((one, at) => shaped(one, { ...like, mark: like.mark.replace(/^\d+/, () => String(number + at + 1)) }))
		.join(gap)
	const at = cuts.find(({ start }) => start === last.start)
	if (!left.length)
		return edited(
			below,
			cuts.map((cut) => (cut === at ? { ...cut, text } : cut)),
		)
	if (at)
		return edited(
			below,
			cuts.map((cut) => (cut === at ? { ...cut, text: `${cut.text}${gap}${text}` } : cut)),
		)
	return edited(below, [...cuts, { start: last.end, end: last.end, text: `${gap}${text}` }])
}
