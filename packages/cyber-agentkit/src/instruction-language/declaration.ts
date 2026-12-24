import { withoutKey } from './annotations.js'
import { isIdentifier } from './identifier.js'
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

/** Where a declaration writes its id: in its bold label, in the claim a plugin makes, or as its heading's text. */
type WrittenId =
	| { form: 'label'; start: number; end: number }
	| { form: 'claim'; start: number; end: number; comment: { start: number; end: number }; item: string }
	| { form: 'heading'; start: number; end: number }

/** A heading line, cut into its marks, its text, and a closing run of `#`. */
const headingLine = /^( {0,3}#{1,6}[ \t]+)(.*?)(?:[ \t]+#+)?[ \t]*$/

function writtenId(
	source: string,
	path: string,
	{ kind, index, id, idPath, namespace }: Declaration,
): WrittenId | undefined {
	const tree = parseInstructionTree(source, path)
	const layout = readInstructionLayout(source, path)?.layout
	if (tree === undefined || layout === undefined) return undefined
	const nodes = collect(tree.root)
	if (namespace !== undefined && kind === 'section') {
		for (const { start, target } of layout.comments) {
			if (target?.kind !== 'section' || target.section !== index) continue
			const range = annotationItemRange(tree, start + 1, 'plugin', idPath)
			const comment = nodes.find(
				(one) =>
					range !== undefined && one.kind === 'html' && one.range.start <= range.start && range.end <= one.range.end,
			)
			if (range === undefined || comment === undefined) continue
			return { form: 'claim', start: range.start, end: range.end, comment: comment.range, item: idPath }
		}
		return undefined
	}
	const node = nodes.find((one) => one.ail?.[kind] === index)
	if (node?.ail?.identifier === id && node.ail.identifierRange !== undefined) {
		const { start, end } = node.ail.identifierRange
		return { form: 'label', start, end }
	}
	const heading = kind === 'section' ? layout.headings[index] : undefined
	if (heading === undefined) return undefined
	const before = layout.lines.slice(0, heading.line).reduce((at, line) => at + line.length + 1, 0)
	// A setext heading is its text lines, above the line that underlines them.
	if (heading.last > heading.line) {
		const text = layout.lines.slice(heading.line, heading.last).join('\n')
		return { form: 'heading', start: before, end: before + text.length }
	}
	const written = headingLine.exec(layout.lines[heading.line] as string)
	if (!written) return undefined
	const start = before + (written[1] as string).length
	return { form: 'heading', start, end: start + (written[2] as string).length }
}

/** Whether a declaration writes its id as a bold label, so only an Identifier can take its place. */
export function declaresByLabel(source: string, path: string, declaration: Declaration): boolean {
	return writtenId(source, path, declaration)?.form === 'label'
}

/**
 * Where a declaration writes its id, with `nextId` in its place. A plugin's claim keeps its plugin. A section named by
 * its heading takes `nextId` as its new heading text, or, when it is an Identifier, as a bold ID in front of the text.
 */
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
	if (written.form === 'claim') return { start: end - declaration.id.length, end, text: nextId }
	if (isIdentifier(nextId)) return { start, end: start, text: `**${nextId}** ` }
	return { start, end, text: nextId }
}

/**
 * What takes a declaration's id out: its bold label, or its claim, or the whole comment when that holds nothing else. A
 * heading's anchor cannot be taken out, so it answers `undefined`.
 */
export function droppedDeclaration(source: string, path: string, declaration: Declaration): Span | undefined {
	const written = writtenId(source, path, declaration)
	if (written === undefined || written.form === 'heading') return undefined
	if (written.form === 'label') {
		// In a heading or at the start of a paragraph, the space that parted the label from its text goes with it.
		const leads = /(?:^|\n)(?: {0,3}#{1,6}[ \t]+)?$/.test(source.slice(0, written.start))
		const space = leads ? (/^[ \t]*/.exec(source.slice(written.end))?.[0] ?? '') : ''
		return { start: written.start, end: written.end + space.length, text: '' }
	}
	const { start, end } = written.comment
	return { start, end, text: withoutKey(source.slice(start, end), 'plugin', written.item) }
}

function collect(node: InstructionTreeNode): InstructionTreeNode[] {
	return [node, ...node.children.flatMap(collect)]
}
