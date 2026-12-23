import type {
	InstructionEdge,
	InstructionEdgeReason,
	InstructionEdgeStatus,
	InstructionModel,
	InstructionProblem,
} from './instruction-model.js'
import { matchAddress, namespaceHint } from './section-address.js'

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

function settled<Use extends InstructionEdge>(
	edge: Use,
	status: InstructionEdgeStatus,
	reason?: InstructionEdgeReason,
): Use {
	const { reason: _earlier, ...rest } = edge
	return { ...rest, status, ...(reason ? { reason } : {}) } as Use
}

type Checked<Use> = { edge: Use; paths?: string[] }

function checked<Use extends InstructionEdge>(
	model: InstructionModel,
	edge: Use,
	lookup: InstructionFileLookup | undefined,
	references: InstructionReferenceLookup | undefined,
): Checked<Use> {
	const same = (edge: Use): Checked<Use> => ({ edge })
	const settle = (status: InstructionEdgeStatus, reason?: InstructionEdgeReason): Checked<Use> => ({
		edge: settled(edge, status, reason),
	})
	if (edge.parsed.kind === 'url' || (edge.status === 'unresolved' && edge.reason === 'invalid-target'))
		return same(edge)
	let target: InstructionModel | undefined
	if (edge.reference !== undefined) {
		// A reference is found by name, never by path; with no lookup by name it stays unchecked.
		if (!references) return same(edge)
		const found = references(edge.reference)
		if (!found) return settle('unresolved', 'missing-reference')
		if (edge.id === undefined) return settle('resolved')
		if (!found.model) return settle('unresolved', 'not-opted-in')
		target = found.model
	} else if (edge.path === model.path) target = model
	else {
		if (!lookup) return same(edge)
		const found = lookup(edge.path)
		if (!found) return settle('unresolved', 'missing-file')
		if (edge.id === undefined) return settle('resolved')
		if (!found.model) return settle('unresolved', 'not-opted-in')
		target = found.model
	}
	if (edge.id === undefined) return settle('resolved')
	// an address names a section or an entry (instruction-model R48)
	const match = matchAddress(target, edge.id)
	if (match.status === 'found') return settle('resolved')
	if (match.status === 'ambiguous') return { edge: settled(edge, 'unresolved', 'ambiguous'), paths: match.paths }
	return settle('unresolved', 'missing-section')
}

function describe(kind: 'edge' | 'mention', edge: InstructionEdge, paths: string[] = []): string {
	const why = {
		'missing-section': 'it names a section or an entry its file does not declare',
		ambiguous: `it names more than one section or entry: ${paths.map((path) => `\`${path}\``).join(', ')}; name one by a longer id path${namespaceHint(paths)}`,
		'missing-file': 'it names a file that is not there',
		'missing-reference': 'it names a reference that does not resolve',
		'not-opted-in': 'it names a section of a file that did not opt in',
		'invalid-target': 'it is not a file, `#address`, or `path#address`',
	}[edge.reason ?? 'missing-file']
	return `the ${kind} \`${edge.target}\` does not resolve: ${why}`
}

/**
 * Resolves the edges of a model, and its mentions the same way: an edge into the file itself against its declared ids, and, when a lookup is given,
 * an edge into another file against that file, and, when a lookup by name is given, a `ref:` edge against the reference
 * it names. Without a lookup an edge to another file, or to a reference, stays `unchecked`. Answers a
 * new model, with an `unresolved-edge` or `unresolved-mention` problem for each one that names nothing; the given model is not changed.
 */
export function resolveInstructionEdges(
	model: InstructionModel,
	lookup?: InstructionFileLookup,
	references?: InstructionReferenceLookup,
): InstructionModel {
	const edges = model.edges.map((edge) => checked(model, edge, lookup, references))
	const mentions = model.mentions?.map((mention) => checked(model, mention, lookup, references))
	const unresolved = (kind: 'edge' | 'mention', results: Checked<InstructionEdge>[]): InstructionProblem[] =>
		results
			.filter(({ edge }) => edge.status === 'unresolved')
			.map(({ edge, paths }) => ({
				code: `unresolved-${kind}` as const,
				message: describe(kind, edge, paths),
				...(edge.section === undefined ? {} : { section: edge.section }),
				line: edge.line,
			}))
	return {
		...model,
		edges: edges.map(({ edge }) => edge),
		...(mentions === undefined ? {} : { mentions: mentions.map(({ edge }) => edge) }),
		problems: [
			...model.problems.filter(({ code }) => code !== 'unresolved-edge' && code !== 'unresolved-mention'),
			...unresolved('edge', edges),
			...unresolved('mention', mentions ?? []),
		],
	}
}
