import { type InstructionFileText, type InstructionUse, otherFiles, usesOf } from './find-uses.js'
import { isIdentifier } from './identifier.js'
import type { InstructionHome } from './instruction-home.js'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import {
	type DependsPlace,
	dependsTargetRange,
	type InstructionUnlocatedEdge,
	parseInstructionTree,
} from './parse-instruction-tree.js'
import { type InstructionResealed, renewSeals, resealedIn, type SealPairs } from './renew-seals.js'
import { matchAddress } from './section-address.js'
import { asWritten, normalizedText, replaceSpans, type Span } from './source-text.js'

/** The id path each declaration has after a change that keeps their order, by the one it has now, where they differ. */
export function movedPaths(before: InstructionModel, after: InstructionModel): Map<string, string> {
	const moved = new Map<string, string>()
	const compare = (was: readonly { idPath?: string }[] = [], now: readonly { idPath?: string }[] = []) => {
		for (const [index, { idPath }] of was.entries()) {
			const next = now[index]?.idPath
			if (idPath !== undefined && next !== undefined && next !== idPath) moved.set(idPath, next)
		}
	}
	compare(before.sections, after.sections)
	compare(before.entries, after.entries)
	return moved
}

/** The new address without the leading ids the old one left out, such as the title of the document. */
function shortened(use: InstructionUse, next: string | undefined): string | undefined {
	if (next === undefined || !use.idPath.endsWith(`/${use.address}`)) return next
	const omitted = use.idPath.slice(0, -use.address.length - 1).split('/')
	// After a move only the leading ids the two places share can stay left out.
	const ids = next.split('/')
	let shared = 0
	while (shared < omitted.length && shared < ids.length - 1 && omitted[shared] === ids[shared]) shared++
	return ids.slice(shared).join('/')
}

/** A place in a `depends` list, and what it names after a change. */
type ListedUse = { index: number; place: DependsPlace; names: string; changed: boolean }

/**
 * The uses to take out so that no `depends` list names a target twice because of a change: of the ones that name one
 * declaration, the first stays. A range names the ids between its ends, so it stays and the others go.
 */
function repeatedUses(listed: readonly ListedUse[]): ListedUse[] {
	const same = new Map<number | undefined, Map<string, ListedUse[]>>()
	for (const use of listed) {
		// A list is told from another by where it starts.
		const list = use.place.list[0]
		const names = same.get(list) ?? new Map<string, ListedUse[]>()
		same.set(list, names.set(use.names, [...(names.get(use.names) ?? []), use]))
	}
	return [...same.values()].flatMap((names) =>
		[...names.values()].flatMap((uses) => {
			if (!uses.some(({ changed }) => changed)) return []
			const single = uses.filter(({ place }) => place.written !== 'range').sort((a, b) => a.place.start - b.place.start)
			return single.length < uses.length ? single : single.slice(1)
		}),
	)
}

/** The spans that take those uses out of their lists. An item goes whole when each part of it does. */
function removals(source: string, repeated: readonly ListedUse[]): Span[] {
	const starts = new Set(repeated.map(({ place }) => place.start))
	const whole = ({ item }: DependsPlace) => item.parts.every((start) => starts.has(start))
	const gone = new Set(repeated.flatMap(({ place }) => (whole(place) ? [place.item.start] : [])))
	const spans = new Map<number, Span>()
	for (const { place } of repeated) {
		const [taken, siblings, out] = whole(place) ? [place.item, place.list, gone] : [place, place.item.parts, starts]
		const first = siblings.every((start) => start >= taken.start || out.has(start))
		spans.set(taken.start, removal(source, taken, first))
	}
	return [...spans.values()]
}

/** The span that takes one item out of a list, with the comma that parts it from the others or its line in a YAML list. */
function removal(source: string, item: { start: number; end: number }, first: boolean): Span {
	const quote = source[item.start - 1]
	const quoted = (quote === '"' || quote === "'") && source[item.end] === quote
	const [start, end] = quoted ? [item.start - 1, item.end + 1] : [item.start, item.end]
	const line = source.lastIndexOf('\n', start - 1) + 1
	if (/^[ \t]*-[ \t]+$/.test(source.slice(line, start)))
		return { start: line, end: source.indexOf('\n', end) + 1, text: '' }
	if (first) return { start, end: end + (/^\s*,\s*/.exec(source.slice(end))?.[0].length ?? 0), text: '' }
	const before = source.slice(0, start).trimEnd()
	return { start: before.endsWith(',') ? before.length - 1 : start, end, text: '' }
}

/** Whether a use is an item of `depends`: not a mention, nor an item of the list a file is laid over. */
const isDepends = (edge: InstructionUse['edge']) => edge.kind === 'edge' && edge.relation === undefined

/** What a change makes of the uses in one file. */
type UseChange = {
	/** The address a use has afterwards, or nothing to leave it as written. */
	address: (use: InstructionUse) => string | undefined
	/** The id path of what a use names now, after the change. */
	idPath: (use: InstructionUse) => string
	once: boolean
	bare: BareItem
}

