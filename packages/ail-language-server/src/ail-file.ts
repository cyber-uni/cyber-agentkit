import {
	type InstructionEdge,
	type InstructionEntry,
	type InstructionSection,
	normalizeInstructionText,
	parseInstructionFile,
} from 'cyber-agentkit/instruction-language'
import { declaredPosition, type IdForm } from './declared-position.js'
import { shortestAddresses } from './match-address.js'
import { type Position, sourceText } from './source-text.js'

/** From `start` up to `end`: 0-based lines and UTF-16 offsets in them, of the text as it was given. */
export type TextRange = { start: Position; end: Position }

/** An id a file declares: a section's or an entry's. */
export type DeclaredId = {
	kind: 'section' | 'entry'
	form: IdForm
	id: string
	/** Its full path, such as `rules/F1/R4`, which no other id of the file that can be cited has. */
	idPath: string
	anchorPath?: string
	/** The shortest address that names it; absent when none does, as when two sections share one path. */
	address?: string
	/** The heading, or the entry's first words. */
	text: string
	/** The id alone, as `declaredPosition` finds it. */
	position: TextRange
	/** The whole section or entry. */
	range: TextRange
	/** The heading level of a section. */
	level?: number
}

/** A place that names an id. A range such as `#{R1..R3}` is one citation for each id it takes in. */
export type Citation = {
	/** The file it is written in. */
	file: string
	kind: 'mention' | 'depends' | 'extends'
	/** What it names: the file, and the address of the id there. */
	names: { file: string; address: string }
	/** The target as written, such as `rules.md#R4`; for one id of a group, the target it stands for. */
	target: string
	/** Where it is written; for one id of a group, its own address, or the range that takes it in. */
	range: TextRange
	/** The address alone. Absent where the file does not spell it out: in a range, or in a value YAML writes otherwise. */
	address?: TextRange
}

/** What the index holds of one file. Plain data, so that it can be stored. */
export type AilFile = { ids: DeclaredId[]; citations: Citation[] }

/**
 * What a file declares and cites, or `undefined` when it does not opt in or cannot be read. `fileOf` gives the one name
 * the index knows a file by. A citation that names a reference, such as `ref:commit.message#R1`, is left out: which file
 * that is takes more than the text to know.
 */
export function readAilFile(file: string, text: string, fileOf: (path: string) => string): AilFile | undefined {
	// Both ways to opt in write the word, and most Markdown files do not, so they are not parsed.
	if (!/\bail\b/.test(text)) return undefined
	const model = parseInstructionFile(text, file)
	if (model === undefined) return undefined
	const source = normalizeInstructionText(text)
	const { positionAt, lines, position } = sourceText(text)
	const rangeAt = (start: number, end: number): TextRange => ({ start: positionAt(start), end: positionAt(end) })

	const declared = (kind: DeclaredId['kind'], one: InstructionSection | InstructionEntry): DeclaredId[] => {
		if (one.id === undefined || one.idPath === undefined) return []
		const { form, span } = declaredPosition(source, one)
		return [
			{
				kind,
				form,
				id: one.id,
				idPath: one.idPath,
				...(one.anchorPath === undefined ? {} : { anchorPath: one.anchorPath }),
				text: 'heading' in one ? one.heading : firstWords(source, span.end, one.stateRange?.end),
				position: rangeAt(span.start, span.end),
				range: rangeAt(one.range.start, one.range.end),
				...('level' in one ? { level: one.level } : {}),
			},
		]
	}
	const ids = [
		...model.sections.flatMap((one) => declared('section', one)),
		...(model.entries ?? []).flatMap((one) => declared('entry', one)),
	].sort((a, b) => a.position.start.line - b.position.start.line)
	for (const [one, address] of shortestAddresses(ids)) one.address = address

	const files = new Map<string, string>([[model.path, file]])
	const named = (path: string) => {
		const known = files.get(path) ?? fileOf(path)
		files.set(path, known)
		return known
	}
	const cited = (edge: InstructionEdge): Citation[] => {
		if (edge.id === undefined || edge.parsed.kind !== 'path') return []
		const { range, target, group, line } = edge
		const written = range && source.slice(range.start, range.end)
		const at =
			range === undefined
				? undefined
				: group !== undefined
					? written?.includes('..')
						? undefined
						: range
					: written === target
						? { start: range.start + target.indexOf('#') + 1, end: range.end }
						: undefined
		return [
			{
				file,
				kind: edge.kind === 'mention' ? 'mention' : (edge.relation ?? 'depends'),
				names: { file: named(edge.path), address: edge.id },
				target,
				range: range
					? rangeAt(range.start, range.end)
					: { start: position(line - 1, 0), end: position(line - 1, lines[line - 1]?.length ?? 0) },
				...(at ? { address: rangeAt(at.start, at.end) } : {}),
			},
		]
	}
	const citations = [...model.edges, ...(model.mentions ?? [])]
		.flatMap(cited)
		.sort((a, b) => a.range.start.line - b.range.start.line || a.range.start.character - b.range.start.character)
	return { ids, citations }
}

/** The words after an entry's id and its state, cut to what a list shows. */
function firstWords(source: string, idEnd: number, stateEnd: number | undefined) {
	const lineEnd = source.indexOf('\n', idEnd)
	const start = stateEnd === undefined ? idEnd + 2 : source.indexOf(')', stateEnd) + 1
	const words = source
		.slice(start, lineEnd < 0 ? source.length : lineEnd)
		.replace(/^[.:)|\u2014]?\s*/, '')
		.trim()
	return words.length > 60 ? `${words.slice(0, 59).trimEnd()}…` : words
}
