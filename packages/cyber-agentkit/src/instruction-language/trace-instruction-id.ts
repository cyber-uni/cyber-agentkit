import type { InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { parseInstructionTree } from './parse-instruction-tree.js'
import { normalizePath } from './resolve-edges.js'
import { matchAddress } from './section-address.js'

/** One file the caller names for an across-files trace (instruction-trace-across-files K1). */
export type InstructionTraceFile = {
	text: string
	path: string
}

/** One `depends` edge that names the traced declaration (instruction-trace R2, instruction-trace-across-files R6). */
export type InstructionTraceDependent = {
	target: string
	line: number
	/** The other file that holds the edge, when it is not the traced file. */
	file?: string
	section?: number
	entry?: number
}

/** What tracing an address in one opted-in file answers (instruction-trace R1 to R5). */
export type InstructionTrace =
	| {
			status: 'found'
			kind: 'section' | 'entry'
			id: string
			idPath: string
			range: InstructionRange
			dependents: InstructionTraceDependent[]
	  }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }

function dependentOf(edge: {
	target: string
	line: number
	section?: number
	entry?: number
	file?: string
}): InstructionTraceDependent {
	return {
		target: edge.target,
		line: edge.line,
		...(edge.file === undefined ? {} : { file: edge.file }),
		...(edge.section === undefined ? {} : { section: edge.section }),
		...(edge.entry === undefined ? {} : { entry: edge.entry }),
	}
}

/**
 * Lists where an address is declared in an opted-in file and which same-file `depends` edges name that declaration
 * (instruction-trace R1 to R6). Answers `undefined` when the file does not opt in.
 */
export function traceInstructionId(text: string, path: string, address: string): InstructionTrace | undefined {
	const tree = parseInstructionTree(text, path)
	if (tree === undefined) return undefined
	const match = matchAddress(tree.model, address)
	if (match.status === 'none') return { status: 'not-found' }
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	const declared = match.kind === 'section' ? tree.model.sections[match.index] : tree.model.entries?.[match.index]
	if (declared === undefined || declared.id === undefined || declared.idPath === undefined)
		return { status: 'not-found' }
	const dependents = tree.model.edges.flatMap((edge) => {
		if (edge.path !== tree.model.path || edge.id === undefined) return []
		const named = matchAddress(tree.model, edge.id)
		if (named.status !== 'found' || named.kind !== match.kind || named.index !== match.index) return []
		return [dependentOf(edge)]
	})
	return {
		status: 'found',
		kind: match.kind,
		id: declared.id,
		idPath: declared.idPath,
		range: declared.range,
		dependents,
	}
}

/**
 * Lists the same-file trace of an address, then every `depends` edge of each named other file whose path and address
 * name that declaration (instruction-trace-across-files R1 to R10). Answers `undefined` when the traced file does not
 * opt in. A named other file that does not opt in adds no dependent. A whole-file edge, a `ref:` edge, and a URL add
 * none.
 */
export function traceInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	others: readonly InstructionTraceFile[] = [],
): InstructionTrace | undefined {
	const home = traceInstructionId(text, path, address)
	if (home === undefined || home.status !== 'found') return home
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const match = matchAddress(model, address)
	if (match.status !== 'found') return home
	const tracedPath = normalizePath(path)
	const dependents = [...home.dependents]
	for (const other of others) {
		if (normalizePath(other.path) === tracedPath) continue
		const otherModel = parseInstructionFile(other.text, other.path)
		if (otherModel === undefined) continue
		for (const edge of otherModel.edges) {
			if (edge.id === undefined || edge.reference !== undefined) continue
			if (normalizePath(edge.path) !== tracedPath) continue
			const named = matchAddress(model, edge.id)
			if (named.status !== 'found' || named.kind !== match.kind || named.index !== match.index) continue
			dependents.push(dependentOf({ ...edge, file: other.path }))
		}
	}
	return { ...home, dependents }
}
