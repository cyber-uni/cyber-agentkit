import { findDeclaration } from './declaration.js'
import { type InstructionFileText, type InstructionUse, otherFiles, usesOf, writtenAt } from './find-uses.js'
import { type InstructionHome, type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionModel, InstructionRange } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { normalizedText } from './source-text.js'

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
	/** The cited key it was found in, for an item of one, which is not a dependency. */
	key?: string
	/** Set when its address goes through the traced id and names another declaration. */
	through?: true
	/** The other file that holds it, when it is not the traced file. */
	file?: string
	section?: number
	entry?: number
}

/** What tracing an address in one opted-in file answers (instruction-trace R1 to R5). */
export type InstructionTrace =
	| InstructionNoModel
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

/** The uses of the declarations of `home` that `counts` takes, in that file and then in each other file that opts in. */
export function dependentsAcross<File extends InstructionFileText>(
	home: InstructionHome,
	others: readonly File[],
	counts: (use: InstructionUse, file?: File) => boolean,
	/** The id path of the traced declaration, to mark the uses that go through it without naming it. */
	traced?: string,
): InstructionTraceDependent[] {
	const dependentsIn = (text: string, model: InstructionModel, file?: File): InstructionTraceDependent[] =>
		usesOf(text, model, home)
			.filter((use) => counts(use, file))
			.map(({ edge, cite, idPath }) => ({
				target: edge.target,
				line: edge.line,
				...(edge.kind === 'mention' ? { mention: true as const } : {}),
				...(cite === undefined ? {} : { key: cite.key }),
				...(traced === undefined || idPath === traced ? {} : { through: true as const }),
				...(file === undefined ? {} : { file: file.path }),
				...(edge.section === undefined ? {} : { section: edge.section }),
				...(edge.entry === undefined ? {} : { entry: edge.entry }),
			}))
			.sort((a, b) => a.line - b.line)
	return [
		...dependentsIn(home.text, home.model),
		...otherFiles(home, others).flatMap((other) =>
			dependentsIn(normalizedText(other.text), parseInstructionFile(other.text, other.path) as InstructionModel, other),
		),
	]
}

/**
 * Lists where an address is declared in an opted-in file and which same-file `depends` edges and mentions name that
 * declaration (instruction-trace R1 to R6). Answers `not-opted-in` when the file does not opt in, and `repeated-declaration` when its front matter writes a declaration twice.
 */
export function traceInstructionId(text: string, path: string, address: string): InstructionTrace {
	return traceInstructionIdAcross(text, path, address)
}

/**
 * Lists the same-file trace of an address, then every `depends` edge and mention of each named other file whose path and
 * address name that declaration (instruction-trace-across-files R1 to R10). Answers `not-opted-in` when the traced file does
 * not opt in. A named other file whose front matter writes a declaration twice refuses it, and one that does not opt in adds no dependent. A whole-file edge, a `ref:` edge, and a URL add
 * none. `realPath` tells which paths name one file.
 */
export function traceInstructionIdAcross(
	text: string,
	path: string,
	address: string,
	others: readonly InstructionTraceFile[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
): InstructionTrace {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, normalizedText(text), cites)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const found = findDeclaration(model, address)
	if (found.status !== 'found') return found
	const { kind, id, idPath, range } = found
	const dependents = dependentsAcross(
		home,
		others,
		(use) => (use.kind === kind && use.idPath === idPath) || writtenAt(use, idPath) !== undefined,
		idPath,
	)
	return { status: 'found', kind, id, idPath, range, dependents }
}
