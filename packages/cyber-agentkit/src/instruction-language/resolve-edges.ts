import type {
	InstructionDeclaration,
	InstructionEdge,
	InstructionEdgeReason,
	InstructionEdgeStatus,
	InstructionModel,
	InstructionProblem,
} from './instruction-model.js'
import { isExtendsFunction } from './laid-over.js'
import { fullRangeForm, noFullName } from './parse-target.js'
import { type AddressMatch, addressMatcher, namespaceHint } from './section-address.js'

/**
 * What a lookup knows of a file or a reference that is there: the model when it opted in, nothing when it did not.
 * `repeated` says it has no model because its front matter writes a declaration of a short key twice.
 */
export type InstructionFound = { model: InstructionModel | undefined; repeated?: boolean }

/** What a lookup knows of another file, or `undefined` when it is not there. */
export type InstructionFileLookup = (path: string) => InstructionFound | undefined

/** What a lookup by name knows of a reference, or `undefined` when it does not resolve. */
export type InstructionReferenceLookup = (name: string) => InstructionFound | undefined

/** Whether an asset of that full file name is there: the asset loader's answer, by its own rules. */
export type InstructionAssetLookup = (name: string) => boolean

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
	assets: InstructionAssetLookup | undefined,
	match: (target: InstructionModel, address: string) => AddressMatch,
): Checked<Use> {
	const same = (edge: Use): Checked<Use> => ({ edge })
	const settle = (status: InstructionEdgeStatus, reason?: InstructionEdgeReason): Checked<Use> => ({
		edge: settled(edge, status, reason),
	})
	if (edge.parsed.kind === 'url') return same(edge)
	if (edge.parsed.kind === 'asset') {
		// A mention always has an address, which an asset takes none of, so it is reported as an edge is (mentions R1).
		if (edge.reason === 'unusable-short-key') return same(edge)
		if (edge.parsed.invalid) return settle('unresolved', 'invalid-target')
		if (!assets) return same(edge)
		return assets(edge.parsed.name) ? settle('resolved') : settle('unresolved', 'missing-reference')
	}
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
	const named = match(target, edge.id)
	if (named.status === 'found') return settle('resolved')
	if (named.status === 'ambiguous') return { edge: settled(edge, 'unresolved', 'ambiguous'), paths: named.paths }
	return settle('unresolved', 'missing-section')
}

/** Why the address on a short key for a URL is none, and where it goes (instruction-model/imports R7). */
function badUrlAddress({ key, target }: InstructionEdge): string {
	const address = target.slice(target.indexOf('#') + 1)
	const form = `what follows \`${key}#\` is not a letter, then letters, digits, \`-\`, \`_\`, or \`.\`, or a group of such names`
	const issue = /^\d+$/.test(address) ? '; an issue is named by its URL' : ''
	return `${form}; write a part of a page with any other name in the declared URL, and give that URL a key of its own${issue}`
}

/** Why a target is none: a range written with a bare number as its end is given in full. */
function badTarget({ target }: InstructionEdge): string {
	const full = fullRangeForm(target)
	return full === undefined
		? 'it is not a file, `#address`, or `path#address`'
		: `a range needs the full id on both ends: write \`${full}\``
}

function describe(kind: 'edge' | 'mention', edge: InstructionEdge, paths: string[] = []): string {
	const why = {
		'missing-section':
			'it names a section or an entry its file does not declare; name a section by its heading anchor, such as `#commit-discipline`, or by a bold ID in its heading (the key `id` is no longer read)',
		ambiguous: `it names more than one section or entry: ${paths.map((path) => `\`${path}\``).join(', ')}; name one by a longer id path${namespaceHint(paths)}`,
		'missing-file': 'it names a file that is not there',
		'missing-reference': 'it names a reference that does not resolve',
		'not-opted-in': 'it names a section of a file that did not opt in',
		'repeated-declaration':
			'it names a section of a file that cannot be read, as its front matter writes a declaration of a short key twice',
		'invalid-target': badTarget(edge),
		'unusable-short-key': `the declaration of the short key \`${edge.key}\` cannot be used`,
		'invalid-url-address': badUrlAddress(edge),
	}[edge.reason ?? 'missing-file']
	const asset = edge.parsed.kind === 'asset' ? badAsset(edge) : undefined
	const standsFor = edge.standsFor === undefined ? '' : `, which stands for \`${edge.standsFor}\`,`
	const call =
		edge.relation === 'extends' && isExtendsFunction(edge.target)
			? `, and \`${edge.target}\` is a function of a call: a call in a front matter list has brackets of its own, as in \`[[${edge.target}, house]]\``
			: ''
	return `the ${kind} \`${edge.target}\`${standsFor} does not resolve: ${asset ?? why}${call}`
}

