import type { InstructionModel, InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionHome, otherFiles, usesOf } from './rewrite-uses.js'
import { matchAddress } from './section-address.js'

/** One file the caller names for an across-files trace (instruction-trace-across-files K1). */
export type InstructionTraceFile = {
	text: string
	path: string
}

/** One `depends` edge or mention that names the traced declaration (instruction-trace R2, instruction-trace-across-files R6). */
export type InstructionTraceDependent = {
	target: string
	line: number
	/** Set on a mention, which is not a dependency. */
	mention?: true
	/** The other file that holds it, when it is not the traced file. */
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

/** The uses in one file of the declaration at `idPath`, in the order of the file. */
function dependentsIn(
	model: InstructionModel,
	home: InstructionHome,
	{ kind, idPath }: { kind: 'section' | 'entry'; idPath: string },
): InstructionTraceDependent[] {
	return usesOf(model, home)
		.filter((use) => use.kind === kind && use.idPath === idPath)
		.map(({ edge }) => ({
			target: edge.target,
			line: edge.line,
			...('range' in edge ? { mention: true as const } : {}),
			...(edge.section === undefined ? {} : { section: edge.section }),
			...(edge.entry === undefined ? {} : { entry: edge.entry }),
		}))
		.sort((a, b) => a.line - b.line)
}

/**
 * Lists where an address is declared in an opted-in file and which same-file `depends` edges and mentions name that declaration
 * (instruction-trace R1 to R6). Answers `undefined` when the file does not opt in.
 */
export function traceInstructionId(text: string, path: string, address: string): InstructionTrace | undefined {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return undefined
	const match = matchAddress(model, address)
	if (match.status === 'none') return { status: 'not-found' }
	if (match.status === 'ambiguous') return { status: 'ambiguous', paths: match.paths }
	const declared = match.kind === 'section' ? model.sections[match.index] : model.entries?.[match.index]
	if (declared?.id === undefined || declared.idPath === undefined) return { status: 'not-found' }
	const { idPath } = declared
	const dependents = dependentsIn(model, { path, model }, { kind: match.kind, idPath })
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
 * Lists the same-file trace of an address, then every `depends` edge and mention of each named other file whose path and address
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
	const traced = traceInstructionId(text, path, address)
	if (traced?.status !== 'found') return traced
	const home = { path, model: parseInstructionFile(text, path) as InstructionModel }
	const dependents = otherFiles(path, others).flatMap((other) =>
		dependentsIn(parseInstructionFile(other.text, other.path) as InstructionModel, home, traced).map((one) => ({
			...one,
			file: other.path,
		})),
	)
	return { ...traced, dependents: [...traced.dependents, ...dependents] }
}
