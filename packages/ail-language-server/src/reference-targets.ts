// The `ref:` names of a file: where each is written, the files one leads to, the hint on one that leads nowhere, and the
// names to suggest.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { findInstructionSection, type InstructionEdge, parseInstructionFile } from 'cyber-agentkit/instruction-language'
import {
	type CompletionItem,
	CompletionItemKind,
	type Diagnostic,
	DiagnosticSeverity,
	InsertTextFormat,
	InsertTextMode,
	type Location,
} from 'vscode-languageserver'
import type { Guide } from './references.js'
import { closedEnd, closings, type Position, sourceText } from './source-text.js'

/** A place that names a reference, by offsets into the parsed text. */
type Use = {
	name: string
	address?: string
	/** What an `implements` says it fulfils, whose document has a name of its own. */
	version?: string
	start: number
	end: number
	/** The name is written elsewhere: a short key, or one address of a group. */
	elsewhere?: true
}

/** The names whose guide can answer a use, the likeliest first. */
const namesOf = ({ name, version }: Use) => (version === undefined ? [name] : [`${name}.interface`, name])

function usesIn(text: string, path: string): Use[] {
	const model = parseInstructionFile(text, path)
	if (!model) return []
	const { source, lines } = sourceText(text)
	const starts = lines.map((_, index) => lines.slice(0, index).reduce((sum, line) => sum + line.length + 1, 0))
	/** Where a line writes `target`, or the line where it writes it otherwise, as YAML can. */
	const onLine = (line: number, target: string) => {
		const written = lines[line - 1] ?? ''
		const start = starts[line - 1] ?? 0
		const at = written.indexOf(target)
		if (at >= 0) return { start: start + at, end: start + at + target.length }
		return { start: start + written.length - written.trimStart().length, end: start + written.trimEnd().length }
	}
	const ofEdge = ({ reference, parsed, id, range, group, line, target, key }: InstructionEdge): Use[] => {
		if (reference === undefined || (parsed.kind === 'reference' && parsed.invalid)) return []
		const use = { name: reference, ...(key === undefined ? {} : { elsewhere: true as const }) }
		const named = id === undefined ? use : { ...use, address: id }
		if (!range) return [{ ...named, ...onLine(line, target) }]
		if (group === undefined) return [{ ...named, start: range.start, end: range.end }]
		// Each member of a group has the range of its address, and the name before them belongs to none.
		const start = source.lastIndexOf(group, range.start)
		return [
			{ ...named, start: range.start, end: range.end, elsewhere: true },
			...(start < 0 ? [] : [{ ...use, start, end: start + group.length }]),
		]
	}
	return [
		...[...model.edges, ...(model.mentions ?? [])].flatMap(ofEdge),
		...(model.declarations ?? []).flatMap(({ reference, version, target, line }): Use[] => {
			if (reference === undefined) return []
			// The reference system's own line writes no `ref:`.
			const written = lines[line - 1]?.includes(target) ? target : target.replace(/^ref:/, '')
			return [{ name: reference, ...(version === undefined ? {} : { version }), ...onLine(line, written) }]
		}),
	]
}

/** The first of the names that is found, else what is said of the plain name. */
async function guideOf(use: Use, guide: (name: string) => Promise<Guide>): Promise<Guide> {
	let last: Guide | undefined
	for (const name of namesOf(use)) {
		last = await guide(name)
		if (last.found) return last
	}
	return last as Guide
}

/**
 * The files the reference at a position leads to, in the order `reference load --trace` gives them, each at the section
 * that is named. None at a place that names no reference. `read` answers the editor's text of a file it holds.
 */
export async function referenceTargets(
	text: string,
	path: string,
	at: Position,
	guide: (name: string) => Promise<Guide>,
	read: (path: string) => string | undefined,
): Promise<Location[]> {
	const offset = sourceText(text).offsetAt(at)
	const here = usesIn(text, path)
		.filter(({ start, end }) => start <= offset && offset <= end)
		.sort((a, b) => a.end - a.start - (b.end - b.start))
	// A range such as `#{R1..R3}` names several ids in one place.
	const uses = here.filter(({ start, end }) => start === here[0]?.start && end === here[0].end)
	const found: Location[] = []
	for (const use of uses) {
		const { files } = await guideOf(use, guide)
		const places = files.map((file) => ({ file, line: use.address && lineOf(file, use.address, read) }))
		// An override need not hold the section, and the files that do are the answer.
		const holding = places.filter(({ line }) => line !== undefined)
		for (const { file, line } of holding.length > 0 ? holding : places) {
			const start = { line: line || 0, character: 0 }
			const one = { uri: pathToFileURL(file).href, range: { start, end: start } }
			if (!found.some((other) => other.uri === one.uri && other.range.start.line === start.line)) found.push(one)
		}
	}
	return found
}

