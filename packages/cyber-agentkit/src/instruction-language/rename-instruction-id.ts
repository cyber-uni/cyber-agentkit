import { isIdentifier } from './identifier.js'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import {
	annotationItemRange,
	type InstructionTree,
	type InstructionTreeNode,
	type InstructionUnlocatedEdge,
	parseInstructionTree,
} from './parse-instruction-tree.js'
import {
	ambiguousUse,
	asWritten,
	type InstructionUse,
	normalizedText,
	replaceSpans,
	rewriteOthers,
	rewriteUses,
} from './rewrite-uses.js'
import { entryIdGrammar, idGrammar, matchAddress, splitNamespace } from './section-address.js'
import type { InstructionTraceFile } from './trace-instruction-id.js'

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
 * Renames a declared id in an opted-in file and rewrites every same-file `depends` edge whose address goes through it
 * (instruction-rename R1 to R7). Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function renameInstructionId(
	text: string,
	path: string,
	address: string,
	nextId: string,
): InstructionRename | undefined {
	const source = normalizedText(text)
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return undefined
	const { model } = tree
	const match = matchAddress(model, address)
	if (match.status === 'none') return { status: 'not-found' }
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	const declared = match.kind === 'section' ? model.sections[match.index] : model.entries?.[match.index]
	const node = declarationNode(tree, match)
	if (declared?.id === undefined || declared.idPath === undefined || node === undefined) return { status: 'not-found' }
	const { id, idPath } = declared
	if (!validNext(match.kind, node.ail?.identifier !== undefined, nextId)) return { status: 'invalid-id' }
	if (duplicates(model, idPath, nextId)) return { status: 'duplicate-id' }
	const declaration = declarationSpan(source, tree, node, id, nextId)
	if (declaration === undefined) return { status: 'not-found' }
	// The uses come first: a rewritten target moves the declaration, and the declaration is found again by its place.
	const home = { path, model }
	const rewritten = rewriteUses(source, path, home, (use) => renamedAddress(use, idPath, nextId))
	if (typeof rewritten !== 'string') return rewritten
	const nextTree = parseInstructionTree(rewritten, path)
	const nextNode = nextTree === undefined ? undefined : declarationNode(nextTree, match)
	const span =
		nextTree === undefined || nextNode === undefined
			? undefined
			: declarationSpan(rewritten, nextTree, nextNode, id, nextId)
	if (span === undefined) return { status: 'not-found' }
	const next = replaceSpans(rewritten, [span])
	const after = parseInstructionFile(next, path)
	const paths = after === undefined ? undefined : ambiguousUse(source, next, path, home, after)
	if (paths !== undefined) return { status: 'ambiguous', paths }
	return { status: 'rewritten', text: asWritten(text, next) }
}

/**
 * Renames a declared id in an opted-in file and rewrites every `depends` edge whose address goes through it, in that
 * file and in each named other file (instruction-rename-across-files R1 to R12). Answers `undefined` when the renamed
 * file does not opt in. A named other file that does not opt in is left as written. When the rename is refused, no named
 * file is rewritten. The given texts are not changed.
 */
export function renameInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	nextId: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionRenameAcross | undefined {
	const renamed = renameInstructionId(text, path, address, nextId)
	if (renamed?.status !== 'rewritten') return renamed
	const model = parseInstructionFile(text, path) as InstructionModel
	const match = matchAddress(model, address)
	const idPath =
		match.status !== 'found'
			? undefined
			: (match.kind === 'section' ? model.sections[match.index] : model.entries?.[match.index])?.idPath
	if (idPath === undefined) return { status: 'not-found' }
	const rewritten = rewriteOthers({ path, model }, renamed.text, others, (use) => renamedAddress(use, idPath, nextId))
	return Array.isArray(rewritten) ? { ...renamed, others: rewritten } : rewritten
}

/** The address of a use once the declaration at `idPath` is `nextId`, when the address writes the renamed id. */
function renamedAddress(use: InstructionUse, idPath: string, nextId: string): string | undefined {
	if (use.idPath !== idPath && !use.idPath.startsWith(`${idPath}/`)) return undefined
	const { namespace, rest } = splitNamespace(use.address)
	const written = rest.split('/')
	const omitted = splitNamespace(use.idPath).rest.split('/').length - written.length
	const at = splitNamespace(idPath).rest.split('/').length - 1 - omitted
	if (at < 0) return undefined
	written[at] = nextId
	return `${namespace === undefined ? '' : `${namespace}:`}${written.join('/')}`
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
	{ kind, index }: { kind: 'section' | 'entry'; index: number },
): InstructionTreeNode | undefined {
	return collect(tree.root).find((node) => node.ail?.[kind] === index)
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

function replaceIn(source: string, start: number, end: number, oldId: string, nextId: string): Span | undefined {
	const slice = source.slice(start, end)
	const at = slice.search(new RegExp(`(^|[^A-Za-z0-9_./-])${escapeRegExp(oldId)}(?![A-Za-z0-9_./-])`))
	if (at < 0) return undefined
	const lead = slice[at] === oldId[0] ? 0 : 1
	const idStart = start + at + lead
	return { start: idStart, end: idStart + oldId.length, text: nextId }
}

function collect(node: InstructionTreeNode): InstructionTreeNode[] {
	return [node, ...node.children.flatMap(collect)]
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
