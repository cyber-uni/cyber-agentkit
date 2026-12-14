import type { InstructionProblemCode } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'

/** The problems that break an id or an edge; every other problem is a warning. */
const failingCodes: readonly InstructionProblemCode[] = ['duplicate-id', 'invalid-id', 'unresolved-edge']

/** A problem of the file as the check reports it: where it is, and whether it fails the check or only warns. */
export type InstructionCheckProblem = {
	severity: 'error' | 'warning'
	/** A problem the model holds, or `unknown-key` for an annotation key the reader does not know. */
	code: InstructionProblemCode | 'unknown-key'
	message: string
	/** The index in the model's `sections` of the section it sits in; absent for one of the whole file. */
	section?: number
	/** The 1-based line of the file. */
	line: number
}

/** What checking a file answers. A file that does not opt in has no problems to report. */
export type InstructionCheck =
	| { optedIn: false }
	| { optedIn: true; failing: InstructionCheckProblem[]; warnings: InstructionCheckProblem[] }

/**
 * Checks the text of an instruction file: its problems, split into failing ones (an id declared twice, an id that is
 * not a name, an edge to nothing) and warnings. `lookup` finds the other files its edges name; without it an edge to
 * another file stays unchecked. It is pure and changes nothing.
 */
export function checkInstructionFile(text: string, path: string, lookup?: InstructionFileLookup): InstructionCheck {
	const parsed = parseInstructionFile(text, path)
	if (!parsed) return { optedIn: false }
	const { problems, entries } = resolveInstructionEdges(parsed, lookup)
	const all: InstructionCheckProblem[] = [
		...problems.map((p) => ({
			severity: failingCodes.includes(p.code) ? ('error' as const) : ('warning' as const),
			...p,
		})),
		// A key the reader does not know is kept in `entries`; reserved keys already carry a `reserved-syntax` problem.
		...entries
			.filter((entry) => !/^x-|\./.test(entry.key))
			.map((entry) => ({
				severity: 'warning' as const,
				code: 'unknown-key' as const,
				message: `the annotation key \`${entry.key}\` is not known, so it is kept and not acted on`,
				...(entry.section === undefined ? {} : { section: entry.section }),
				line: entry.line,
			})),
	]
	const byLine = (a: InstructionCheckProblem, b: InstructionCheckProblem) => a.line - b.line
	return {
		optedIn: true,
		failing: all.filter((p) => p.severity === 'error').sort(byLine),
		warnings: all.filter((p) => p.severity === 'warning').sort(byLine),
	}
}