/**
 * What a change makes of a bare item of a cited key, such as `R4`: a rename writes the new id bare, and any other change
 * leaves it while its id is the same, or writes `#` and the address.
 */
type BareItem = 'renamed' | 'moved'

/** The text of a cited item once its address is `next`, or nothing to leave it. */
function citedText({ address, cite }: InstructionUse, next: string, bare: BareItem): string | undefined {
	const written = cite?.written as string
	const head = written.slice(0, written.length - address.length)
	if (head !== '') return `${head}${next}`
	// In a group only the address is written.
	if (cite?.place.written === 'address') return next
	if (isIdentifier(next) && (bare === 'renamed' || next === address)) return next
	if (bare === 'moved' && next.slice(next.lastIndexOf('/') + 1) === address) return undefined
	return `#${next}`
}

/**
 * Rewrites the uses in one file of the declarations of `home`. Takes and answers normalized text. `removed` holds the
 * uses taken out, by their index in `usesOf`.
 */
function rewriteUses(
	source: string,
	path: string,
	home: InstructionHome,
	{ address, idPath, once, bare }: UseChange,
): { text: string; removed: ReadonlySet<number> } | InstructionUnlocatedEdge {
	const tree = parseInstructionTree(source, path)
	if (tree === undefined) return { text: source, removed: new Set() }
	const used = new Set<string>()
	const placed = usesOf(source, tree.model, home).map((use, index) => {
		const place =
			use.cite !== undefined
				? use.cite.place
				: !isDepends(use.edge)
					? undefined
					: dependsTargetRange(tree, use.edge.line, use.edge.target, used)
		return { use, index, place, next: shortened(use, address(use)) }
	})
	const listed = placed.flatMap(({ use, index, place, next }): ListedUse[] => {
		if (place === undefined) return []
		const after = idPath(use)
		const changed = after !== use.idPath || (next !== undefined && next !== use.address)
		return [{ index, place, names: `${use.kind} ${after}`, changed }]
	})
	const repeated = once ? repeatedUses(listed) : []
	const removed = new Set(repeated.map(({ index }) => index))
	const spans = removals(source, repeated)
	for (const { use, index, place, next } of placed) {
		const { target } = use.edge
		const range = isDepends(use.edge) ? place : use.edge.range
		if (removed.has(index) || next === undefined || next === use.address) continue
		if (use.cite !== undefined) {
			const { written } = use.cite
			const text = citedText(use, next, bare)
			if (text === undefined) continue
			// A range writes its ends only, so no one id of it can be changed.
			if (use.cite.place.written === 'range' || !written.endsWith(use.address))
				return { status: 'unlocated-edge', path, target, key: use.cite.key }
			if (range === undefined || source.slice(range.start, range.end) !== written)
				return { status: 'unlocated-edge', path, target, key: use.cite.key }
			spans.push({ start: range.start, end: range.end, text })
			continue
		}
		// In a group only the address is written. A range names the ids between its ends, so no one of them can be changed.
		const head = use.edge.group === undefined ? target.slice(0, target.lastIndexOf('#') + 1) : ''
		if (range === undefined || source.slice(range.start, range.end) !== `${head}${use.address}`)
			return { status: 'unlocated-edge', path, target }
		spans.push({ start: range.start, end: range.end, text: `${head}${next}` })
	}
	return { text: replaceSpans(source, spans), removed }
}

/** A use that a change would leave naming nothing, or another declaration than it names now. */
export type InstructionBrokenEdge = {
	status: 'broken-edge'
	path: string
	target: string
	/** The cited key that holds it, for a cited use. */
	key?: string
}

/** Why a change to the declarations of a file writes nothing. */
export type InstructionChangeRefusal =
	| InstructionUnlocatedEdge
	| InstructionBrokenEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'duplicate-id' }
	| { status: 'invalid-id' }

/** A change to the declarations of a home file. `file` is the other file a use sits in, absent for the home file. */
export type InstructionChange<File, Refusal> = {
	/** The address a use has after the change, or nothing to leave it as written. */
	address: (use: InstructionUse, file?: File) => string | undefined
	/** The id path of what a use names now, after the change. */
	idPath: (use: InstructionUse, file?: File) => string
	/** Whether the change can make two items of a `depends` list name one target, so it writes that target once. */
	once?: boolean
	/** What it makes of a bare cited item; `moved` when it gives none. */
	bare?: BareItem
	/** Changes the declarations in the home file, whose uses are rewritten. Finds each by its place, not its address. */
	edit: (source: string) => string | Refusal
	/**
	 * The declarations whose words the edit itself changes without changing what they say, so that their valid seals are
	 * written again across the edit, as for the mentions rewritten before it.
	 */
	resealEdit?: (before: InstructionModel, after: InstructionModel) => SealPairs
}

/**
 * Makes a change to the declarations of a home file, and rewrites the uses of them there and in each other file that
 * opts in. It reads the result back, and refuses when an id would be repeated or invalid, or when any use would not name
 * the declaration it names now. Every command that changes a declaration goes through here. Writes nothing itself.
 */
