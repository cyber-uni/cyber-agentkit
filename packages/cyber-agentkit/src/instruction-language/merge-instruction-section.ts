import { deleteInstructionId } from './delete-instruction-id.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { moveInstructionSection } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { annotationItemRange, type InstructionUnlocatedEdge, parseInstructionTree } from './parse-instruction-tree.js'
import { normalizePath } from './resolve-edges.js'
import { matchAddress, matchSection } from './section-address.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

/** What merging two sections in one opted-in file answers (instruction-merge R1 to R7). */
export type InstructionMerge =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-merge' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/** One named other file whose text an across-files merge rewrote. */
export type InstructionMergeFile = {
	path: string
	text: string
}

/** What merging two sections across named files answers (instruction-merge-across-files R1 to R14). */
export type InstructionMergeAcross =
	| { status: 'rewritten'; text: string; others: InstructionMergeFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-merge' }
	| { status: 'duplicate-id' }
	| { status: 'invalid-level' }

/**
 * Merges two declared sections of the same parent: keeps the first id, places the second section
 * under the first, drops the second id, and rewrites every same-file `depends` edge that named
 * either section or a declaration under the second (instruction-merge R1 to R8).
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function mergeInstructionSection(
	text: string,
	path: string,
	keep: string,
	from: string,
): InstructionMerge | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const kept = matchSection(model.sections, keep)
	if (kept.status === 'none') return { status: 'not-found' }
	if (kept.status === 'ambiguous') return { status: 'ambiguous', paths: kept.paths }
	const source = matchSection(model.sections, from)
	if (source.status === 'none') return { status: 'not-found' }
	if (source.status === 'ambiguous') return { status: 'ambiguous', paths: source.paths }
	if (kept.index === source.index) return { status: 'invalid-merge' }
	const keptSection = model.sections[kept.index]
	const fromSection = model.sections[source.index]
	if (keptSection?.idPath === undefined || fromSection?.idPath === undefined) return { status: 'not-found' }
	if (parentPath(keptSection) !== parentPath(fromSection)) return { status: 'invalid-merge' }
	const moved = moveInstructionSection(text, path, from, keep)
	if (moved === undefined) return undefined
	if (moved.status === 'invalid-destination') return { status: 'invalid-merge' }
	if (moved.status !== 'rewritten') return moved
	const movedPath = `${keptSection.idPath}/${fromSection.id}`
	const pointed = rewriteEdges(moved.text, path, keptSection.idPath, fromSection.idPath, movedPath, 'section')
	if (pointed === undefined) return { status: 'not-found' }
	if (typeof pointed !== 'string') return pointed
	const dropped = dropId(pointed, path, movedPath)
	if (dropped === undefined) return { status: 'not-found' }
	const rewritten = rewriteEdges(dropped, path, keptSection.idPath, fromSection.idPath, movedPath, 'nested')
	if (rewritten === undefined) return { status: 'not-found' }
	if (typeof rewritten !== 'string') return rewritten
	const checked = parseInstructionFile(rewritten, path)
	if (checked?.problems.some((problem) => problem.code === 'duplicate-id')) return { status: 'duplicate-id' }
	return { status: 'rewritten', text: rewritten }
}

/**
 * Merges two declared sections of the same parent and rewrites every `depends` edge that named the dropped section,
 * or a declaration under it, in that file and in each named other file (instruction-merge-across-files R1 to R14).
 * Answers `undefined` when the merged file does not opt in. A named other file that does not opt in is left as written.
 * When the merge is refused, no named file is rewritten. The given texts are not changed.
 */
export function mergeInstructionSectionAcross(
	text: string,
	path: string,
	keep: string,
	from: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionMergeAcross | undefined {
	const before = parseInstructionFile(text, path)
	if (before === undefined) return undefined
	const kept = matchSection(before.sections, keep)
	if (kept.status === 'none') return { status: 'not-found' }
	if (kept.status === 'ambiguous') return { status: 'ambiguous', paths: kept.paths }
	const source = matchSection(before.sections, from)
	if (source.status === 'none') return { status: 'not-found' }
	if (source.status === 'ambiguous') return { status: 'ambiguous', paths: source.paths }
	const keptSection = before.sections[kept.index]
	const fromSection = before.sections[source.index]
	if (keptSection?.idPath === undefined || fromSection?.idPath === undefined) return { status: 'not-found' }
	const same = mergeInstructionSection(text, path, keep, from)
	if (same === undefined || same.status !== 'rewritten') return same
	const rewritten: InstructionMergeFile[] = []
	const seen = new Set<string>()
	const home = normalizePath(path)
	for (const other of others) {
		const otherPath = normalizePath(other.path)
		if (otherPath === home || seen.has(otherPath)) continue
		seen.add(otherPath)
		if (parseInstructionFile(other.text, other.path) === undefined) continue
		const next = rewriteOtherMerge(other.text, other.path, before, home, keptSection.idPath, fromSection.idPath)
		if (next === undefined) return { status: 'not-found' }
		if (typeof next !== 'string') return next
		if (next !== other.text) rewritten.push({ path: other.path, text: next })
	}
	return { status: 'rewritten', text: same.text, others: rewritten }
}

function parentPath(section: InstructionSection): string | undefined {
	if (section.idPath === undefined) return undefined
	return section.idPath.includes('/') ? section.idPath.slice(0, section.idPath.lastIndexOf('/')) : undefined
}

function dropId(text: string, path: string, address: string): string | undefined {
	const deleted = deleteInstructionId(text, path, address)
	if (deleted === undefined || deleted.status !== 'rewritten') return undefined
	return deleted.text
}

function rewriteEdges(
	source: string,
	path: string,
	keptPath: string,
	fromPath: string,
	movedPath: string,
	scope: 'section' | 'nested',
): string | InstructionUnlocatedEdge | undefined {
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.path !== model.path || edge.id === undefined) continue
		const match = matchAddress(model, edge.id)
		const declared =
			match.status === 'found'
				? match.kind === 'section'
					? model.sections[match.index]?.idPath
					: model.entries?.[match.index]?.idPath
				: undefined
		const nextPath =
			scope === 'section'
				? sectionTarget(edge.id, declared, keptPath, fromPath, movedPath)
				: nestedTarget(declared, keptPath, movedPath)
		if (nextPath === undefined) continue
		const nextTarget = rewriteTarget(edge.target, nextPath)
		if (nextTarget === edge.target) continue
		const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
		if (range === undefined || source.slice(range.start, range.end) !== edge.target)
			return { status: 'unlocated-edge', path, target: edge.target }
		spans.push({ start: range.start, end: range.end, text: nextTarget })
	}
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function sectionTarget(
	address: string,
	declared: string | undefined,
	keptPath: string,
	fromPath: string,
	movedPath: string,
): string | undefined {
	if (declared === movedPath || declared === fromPath) return keptPath
	if (address === fromPath || address === movedPath || address.endsWith(`/${fromPath.split('/').at(-1)}`))
		return keptPath
	return undefined
}

function nestedTarget(declared: string | undefined, keptPath: string, movedPath: string): string | undefined {
	if (declared === undefined) return undefined
	if (declared.startsWith(`${movedPath}/`)) return `${keptPath}/${declared.slice(movedPath.length + 1)}`
	if (declared.startsWith(`${keptPath}/`) && declared !== keptPath) return declared
	return undefined
}

function rewriteOtherMerge(
	text: string,
	path: string,
	home: InstructionModel,
	homePath: string,
	keptPath: string,
	fromPath: string,
): string | InstructionUnlocatedEdge | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return text
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const used = new Set<number>()
	const spans: { start: number; end: number; text: string }[] = []
	for (const edge of model.edges) {
		if (edge.id === undefined || edge.reference !== undefined) continue
		if (normalizePath(edge.path) !== homePath) continue
		const named = matchAddress(home, edge.id)
		if (named.status !== 'found') continue
		const declared = named.kind === 'section' ? home.sections[named.index]?.idPath : home.entries?.[named.index]?.idPath
		const nextPath = mergedPath(declared, keptPath, fromPath)
		if (nextPath === undefined) continue
		const nextTarget = rewriteTarget(edge.target, nextPath)
		if (nextTarget === edge.target) continue
		const range = annotationItemRange(tree, edge.line, 'depends', edge.target, used)
		if (range === undefined || source.slice(range.start, range.end) !== edge.target)
			return { status: 'unlocated-edge', path, target: edge.target }
		spans.push({ start: range.start, end: range.end, text: nextTarget })
	}
	if (spans.length === 0) return text
	let next = source
	for (const span of spans.sort((a, b) => b.start - a.start))
		next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function mergedPath(declared: string | undefined, keptPath: string, fromPath: string): string | undefined {
	if (declared === undefined) return undefined
	if (declared === fromPath) return keptPath
	if (declared.startsWith(`${fromPath}/`)) return `${keptPath}${declared.slice(fromPath.length)}`
	return undefined
}

function rewriteTarget(target: string, nextPath: string): string {
	const hash = target.lastIndexOf('#')
	if (hash < 0) return target
	return `${target.slice(0, hash + 1)}${nextPath}`
}
