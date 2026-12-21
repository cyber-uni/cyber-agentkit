import { parseAnnotation } from './annotations.js'
import { type InstructionTree, type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'
import {
	type InstructionTraceDependent,
	type InstructionTraceFile,
	traceInstructionId,
	traceInstructionIdAcross,
} from './trace-instruction-id.js'

/** What deleting an address in one opted-in file answers (instruction-delete R1 to R5). */
export type InstructionDelete =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'has-dependents'; dependents: { target: string; line: number }[] }

/** What deleting an address after checking named files answers (instruction-delete-across-files R1 to R11). */
export type InstructionDeleteAcross =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'has-dependents'; dependents: InstructionTraceDependent[] }

type Span = { start: number; end: number; text: string }

/**
 * Deletes a declared id in an opted-in file so that address no longer names a section or an entry
 * (instruction-delete R1 to R6). Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function deleteInstructionId(text: string, path: string, address: string): InstructionDelete | undefined {
	const tree = parseInstructionTree(text, path)
	if (tree === undefined) return undefined
	const traced = traceInstructionId(text, path, address)
	if (traced === undefined) return undefined
	if (traced.status === 'not-found') return { status: 'not-found' }
	if (traced.status === 'ambiguous') return { status: 'ambiguous', paths: traced.paths }
	if (traced.dependents.length > 0)
		return {
			status: 'has-dependents',
			dependents: traced.dependents.map((one) => ({ target: one.target, line: one.line })),
		}
	const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
	const declared = declarationNode(tree, traced.kind, traced.id)
	if (declared === undefined) return { status: 'not-found' }
	const span = declarationSpan(source, tree, declared, traced.id)
	if (span === undefined) return { status: 'not-found' }
	return { status: 'rewritten', text: `${source.slice(0, span.start)}${span.text}${source.slice(span.end)}` }
}

/**
 * Deletes a declared id in an opted-in file after checking every `depends` edge of that file and of each named other
 * file (instruction-delete-across-files R1 to R11). Answers `undefined` when the deleted file does not opt in. A named
 * other file that does not opt in adds no dependent. When a dependent remains, no named file is rewritten. The given
 * texts are not changed.
 */
export function deleteInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionDeleteAcross | undefined {
	const traced = traceInstructionIdAcross(text, path, address, others)
	if (traced === undefined) return undefined
	if (traced.status === 'not-found') return { status: 'not-found' }
	if (traced.status === 'ambiguous') return { status: 'ambiguous', paths: traced.paths }
	if (traced.dependents.length > 0)
		return {
			status: 'has-dependents',
			dependents: traced.dependents.map((one) => ({
				target: one.target,
				line: one.line,
				...(one.file === undefined ? {} : { file: one.file }),
			})),
		}
	const deleted = deleteInstructionId(text, path, address)
	if (deleted === undefined || deleted.status !== 'rewritten') return deleted
	return deleted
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
): Span | undefined {
	if (node.ail?.identifier === oldId) return identifierSpan(source, node, oldId, '')
	const annotation = collect(tree.root).find(
		(one) =>
			one.ail?.annotation?.keys.some((key) => key.key === 'id' && key.items.includes(oldId)) &&
			one.range.start >= node.range.start,
	)
	if (annotation === undefined) return undefined
	const slice = source.slice(annotation.range.start, annotation.range.end)
	const next = dropIdKey(slice, oldId)
	if (next === undefined) return undefined
	return { start: annotation.range.start, end: annotation.range.end, text: next }
}

function dropIdKey(comment: string, oldId: string): string | undefined {
	const parsed = parseAnnotation(comment)
	if (parsed === undefined) return undefined
	if (!parsed.keys.some((key) => key.key === 'id' && key.items.includes(oldId))) return undefined
	const onlyId =
		parsed.keys.length === 1 &&
		parsed.keys[0]?.key === 'id' &&
		parsed.version === undefined &&
		(parsed.malformed === undefined || parsed.malformed.length === 0)
	if (onlyId) return ''
	const escaped = escapeRegExp(oldId)
	const withLead = comment.replace(new RegExp(`;\\s*id\\s*:\\s*${escaped}`), '')
	if (withLead !== comment) return withLead
	const withTrail = comment.replace(new RegExp(`id\\s*:\\s*${escaped}\\s*;\\s*`), '')
	if (withTrail !== comment) return withTrail
	const bare = comment.replace(new RegExp(`id\\s*:\\s*${escaped}`), '')
	return bare === comment ? undefined : bare
}

function collect(node: InstructionTreeNode): InstructionTreeNode[] {
	return [node, ...node.children.flatMap(collect)]
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
