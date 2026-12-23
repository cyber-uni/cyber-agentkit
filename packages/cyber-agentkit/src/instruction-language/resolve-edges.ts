import type {
	InstructionDeclaration,
	InstructionEdge,
	InstructionEdgeReason,
	InstructionEdgeStatus,
	InstructionModel,
	InstructionProblem,
} from './instruction-model.js'
import { matchAddress, namespaceHint } from './section-address.js'

/**
 * What a lookup knows of a file or a reference that is there: the model when it opted in, nothing when it did not.
 * `repeated` says it has no model because its front matter writes a declaration of a short key twice.
 */
export type InstructionFound = { model: InstructionModel | undefined; repeated?: boolean }

/** What a lookup knows of another file, or `undefined` when it is not there. */
export type InstructionFileLookup = (path: string) => InstructionFound | undefined

/** What a lookup by name knows of a reference, or `undefined` when it does not resolve. */
export type InstructionReferenceLookup = (name: string) => InstructionFound | undefined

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
	if (edge.parsed.kind === 'url' || edge.parsed.kind === 'asset') return same(edge)
	if (edge.status === 'unresolved' && (edge.reason === 'invalid-target' || edge.reason === 'unusable-short-key'))
		return same(edge)
	let target: InstructionModel | undefined
	if (edge.reference !== undefined) {
		// A reference is found by name, never by path; with no lookup by name it stays unchecked.
		if (!references) return same(edge)
		const found = references(edge.reference)
		if (!found) return settle('unresolved', 'missing-reference')
		if (edge.id === undefined) return settle('resolved')
		if (!found.model) return settle('unresolved', found.repeated ? 'repeated-declaration' : 'not-opted-in')
		target = found.model
	} else if (edge.path === model.path) target = model
	else {
		if (!lookup) return same(edge)
		const found = lookup(edge.path)
		if (!found) return settle('unresolved', 'missing-file')
		if (edge.id === undefined) return settle('resolved')
		if (!found.model) return settle('unresolved', found.repeated ? 'repeated-declaration' : 'not-opted-in')
		target = found.model
	}
	if (edge.id === undefined) return settle('resolved')
	// an address names a section or an entry (instruction-model R48)
	const match = matchAddress(target, edge.id)
	if (match.status === 'found') return settle('resolved')
	if (match.status === 'ambiguous') return { edge: settled(edge, 'unresolved', 'ambiguous'), paths: match.paths }
	return settle('unresolved', 'missing-section')
}

/** Why the address on a short key for a URL is none, and where it goes (instruction-model/imports R7). */
function badUrlAddress({ key, target }: InstructionEdge): string {
	const address = target.slice(target.indexOf('#') + 1)
	const form = `what follows \`${key}#\` is not a letter, then letters, digits, \`-\`, \`_\`, or \`.\`, or a group of such names`
	const issue = /^\d+$/.test(address) ? '; an issue is named by its URL' : ''
	return `${form}; write a part of a page with any other name in the declared URL, and give that URL a key of its own${issue}`
}

function describe(kind: 'edge' | 'mention', edge: InstructionEdge, paths: string[] = []): string {
	const why = {
		'missing-section': 'it names a section or an entry its file does not declare',
		ambiguous: `it names more than one section or entry: ${paths.map((path) => `\`${path}\``).join(', ')}; name one by a longer id path${namespaceHint(paths)}`,
		'missing-file': 'it names a file that is not there',
		'missing-reference': 'it names a reference that does not resolve',
		'not-opted-in': 'it names a section of a file that did not opt in',
		'repeated-declaration':
			'it names a section of a file that cannot be read, as its front matter writes a declaration of a short key twice',
		'invalid-target': 'it is not a file, `#address`, or `path#address`',
		'unusable-short-key': `the declaration of the short key \`${edge.key}\` cannot be used`,
		'invalid-url-address': badUrlAddress(edge),
	}[edge.reason ?? 'missing-file']
	const standsFor = edge.standsFor === undefined ? '' : `, which stands for \`${edge.standsFor}\`,`
	return `the ${kind} \`${edge.target}\`${standsFor} does not resolve: ${why}`
}

/** The problem of a declaration that names a file that is not there. */
export const missingDeclaredFile = ({ key, target, line }: InstructionDeclaration): InstructionProblem => ({
	code: 'missing-declared-file',
	message: `the short key \`${key}\` stands for \`${target}\`, a file that is not there`,
	line,
})

/**
 * A declaration, and whether the file it names is there (instruction-model/imports R8). A reference loaded by name does
 * not say where it lives, so a path it declares names no file and is not looked for (R23).
 */
function foundDeclaration(
	model: InstructionModel,
	declaration: InstructionDeclaration,
	lookup: InstructionFileLookup | undefined,
): InstructionDeclaration {
	const { path } = declaration
	if (path === undefined || model.path.startsWith('ref:')) return declaration
	if (path !== model.path && !lookup) return declaration
	const { reason: _earlier, ...rest } = declaration
	return path === model.path || lookup?.(path)
		? { ...rest, status: 'resolved' }
		: { ...rest, status: 'unresolved', reason: 'missing-file' }
}

/**
 * Resolves the edges of a model, and its mentions the same way: an edge into the file itself against its declared ids, and, when a lookup is given,
 * an edge into another file against that file, and, when a lookup by name is given, a `ref:` edge against the reference
 * it names. A file a short key is declared for is looked for the same way. Without a lookup an edge to another file, or to a reference, stays `unchecked`. Answers a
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
				...(edge.reason === undefined ? {} : { reason: edge.reason }),
				line: edge.line,
			}))
	const declarations = model.declarations?.map((one) => foundDeclaration(model, one, lookup))
	const missing = (declarations ?? []).filter(({ status }) => status === 'unresolved').map(missingDeclaredFile)
	return {
		...model,
		...(declarations === undefined ? {} : { declarations }),
		edges: edges.map(({ edge }) => edge),
		...(mentions === undefined ? {} : { mentions: mentions.map(({ edge }) => edge) }),
		problems: [
			...model.problems.filter(
				({ code }) => code !== 'unresolved-edge' && code !== 'unresolved-mention' && code !== 'missing-declared-file',
			),
			...missing,
			...unresolved('edge', edges),
			...unresolved('mention', mentions ?? []),
		],
	}
}
