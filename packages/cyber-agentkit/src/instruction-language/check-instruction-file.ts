import type { InstructionProblem, InstructionProblemCode } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'

/** The problems that break an id or an edge; every other problem is a warning. */
const failingCodes: readonly InstructionProblemCode[] = ['duplicate-id', 'invalid-id', 'unresolved-edge']

/** What checking a file answers. A file that does not opt in has no problems to report. */
export type InstructionCheck =
	| { optedIn: false }
	| { optedIn: true; failing: InstructionProblem[]; warnings: InstructionProblem[] }

/**
 * Checks the text of an instruction file: its problems, split into failing ones (an id declared twice, an id that is
 * not a name, an edge to nothing) and warnings. `lookup` finds the other files its edges name; without it an edge to
 * another file stays unchecked. It is pure and changes nothing.
 */
export function checkInstructionFile(text: string, path: string, lookup?: InstructionFileLookup): InstructionCheck {
	const parsed = parseInstructionFile(text, path)
	if (!parsed) return { optedIn: false }
	const { problems } = resolveInstructionEdges(parsed, lookup)
	const byLine = (a: InstructionProblem, b: InstructionProblem) => a.line - b.line
	return {
		optedIn: true,
		failing: problems.filter((p) => failingCodes.includes(p.code)).sort(byLine),
		warnings: problems.filter((p) => !failingCodes.includes(p.code)).sort(byLine),
	}
}
