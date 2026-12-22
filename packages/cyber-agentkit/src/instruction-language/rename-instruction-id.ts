import { isIdentifier } from './identifier.js'
import type { InstructionModel } from './instruction-model.js'
import {
	annotationItemRange,
	type InstructionTree,
	type InstructionTreeNode,
	type InstructionUnlocatedEdge,
	parseInstructionTree,
} from './parse-instruction-tree.js'
import { normalizePath } from './resolve-edges.js'
import { entryIdGrammar, idGrammar, matchAddress } from './section-address.js'
import { type InstructionTraceFile, traceInstructionId, traceInstructionIdAcross } from './trace-instruction-id.js'

const sectionIdPattern = new RegExp(`^${idGrammar}$`)
const entryIdPattern = new RegExp(`^${entryIdGrammar}$`)

/** What renaming an address in one opted-in file answers (instruction-rename R1 to R6). */
export type InstructionRename =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-id' }
	| { status: 'duplicate-id' }

/** One named other file whose text an across-files rename rewrote. */
export type InstructionRenameFile = {
	path: string
	text: string
}

/** What renaming an address across named files answers (instruction-rename-across-files R1 to R12). */
export type InstructionRenameAcross =
	| { status: 'rewritten'; text: string; others: InstructionRenameFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-id' }
	| { status: 'duplicate-id' }

type Span = { start: number; end: number; text: string }

/**
 * Renames a declared id in an opted-in file and rewrites every same-file `depends` edge that names it
 * (instruction-rename R1 to R7). Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function renameInstructionId(
	text: string,
	path: string,
	address: string,
	nextId: string,
): InstructionRename | undefined {
	const tree = parseInstructionTree(text, path)
	if (tree === undefined) return undefined
	const traced = traceInstructionId(text, path, address)
	if (traced === undefined) return undefined
	if (traced.status === 'not-found') return { status: 'not-found' }
	if (traced.status === 'ambiguous') return { status: 'ambiguous', paths: traced.paths }
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const declared = declarationNode(tree, traced.kind, traced.id)
	if (declared === undefined) return { status: 'not-found' }
	if (!validNext(traced.kind, declared.ail?.identifier !== undefined, nextId)) return { status: 'invalid-id' }
	if (duplicates(tree.model, traced.idPath, nextId)) return { status: 'duplicate-id' }
	const declaration = declarationSpan(source, tree, declared, traced.id, nextId)
	if (declaration === undefined) return { status: 'not-found' }
	const edges = edgeSpans(source, path, tree, traced.dependents, traced.id, nextId)
	if (!Array.isArray(edges)) return edges
	return { status: 'rewritten', text: apply(source, [declaration, ...edges]) }
}

/**
 * Renames a declared id in an opted-in file and rewrites every `depends` edge that names it, in that file and in each
 * named other file (instruction-rename-across-files R1 to R12). Answers `undefined` when the renamed file does not opt
 * in. A named other file that does not opt in is left as written. When the rename is refused, no named file is rewritten.
 * The given texts are not changed.
 */
export function renameInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	nextId: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionRenameAcross | undefined {
	const renamed = renameInstructionId(text, path, address, nextId)
	if (renamed === undefined || renamed.status !== 'rewritten') return renamed
	const traced = traceInstructionIdAcross(text, path, address, others)
	if (traced === undefined || traced.status !== 'found') return { status: 'not-found' }
	const rewritten: InstructionRenameFile[] = []
	const seen = new Set<string>()
	const home = normalizePath(path)
	for (const other of others) {
		const otherPath = normalizePath(other.path)
		if (otherPath === home || seen.has(otherPath)) continue
		seen.add(otherPath)
		const dependents = traced.dependents.filter(
			(dependent) => dependent.file !== undefined && normalizePath(dependent.file) === otherPath,
		)
		if (dependents.length === 0) continue
		const next = rewriteOtherEdges(other.text, other.path, dependents, traced.id, nextId)
		if (next === undefined) return { status: 'not-found' }
		if (typeof next !== 'string') return next
		rewritten.push({ path: other.path, text: next })
	}
	return { status: 'rewritten', text: renamed.text, others: rewritten }
}

function rewriteOtherEdges(
	text: string,
	path: string,
	dependents: { target: string; line: number }[],
	oldId: string,
	nextId: string,
): string | InstructionUnlocatedEdge | undefined {
	const tree = parseInstructionTree(text, path)
	if (tree === undefined) return undefined
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const spans = edgeSpans(source, path, tree, dependents, oldId, nextId)
	return Array.isArray(spans) ? apply(source, spans) : spans
}

function validNext(kind: 'section' | 'entry', identifier: boolean, nextId: string): boolean {
	if (identifier) return isIdentifier(nextId)
	return kind === 'section' ? sectionIdPattern.test(nextId) : entryIdPattern.test(nextId)
}

function duplicates(model: InstructionModel, idPath: string, nextId: string): boolean {
	const nextPath = idPath.includes('/') ? `${idPath.slice(0, idPath.lastIndexOf('/'))}/${nextId}` : nextId
	const match = matchAddress(model, nextPath)
	if (match.status === 'found') return true
	if (match.status === 'ambiguous') return true
	const bare = matchAddress(model, nextId)
	return bare.status === 'found' || bare.status === 'ambiguous'
}

function declarationNode(
	tree: InstructionTree,
	kind: 'section' | 'entry',
	id: string,
): InstructionTreeNode | undefined {
	return collect(tree.root).find((node) => {
		if (kind === 'section') {
			const section = node.ail?.section
			return section !== undefined && tree.model.sections[section]?.id === id
		}
		const entry = node.ail?.entry
		return entry !== undefined && tree.model.entries?.[entry]?.id === id
	})
}

function identifierSpan(source: string, node: InstructionTreeNode, oldId: string, text: string): Span | undefined {
	const range = node.ail?.identifierRange
	if (range === undefined) return undefined
	if (source.slice(range.start, range.end) !== `**${oldId}**`) return undefined
	return { start: range.start, end: range.end, text }
}

function declarationSpan(
	source: string,
	tree: InstructionTree,
	node: InstructionTreeNode,
	oldId: string,
	nextId: string,
): Span | undefined {
	if (node.ail?.identifier === oldId) return identifierSpan(source, node, oldId, `**${nextId}**`)
	const annotation = collect(tree.root).find(
		(one) =>
			one.ail?.annotation?.keys.some((key) => key.key === 'id' && key.items.includes(oldId)) &&
			one.range.start >= node.range.start,
	)
	if (annotation === undefined) return undefined
	const idRange = annotationItemRange(tree, annotation.range.startLine, 'id', oldId, new Set())
	if (idRange !== undefined && source.slice(idRange.start, idRange.end) === oldId)
		return { start: idRange.start, end: idRange.end, text: nextId }
	return replaceIn(source, annotation.range.start, annotation.range.end, oldId, nextId)
}

function edgeSpans(
	source: string,
	path: string,
	tree: InstructionTree,
	dependents: { target: string; line: number }[],
	oldId: string,
	nextId: string,
): Span[] | InstructionUnlocatedEdge {
	const used = new Set<number>()
	const spans: Span[] = []
	for (const { target, line } of dependents) {
		const range = annotationItemRange(tree, line, 'depends', target, used)
		if (range === undefined || source.slice(range.start, range.end) !== target)
			return { status: 'unlocated-edge', path, target }
		spans.push({ start: range.start, end: range.end, text: rewriteTarget(target, oldId, nextId) })
	}
	return spans
}

function rewriteTarget(target: string, oldId: string, nextId: string): string {
	const hash = target.lastIndexOf('#')
	if (hash < 0) return target
	const address = target.slice(hash + 1)
	const rewritten =
		address === oldId
			? nextId
			: address.endsWith(`/${oldId}`)
				? `${address.slice(0, -oldId.length)}${nextId}`
				: address.replace(new RegExp(`(^|/)${escapeRegExp(oldId)}(?=/|$)`), `$1${nextId}`)
	return `${target.slice(0, hash + 1)}${rewritten}`
}

function replaceIn(source: string, start: number, end: number, oldId: string, nextId: string): Span | undefined {
	const slice = source.slice(start, end)
	const at = slice.search(new RegExp(`(^|[^A-Za-z0-9_./-])${escapeRegExp(oldId)}(?![A-Za-z0-9_./-])`))
	if (at < 0) return undefined
	const lead = slice[at] === oldId[0] ? 0 : 1
	const idStart = start + at + lead
	return { start: idStart, end: idStart + oldId.length, text: nextId }
}

function apply(source: string, spans: Span[]): string {
	const ordered = [...spans].sort((a, b) => b.start - a.start)
	let next = source
	for (const span of ordered) next = `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`
	return next
}

function collect(node: InstructionTreeNode): InstructionTreeNode[] {
	return [node, ...node.children.flatMap(collect)]
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
