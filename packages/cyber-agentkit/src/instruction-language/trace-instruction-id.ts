import type { InstructionRange } from './instruction-model.js'
import { parseInstructionTree } from './parse-instruction-tree.js'
import { matchAddress } from './section-address.js'

/** One `depends` edge that names the traced declaration (instruction-trace R2). */
export type InstructionTraceDependent = {
	target: string
	line: number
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
		return [
			{
				target: edge.target,
				line: edge.line,
				...(edge.section === undefined ? {} : { section: edge.section }),
				...(edge.entry === undefined ? {} : { entry: edge.entry }),
			},
		]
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