/** Why an edge to an asset names none, when it is the asset's reason rather than a short key's. */
function badAsset({ reason, parsed }: InstructionEdge): string | undefined {
	const name = parsed.kind === 'asset' ? parsed.name : ''
	if (reason === 'missing-reference') return 'it names an asset that is not there, or that more than one plugin holds'
	if (reason !== 'invalid-target') return undefined
	return name.includes('#') ? 'an asset declares no ids, so it takes no address' : noFullName(name)
}

/** The problem of a declaration that names a file or an asset that is not there. */
export const missingDeclaredFile = ({ key, target, parsed, line }: InstructionDeclaration): InstructionProblem => ({
	code: 'missing-declared-file',
	message: `the short key \`${key}\` stands for \`${target}\`, ${parsed.kind === 'asset' ? 'an asset that is not there, or that more than one plugin holds' : 'a file that is not there'}`,
	line,
})

/**
 * A declaration, and whether the file or asset it names is there (instruction-model/imports R8, R9). A reference loaded
 * by name does not say where it lives, so a path it declares names no file and is not looked for (R23); an asset is
 * found by name, so it is.
 */
function foundDeclaration(
	model: InstructionModel,
	declaration: InstructionDeclaration,
	lookup: InstructionFileLookup | undefined,
	assets: InstructionAssetLookup | undefined,
): InstructionDeclaration {
	const { path, parsed } = declaration
	const { reason: _earlier, ...rest } = declaration
	if (parsed.kind === 'asset') {
		if (!assets) return declaration
		return assets(parsed.name)
			? { ...rest, status: 'resolved' }
			: { ...rest, status: 'unresolved', reason: 'missing-reference' }
	}
	if (path === undefined || model.path.startsWith('ref:')) return declaration
	if (path !== model.path && !lookup) return declaration
	return path === model.path || lookup?.(path)
		? { ...rest, status: 'resolved' }
		: { ...rest, status: 'unresolved', reason: 'missing-file' }
}

/**
 * Resolves the edges of a model, and its mentions the same way: an edge into the file itself against its declared ids, and, when a lookup is given,
 * an edge into another file against that file, and, when a lookup by name is given, a `ref:` edge against the reference
 * it names, and, when a lookup of assets is given, an `asset:` edge against the asset. A file a short key is declared for is looked for the same way. Without a lookup an edge to another file, or to a reference, stays `unchecked`. Answers a
 * new model, with an `unresolved-edge` or `unresolved-mention` problem for each one that names nothing; the given model is not changed.
 */
export function resolveInstructionEdges(
	model: InstructionModel,
	lookup?: InstructionFileLookup,
	references?: InstructionReferenceLookup,
	assets?: InstructionAssetLookup,
): InstructionModel {
	const matchers = new Map<InstructionModel, ReturnType<typeof addressMatcher>>()
	const match = (target: InstructionModel, address: string) => {
		const matcher = matchers.get(target) ?? addressMatcher(target)
		matchers.set(target, matcher)
		return matcher(address)
	}
	const edges = model.edges.map((edge) => checked(model, edge, lookup, references, assets, match))
	const mentions = model.mentions?.map((mention) => checked(model, mention, lookup, references, assets, match))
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
	const declarations = model.declarations?.map((one) => foundDeclaration(model, one, lookup, assets))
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