/** The line of a file that an address names. A guide that does not opt in is read as if it did, for its headings. */
function lineOf(file: string, address: string, read: (path: string) => string | undefined): number | undefined {
	if (!file.endsWith('.md')) return undefined
	try {
		const text = read(file) ?? readFileSync(file, 'utf8')
		let section = findInstructionSection(text, file, address)
		if (section.status === 'not-opted-in')
			section = findInstructionSection(text, file, address, { metadata: { ail: '0.1' } })
		return section.status === 'found' ? section.range.startLine - 1 : undefined
	} catch {
		return undefined
	}
}

/** A hint on each name that stands for nothing here. A name not looked up yet gets none. */
export function referenceHints(text: string, path: string, known: (name: string) => Guide | undefined): Diagnostic[] {
	const { source, positionAt } = sourceText(text)
	const hints = new Map<number, Diagnostic>()
	for (const use of usesIn(text, path)) {
		if (use.elsewhere) continue
		const guides = namesOf(use).map(known)
		if (guides.some((guide) => !guide || guide.found)) continue
		const written = source.slice(use.start, use.end)
		const start = use.start + Math.max(0, written.search(/ref:/))
		const name = /^(?:ref:)?[^#\s"',;\]]*/.exec(source.slice(start, use.end))?.[0] ?? ''
		const message = guides.at(-1)?.message
		hints.set(start, {
			range: { start: positionAt(start), end: positionAt(start + name.length) },
			severity: DiagnosticSeverity.Hint,
			code: 'unresolved-reference',
			source: 'ail',
			message: `\`${name}\` stands for no guide here${message === undefined ? '' : `: ${message}`}`,
		})
	}
	return [...hints.values()]
}

const probe = 'zz-probe'
const typedName = /(?:^|[\s,:[{"'])ref:([A-Za-z0-9./-]*)$/
const restOfName = /^(?:[A-Za-z0-9./]|-(?!-?>))*/

/**
 * The names of the guides where one goes, after `ref:`; `undefined` at any other place. Whether the place takes one is
 * asked of the reader, with a stand-in for the name.
 */
export async function referenceNameItems(
	text: string,
	path: string,
	at: Position,
	guides: () => Promise<readonly Guide[]>,
): Promise<CompletionItem[] | undefined> {
	const { source, offsetAt, positionAt } = sourceText(text)
	const offset = offsetAt(at)
	const typed = typedName.exec(source.slice(source.lastIndexOf('\n', offset - 1) + 1, offset))
	if (!typed) return undefined
	const start = offset - (typed[1] as string).length
	const end = offset + (restOfName.exec(source.slice(offset))?.[0].length ?? 0)
	const reads = (after: string) => {
		const model = parseInstructionFile(
			`${source.slice(0, start)}${probe}${after}${source.slice(closedEnd(source, end, after))}`,
			path,
		)
		const named = [...(model?.edges ?? []), ...(model?.mentions ?? []), ...(model?.declarations ?? [])]
		return named.some(({ reference }) => reference === probe)
	}
	// A mention needs an address too, which is for the writer to add.
	const close = closings(source, offset).find(reads) ?? ([`#${probe}`, `#${probe}]`].some(reads) ? '' : undefined)
	if (close === undefined) return undefined
	const range = { start: positionAt(start), end: positionAt(closedEnd(source, end, close)) }
	return (await guides()).map(({ name, description }, index) => ({
		label: name,
		kind: CompletionItemKind.Module,
		...(description ? { detail: description } : {}),
		filterText: name,
		sortText: String(index).padStart(5, '0'),
		textEdit: { range, newText: `${name}${close}` },
		insertTextFormat: InsertTextFormat.PlainText,
		insertTextMode: InsertTextMode.asIs,
	}))
}
