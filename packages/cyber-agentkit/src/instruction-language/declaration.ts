import { parseAnnotation } from './annotations.js'
import type { InstructionModel, InstructionRange } from './instruction-model.js'
import { readInstructionLayout } from './parse-instruction-file.js'
import { annotationItemRange, type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'
import type { Span } from './rewrite-uses.js'
import { matchAddress } from './section-address.js'

/** Which declaration of a file: a section or an entry, by its index in the model. */
export type DeclarationIndex = { kind: 'section' | 'entry'; index: number }

/** A declaration of a model with an id: where it is, the id, its full id path, and its text. */
export type Declaration = DeclarationIndex & {
	id: string
	idPath: string
	namespace?: string
	range: InstructionRange
}

/** Finds the declaration an address names. */
export function findDeclaration(
	model: InstructionModel,
	address: string,
): ({ status: 'found' } & Declaration) | { status: 'not-found' } | { status: 'ambiguous'; paths: string[] } {
	const match = matchAddress(model, address)
	if (match.status === 'none') return { status: 'not-found' }
	if (match.status === 'ambiguous') return match
	const section = match.kind === 'section' ? model.sections[match.index] : undefined
	const declared = section ?? model.entries?.[match.index]
	if (declared?.id === undefined || declared.idPath === undefined) return { status: 'not-found' }
	return {
		...match,
		id: declared.id,
		idPath: declared.idPath,
		range: declared.range,
		...(section?.namespace === undefined ? {} : { namespace: section.namespace }),
	}
}

/** Where a declaration writes its id: in its bold label, or as an item of an annotation of its own. */
type WrittenId =
	| { form: 'label'; start: number; end: number }
	| { form: 'annotation'; start: number; end: number; comment: { start: number; end: number }; item: string }

function writtenId(source: string, path: string, { kind, index, id, namespace }: Declaration): WrittenId | undefined {
	const tree = parseInstructionTree(source, path)
	const layout = readInstructionLayout(source, path)?.layout
	if (tree === undefined || layout === undefined) return undefined
	const nodes = collect(tree.root)
	const node = nodes.find((one) => one.ail?.[kind] === index)
	if (node?.ail?.identifier === id && node.ail.identifierRange !== undefined) {
		const { start, end } = node.ail.identifierRange
		return { form: 'label', start, end }
	}
	const item = namespace === undefined ? id : `${namespace}:${id}`
	for (const { start, target } of layout.comments) {
		if (target === undefined || target.kind !== kind) continue
		if ((target.kind === 'section' ? target.section : target.kind === 'entry' ? target.entry : -1) !== index) continue
		const range = annotationItemRange(tree, start + 1, 'id', item)
		const comment = nodes.find(
			(one) =>
				range !== undefined && one.kind === 'html' && one.range.start <= range.start && range.end <= one.range.end,
		)
		if (range === undefined || comment === undefined) continue
		return { form: 'annotation', start: range.start, end: range.end, comment: comment.range, item }
	}
	return undefined
}

/** Whether a declaration writes its id as a bold label, so only an Identifier can take its place. */
export function declaresByLabel(source: string, path: string, declaration: Declaration): boolean {
	return writtenId(source, path, declaration)?.form === 'label'
}

/** Where a declaration writes its id, with `nextId` in its place; a namespace stays. */
export function renamedDeclaration(
	source: string,
	path: string,
	declaration: Declaration,
	nextId: string,
): Span | undefined {
	const written = writtenId(source, path, declaration)
	if (written === undefined) return undefined
	const { start, end } = written
	if (written.form === 'label') return { start, end, text: `**${nextId}**` }
	return { start: end - declaration.id.length, end, text: nextId }
}

/** What takes a declaration's id out: its label or its `id` key, or the whole comment when that holds nothing else. */
export function droppedDeclaration(source: string, path: string, declaration: Declaration): Span | undefined {
	const written = writtenId(source, path, declaration)
	if (written === undefined) return undefined
	if (written.form === 'label') return { start: written.start, end: written.end, text: '' }
	const { start, end } = written.comment
	const text = withoutIdKey(source.slice(start, end), written.item)
	return text === undefined ? undefined : { start, end, text }
}

function withoutIdKey(comment: string, item: string): string | undefined {
	const parsed = parseAnnotation(comment)
	if (parsed === undefined) return undefined
	if (parsed.keys.length === 1 && parsed.version === undefined && !parsed.malformed?.length) return ''
	const key = `id\\s*:\\s*${item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w./:-])`
	for (const pattern of [`;\\s*${key}`, `\\b${key}\\s*;\\s*`, `\\b${key}`]) {
		const next = comment.replace(new RegExp(pattern), '')
		if (next !== comment) return next
	}
	return undefined
}

function collect(node: InstructionTreeNode): InstructionTreeNode[] {
	return [node, ...node.children.flatMap(collect)]
}
