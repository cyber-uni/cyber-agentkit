import type {
	InstructionEdge,
	InstructionEdgeReason,
	InstructionEdgeStatus,
	InstructionModel,
	InstructionProblem,
} from './instruction-model.js'

/** What a lookup knows of another file: the model when the file opted in, nothing when it did not. */
export type InstructionFileLookup = (path: string) => { model: InstructionModel | undefined } | undefined

/** What a lookup by name knows of a reference: the model when its content opts in, nothing when it does not. */
export type InstructionReferenceLookup = (name: string) => { model: InstructionModel | undefined } | undefined

/** Whether a `depends` item is a URL, such as `https://example.com/a`: it is kept as written and never resolved. */
export function isUrl(target: string): boolean {
	return /^[a-z][a-z0-9+.-]*:\/\//i.test(target)
}

/** Normalizes a path to `/` separators, without `.` or inner `..` segments. */
export function normalizePath(path: string): string {
	const parts: string[] = []
	for (const part of path.replace(/\\/g, '/').split('/')) {
		if (part === '' || part === '.') continue
		if (part === '..' && parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop()
		else parts.push(part)
	}
	return (path.startsWith('/') ? '/' : '') + parts.join('/')
}

/** The path `target` names, relative to the folder of the file at `from`. */
export function pathFrom(from: string, target: string): string {
	const slash = from.replace(/\\/g, '/').lastIndexOf('/')
	return normalizePath(target.startsWith('/') || slash < 0 ? target : `${from.slice(0, slash)}/${target}`)
}

function settled(
	edge: InstructionEdge,
	status: InstructionEdgeStatus,
	reason?: InstructionEdgeReason,
): InstructionEdge {
	const { reason: _earlier, ...rest } = edge
	return { ...rest, status, ...(reason ? { reason } : {}) }
}

function checked(
	model: InstructionModel,
	edge: InstructionEdge,
	lookup: InstructionFileLookup | undefined,
	references: InstructionReferenceLookup | undefined,
) {
	if (isUrl(edge.target) || (edge.status === 'unresolved' && edge.reason === 'invalid-target')) return edge
	const declares = (target: InstructionModel) => target.sections.some((section) => section.id === edge.id)
	let target: InstructionModel | undefined
	if (edge.reference !== undefined) {
		// A reference is found by name, never by path; with no lookup by name it stays unchecked.
		if (!references) return edge
		const found = references(edge.reference)
		if (!found) return settled(edge, 'unresolved', 'missing-reference')
		if (edge.id === undefined) return settled(edge, 'resolved')
		if (!found.model) return settled(edge, 'unresolved', 'not-opted-in')
		target = found.model
	} else if (edge.path === model.path) target = model
	else {
		if (!lookup) return edge
		const found = lookup(edge.path)
		if (!found) return settled(edge, 'unresolved', 'missing-file')
		if (edge.id === undefined) return settled(edge, 'resolved')
		if (!found.model) return settled(edge, 'unresolved', 'not-opted-in')
		target = found.model
	}
	if (edge.id === undefined || declares(target)) return settled(edge, 'resolved')
	return settled(edge, 'unresolved', 'missing-section')
}

function describe(edge: InstructionEdge): string {
	const why = {
		'missing-section': 'it names a section its file does not declare',
		'missing-file': 'it names a file that is not there',
		'missing-reference': 'it names a reference that does not resolve',
		'not-opted-in': 'it names a section of a file that did not opt in',
		'invalid-target': 'it is not a file, `#id`, or `path#id`',
	}[edge.reason ?? 'missing-file']
	return `the edge \`${edge.target}\` does not resolve: ${why}`
}

/**
 * Resolves the edges of a model: an edge into the file itself against its declared ids, and, when a lookup is given,
 * an edge into another file against that file, and, when a lookup by name is given, a `ref:` edge against the reference
 * it names. Without a lookup an edge to another file, or to a reference, stays `unchecked`. Answers a
 * new model, with an `unresolved-edge` problem for each edge that names nothing; the given model is not changed.
 */
export function resolveInstructionEdges(
	model: InstructionModel,
	lookup?: InstructionFileLookup,
	references?: InstructionReferenceLookup,
): InstructionModel {
	const edges = model.edges.map((edge) => checked(model, edge, lookup, references))
	const unresolved: InstructionProblem[] = edges
		.filter((edge) => edge.status === 'unresolved')
		.map((edge) => ({
			code: 'unresolved-edge',
			message: describe(edge),
			...(edge.section === undefined ? {} : { section: edge.section }),
			line: edge.line,
		}))
	return {
		...model,
		edges,
		problems: [...model.problems.filter((problem) => problem.code !== 'unresolved-edge'), ...unresolved],
	}
}