export function changeDeclarations<File extends InstructionFileText, Refusal extends { status: string }>(
	text: string,
	home: InstructionHome,
	others: readonly File[],
	{ address, idPath, once = false, bare = 'moved', edit, resealEdit }: InstructionChange<File, Refusal>,
):
	| { status: 'rewritten'; text: string; others: InstructionFileText[]; resealed?: InstructionResealed[] }
	| InstructionChangeRefusal
	| Refusal {
	const source = normalizedText(text)
	const own: UseChange = { address: (use) => address(use), idPath: (use) => idPath(use), once, bare }
	const rewritten = rewriteUses(source, home.path, home, own)
	if ('status' in rewritten) return rewritten
	const mentioned = renewSeals(source, rewritten.text, home.path)
	const edited = edit(mentioned.text)
	if (typeof edited !== 'string') return edited
	const moved =
		resealEdit === undefined ? { text: edited, seals: [] } : renewSeals(mentioned.text, edited, home.path, resealEdit)
	const next = moved.text
	const after = parseInstructionFile(next, home.path)
	if (after === undefined) return { status: 'invalid-id' }
	for (const status of ['duplicate-id', 'invalid-id'] as const) {
		const count = (model: InstructionModel) => model.problems.filter(({ code }) => code === status).length
		if (count(after) > count(home.model)) return { status }
	}
	const wrong = wrongUse(
		{ text: source, model: home.model },
		{ text: next, model: after },
		home,
		after,
		own.idPath,
		rewritten.removed,
	)
	if (wrong !== undefined) return wrong
	const changed: InstructionFileText[] = []
	const resealed = resealedIn(next, home.path, [...mentioned.seals, ...moved.seals])
	for (const file of otherFiles(home, others)) {
		const before = normalizedText(file.text)
		const change: UseChange = { address: (use) => address(use, file), idPath: (use) => idPath(use, file), once, bare }
		const written = rewriteUses(before, file.path, home, change)
		if ('status' in written) return written
		const renewed = renewSeals(before, written.text, file.path)
		const [was, now] = [before, renewed.text].map((one) => parseInstructionFile(one, file.path) as InstructionModel)
		const broken = wrongUse(
			{ text: before, model: was as InstructionModel },
			{ text: renewed.text, model: now as InstructionModel },
			home,
			after,
			change.idPath,
			written.removed,
		)
		if (broken !== undefined) return broken
		if (renewed.text !== before) changed.push({ path: file.path, text: asWritten(file.text, renewed.text) })
		resealed.push(...resealedIn(renewed.text, file.path, renewed.seals))
	}
	return {
		status: 'rewritten',
		text: asWritten(text, next),
		others: changed,
		...(resealed.length === 0 ? {} : { resealed }),
	}
}

/** The first use in one file, but for the ones taken out, that does not name, after a change, the declaration it named before. */
function wrongUse(
	before: { text: string; model: InstructionModel },
	next: { text: string; model: InstructionModel },
	home: InstructionHome,
	after: InstructionModel,
	idPath: (use: InstructionUse) => string,
	removed: ReadonlySet<number>,
): InstructionBrokenEdge | { status: 'ambiguous'; paths: string[] } | undefined {
	const nameOf = (kind: string, path: string, key = '') => `${kind} ${path} ${key}`
	const [was, now] = [before.model, next.model]
	// A move changes the order of the uses, so they are matched by what they name.
	const named = usesOf(next.text, now, { ...home, model: after }).map((use) =>
		nameOf(use.kind, use.idPath, use.cite?.key),
	)
	for (const [index, use] of usesOf(before.text, was, home).entries()) {
		if (removed.has(index)) continue
		const expected = idPath(use)
		const at = named.indexOf(nameOf(use.kind, expected, use.cite?.key))
		if (at >= 0) {
			named.splice(at, 1)
			continue
		}
		const paths = [...now.edges, ...(now.mentions ?? [])].flatMap(({ id }) => {
			const match = id === undefined ? undefined : matchAddress(after, id)
			return match?.status === 'ambiguous' && match.paths.includes(expected) ? [match.paths] : []
		})[0]
		return paths === undefined
			? {
					status: 'broken-edge',
					path: was.path,
					target: use.edge.target,
					...(use.cite === undefined ? {} : { key: use.cite.key }),
				}
			: { status: 'ambiguous', paths }
	}
	return undefined
}

/** What an answer says of one file: no other files, and no override among them. */
type OneFile<Answer> =
	| Exclude<Answer, { others: unknown } | { status: 'broken-override' }>
	| Omit<Extract<Answer, { others: unknown }>, 'others'>

/** The answer for one file of an answer that also covers others. */
export function withoutOthers<Answer extends { status: string }>(answer: Answer): OneFile<Answer> {
	if (!('others' in answer)) return answer as OneFile<Answer>
	const { others: _others, ...own } = answer
	return own as OneFile<Answer>
}
