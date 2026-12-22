import type { InstructionEdge, InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { dependsTargetRange, type InstructionUnlocatedEdge, parseInstructionTree } from './parse-instruction-tree.js'
import { normalizePath } from './resolve-edges.js'
import { matchAddress } from './section-address.js'

/** A use of a declaration of the home file, the file whose declarations change: a `depends` edge that names it. */
export type InstructionUse = {
	edge: InstructionEdge
	/** The address as the edge writes it. */
	address: string
	kind: 'section' | 'entry'
	/** The full id path of the declaration it names. */
	idPath: string
}

/** One file a rewrite reads or answers. */
export type InstructionFileText = { path: string; text: string }

/** A home file before its declarations change. Every use is matched against it, so none is matched halfway through. */
export type InstructionHome = { path: string; model: InstructionModel }

type Span = { start: number; end: number; text: string }

/** The text the parser reads: line breaks as `\n`, and no byte order mark. */
export function normalizedText(text: string): string {
	return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

/** `next`, a rewrite of `normalizedText(original)`, with the byte order mark and the line breaks `original` has. */
export function asWritten(original: string, next: string): string {
	const windows = /\r\n/.test(original) && !/(^|[^\r])\n/.test(original)
	return `${original.startsWith('\uFEFF') ? '\uFEFF' : ''}${windows ? next.replace(/\n/g, '\r\n') : next}`
}

/** `source` with each span replaced. The spans do not overlap. */
export function replaceSpans(source: string, spans: readonly Span[]): string {
	return [...spans]
		.sort((a, b) => b.start - a.start)
		.reduce((next, span) => `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`, source)
}

/** Every use, in the file `model` was read from, of a declaration of `home`. */
export function usesOf(model: InstructionModel, home: InstructionHome): InstructionUse[] {
	const homePath = normalizePath(home.path)
	return model.edges.flatMap((edge) => {
		if (edge.id === undefined || edge.reference !== undefined || normalizePath(edge.path) !== homePath) return []
		const match = matchAddress(home.model, edge.id)
		if (match.status !== 'found') return []
		const declared = match.kind === 'section' ? home.model.sections[match.index] : home.model.entries?.[match.index]
		if (declared?.idPath === undefined) return []
		return [{ edge, address: edge.id, kind: match.kind, idPath: declared.idPath }]
	})
}

/**
 * Rewrites the uses in one file of the declarations of `home`. `nextAddress` answers the address a use has afterwards,
 * or nothing to leave it as written. Takes and answers normalized text.
 */
export function rewriteUses(
	source: string,
	path: string,
	home: InstructionHome,
	nextAddress: (use: InstructionUse) => string | null | undefined,
): string | InstructionUnlocatedEdge {
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return source
	const used = new Set<string>()
	const spans: Span[] = []
	for (const use of usesOf(tree.model, home)) {
		const { target, line } = use.edge
		const range = dependsTargetRange(tree, line, target, used)
		const next = nextAddress(use)
		if (next === undefined || next === null || next === use.address) continue
		const file = target.slice(0, target.lastIndexOf('#') + 1)
		// A range names the ids between its ends, so no one of them can be written anew.
		if (range === undefined || range.written === 'range') return { status: 'unlocated-edge', path, target }
		const head = range.written === 'target' ? file : ''
		if (source.slice(range.start, range.end) !== `${head}${use.address}`)
			return { status: 'unlocated-edge', path, target }
		spans.push({ start: range.start, end: range.end, text: `${head}${next}` })
	}
	return replaceSpans(source, spans)
}

/** The named files other than `home` that opt in, each once. */
export function otherFiles<File extends InstructionFileText>(home: string, others: readonly File[]): File[] {
	const seen = new Set([normalizePath(home)])
	return others.filter((other) => {
		const path = normalizePath(other.path)
		if (seen.has(path) || parseInstructionFile(other.text, other.path) === undefined) return false
		seen.add(path)
		return true
	})
}

/**
 * Finishes a rewrite of `home` whose own text is already rewritten: rewrites the uses in each other file, then stops
 * when a use that named one declaration would now name more than one. Answers the files whose text changed.
 */
export function rewriteOthers<File extends InstructionFileText>(
	home: InstructionHome,
	nextText: string,
	others: readonly File[],
	nextAddress: (use: InstructionUse, file: File) => string | null | undefined,
): InstructionFileText[] | InstructionUnlocatedEdge | { status: 'ambiguous'; paths: string[] } {
	const after = parseInstructionFile(nextText, home.path)
	const changed: InstructionFileText[] = []
	for (const file of otherFiles(home.path, others)) {
		const source = normalizedText(file.text)
		const next = rewriteUses(source, file.path, home, (use) => nextAddress(use, file))
		if (typeof next !== 'string') return next
		const paths = after === undefined ? undefined : ambiguousUse(source, next, file.path, home, after)
		if (paths !== undefined) return { status: 'ambiguous', paths }
		if (next !== source) changed.push({ path: file.path, text: asWritten(file.text, next) })
	}
	return changed
}

/** The declarations a use names after a rewrite, when it named one before and names more than one now. */
export function ambiguousUse(
	source: string,
	next: string,
	path: string,
	home: InstructionHome,
	after: InstructionModel,
): string[] | undefined {
	const before = parseInstructionFile(source, path)
	const model = parseInstructionFile(next, path)
	if (before === undefined || model === undefined) return undefined
	const clear = usesOf(before, home).length
	const homePath = normalizePath(home.path)
	const clashes = model.edges.flatMap((edge) => {
		if (edge.id === undefined || edge.reference !== undefined || normalizePath(edge.path) !== homePath) return []
		const match = matchAddress(after, edge.id)
		return match.status === 'ambiguous' ? [match.paths] : []
	})
	const already = before.edges.filter(
		(edge) =>
			edge.id !== undefined &&
			edge.reference === undefined &&
			normalizePath(edge.path) === homePath &&
			matchAddress(home.model, edge.id).status === 'ambiguous',
	).length
	return clear > 0 && clashes.length > already ? clashes.at(-1) : undefined
}
