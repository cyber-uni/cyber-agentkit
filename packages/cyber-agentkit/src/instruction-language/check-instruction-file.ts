import { isPrefixedKey } from './annotations.js'
import type { InstructionEdge, InstructionEdgeReason, InstructionProblemCode } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'

/** The problems that break an id or an edge; every other problem is a warning. */
const failingCodes: readonly InstructionProblemCode[] = ['duplicate-id', 'invalid-id', 'unresolved-edge']

/** The keys the reader acts on; one of them kept as an entry is not unknown, it is misplaced. */
const coreKeys = ['id', 'depends']

/** A problem of the file as the check reports it: where it is, and whether it fails the check or only warns. */
export type InstructionCheckProblem = {
	severity: 'error' | 'warning' | 'info'
	/** A problem the model holds, `unknown-key` for an annotation key the reader does not know, or `unplaced-key` for a core key where it has no effect. */
	code: InstructionProblemCode | 'unknown-key' | 'unplaced-key'
	message: string
	/** The index in the model's `sections` of the section it sits in; absent for one of the whole file. */
	section?: number
	/** For an `unresolved-edge`: why the edge names nothing, such as `ambiguous` when it names more than one section. */
	reason?: InstructionEdgeReason
	/** The 1-based line of the file. */
	line: number
}

/** What checking a file answers. A file that does not opt in has no problems to report. */
export type InstructionCheck =
	| { optedIn: false }
	| { optedIn: true; failing: InstructionCheckProblem[]; warnings: InstructionCheckProblem[] }

/** Why the edge a problem reports names nothing: the unresolved edge on its line that its message names. */
function edgeReasonOf(
	problem: { message: string; line: number },
	edges: InstructionEdge[],
): { reason: InstructionEdgeReason } | undefined {
	const edge = edges.find(
		(item) =>
			item.status === 'unresolved' &&
			item.reason !== undefined &&
			item.line === problem.line &&
			problem.message.startsWith(`the edge \`${item.target}\``),
	)
	return edge?.reason === undefined ? undefined : { reason: edge.reason }
}

/**
 * Checks the text of an instruction file: its problems, split into failing ones (an id declared twice, an id that is
 * not a name, an edge to nothing) and warnings. `lookup` finds the other files its edges name; without it an edge to
 * another file stays unchecked. It is pure and changes nothing.
 */
export function checkInstructionFile(text: string, path: string, lookup?: InstructionFileLookup): InstructionCheck {
	const parsed = parseInstructionFile(text, path)
	if (!parsed) return { optedIn: false }
	const { problems, entries, edges } = resolveInstructionEdges(parsed, lookup)
	const all: InstructionCheckProblem[] = [
		...problems.map((p) => ({
			...(p.code === 'unresolved-edge' ? edgeReasonOf(p, edges) : {}),
			severity: failingCodes.includes(p.code)
				? ('error' as const)
				: p.code === 'excluded-region'
					? ('info' as const)
					: ('warning' as const),
			...p,
		})),
		// A bare key the reader does not know is kept in `entries`; a prefixed key is another tool's and never warns (instruction-
		// model K14), and reserved syntax already carries a `reserved-syntax` problem. A core key that is kept sits where it has
		// no effect: an `id` outside a section or an entry.
		...entries
			.filter((entry) => !isPrefixedKey(entry.key))
			.map((entry) => ({
				severity: 'warning' as const,
				...(coreKeys.includes(entry.key)
					? {
							code: 'unplaced-key' as const,
							message: `the annotation \`${entry.key}\` sits ${entry.section === undefined ? 'outside a section' : 'inside a section'}, where it has no effect, so it is not read`,
						}
					: {
							code: 'unknown-key' as const,
							message: `the annotation key \`${entry.key}\` is not known, so it is kept and not acted on`,
						}),
				...(entry.section === undefined ? {} : { section: entry.section }),
				line: entry.line,
			})),
	]
	const byLine = (a: InstructionCheckProblem, b: InstructionCheckProblem) => a.line - b.line
	return {
		optedIn: true,
		failing: all.filter((p) => p.severity === 'error').sort(byLine),
		warnings: all.filter((p) => p.severity !== 'error').sort(byLine),
	}
}
