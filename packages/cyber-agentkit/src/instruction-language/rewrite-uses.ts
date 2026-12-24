import { citationsOf, type InstructionCitation } from './cited-uses.js'
import { isIdentifier } from './identifier.js'
import type { InstructionHome } from './instruction-home.js'
import type { InstructionEdge, InstructionMention, InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import {
	type DependsPlace,
	dependsTargetRange,
	type InstructionUnlocatedEdge,
	parseInstructionTree,
} from './parse-instruction-tree.js'
import { pathFrom } from './resolve-edges.js'
import { matchAddress, splitNamespace } from './section-address.js'

/** A use of a declaration of the home file, the file whose declarations change: a `depends` edge or a mention of it. */
export type InstructionUse = {
	edge: InstructionEdge | InstructionMention
	/** The address as it is written. */
	address: string
	kind: 'section' | 'entry'
	/** The full id path of the declaration it names. */
	idPath: string
	/** Set on an item of a cited key, which is no edge and no mention. */
	cite?: Pick<InstructionCitation, 'key' | 'written' | 'place'>
}

/** One file a rewrite reads or answers. */
export type InstructionFileText = { path: string; text: string }

/** A replacement: the text that takes the place of `start` to `end`. */
export type Span = { start: number; end: number; text: string }

/** The text the parser reads: line breaks as `\n`, and no byte order mark. */
export function normalizedText(text: string): string {
	return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

/**
 * `next`, a rewrite of `normalizedText(original)`, with the byte order mark and the line breaks `original` has. In a file
 * that mixes line breaks a line keeps its own, and a new line takes the one most lines have.
 */
export function asWritten(original: string, next: string): string {
	const mark = original.startsWith('\uFEFF') ? '\uFEFF' : ''
	const written = [...original.slice(mark.length).matchAll(/([^\r\n]*)(\r\n|\r|\n)/g)].map(([, line, ending]) => ({
		line: line as string,
		ending: ending as string,
	}))
	const counts = new Map<string, number>()
	for (const { ending } of written) counts.set(ending, (counts.get(ending) ?? 0) + 1)
	const [usual = '\n'] = [...counts].sort((a, b) => b[1] - a[1]).map(([ending]) => ending)
	if (counts.size < 2) return `${mark}${usual === '\n' ? next : next.replace(/\n/g, usual)}`
	const lines = next.split('\n')
	const last = lines.pop() as string
	// The lines before and after the change keep their place; between them, a line is found by its text.
	const most = Math.min(lines.length, written.length)
	let head = 0
	while (head < most && lines[head] === written[head]?.line) head++
	let tail = 0
	while (tail < most - head && lines.at(-1 - tail) === written.at(-1 - tail)?.line) tail++
	const byText = new Map<string, string[]>()
	for (const { line, ending } of written.slice(head, written.length - tail))
		byText.set(line, [...(byText.get(line) ?? []), ending])
	const endingOf = (line: string, index: number) => {
		if (index < head || lines.length === written.length) return written[index]?.ending
		const fromEnd = lines.length - index
		return fromEnd <= tail ? written.at(-fromEnd)?.ending : byText.get(line)?.shift()
	}
	return `${mark}${lines.map((line, index) => `${line}${endingOf(line, index) ?? usual}`).join('')}${last}`
}

/** `source` with each span replaced. The spans do not overlap. */
export function replaceSpans(source: string, spans: readonly Span[]): string {
	return [...spans]
		.sort((a, b) => b.start - a.start)
		.reduce((next, span) => `${next.slice(0, span.start)}${span.text}${next.slice(span.end)}`, source)
}

/** Every use, in the file `model` was read from `source`, of a declaration of `home`: edges, mentions, cited items. */
export function usesOf(source: string, model: InstructionModel, home: InstructionHome): InstructionUse[] {
	const homeFile = home.fileOf(home.path)
	const names = home.otherNames(model.path)
	// A relative path is read from each name the file was given by, as `check` reads it there.
	const reaches = ({ path, parsed }: InstructionEdge) =>
		home.fileOf(path) === homeFile ||
		(parsed.kind === 'path' &&
			parsed.file !== '' &&
			names.some((name) => home.fileOf(pathFrom(name, parsed.file)) === homeFile))
	const used = (edge: InstructionEdge | InstructionMention): InstructionUse[] => {
		if (edge.id === undefined || edge.reference !== undefined || !reaches(edge)) return []
		const match = matchAddress(home.model, edge.id)
		if (match.status !== 'found') return []
		const declared = match.kind === 'section' ? home.model.sections[match.index] : home.model.entries?.[match.index]
		if (declared?.idPath === undefined) return []
		return [{ edge, address: edge.id, kind: match.kind, idPath: declared.idPath }]
	}
	return [
		...[...model.edges, ...(model.mentions ?? [])].flatMap(used),
		...citationsOf(source, model.path, home.cites).flatMap(({ edge, ...cite }) =>
			used(edge).map((use) => ({ ...use, cite })),
		),
	]
}

/** Whether an id path is the one of a declaration, or of something in it. */
export function under(path: string, ancestor: string): boolean {
	return path === ancestor || path.startsWith(`${ancestor}/`)
}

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

/** Where the address of a use writes the id of the declaration at `idPath`: its place among the ids of the address. */
export function writtenAt(use: InstructionUse, idPath: string): number | undefined {
	if (!under(use.idPath, idPath)) return undefined
	const depth = (path: string) => splitNamespace(path).rest.split('/').length
	const at = depth(idPath) - 1 - (depth(use.idPath) - depth(use.address))
	return at < 0 ? undefined : at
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
				: 'range' in use.edge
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
		const range = 'range' in use.edge ? use.edge.range : place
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

/** The named files other than `home` that opt in, each once. */
export function otherFiles<File extends InstructionFileText>(home: InstructionHome, others: readonly File[]): File[] {
	const seen = new Set([home.fileOf(home.path)])
	return others.filter((other) => {
		const file = home.fileOf(other.path)
		if (seen.has(file) || parseInstructionFile(other.text, other.path) === undefined) return false
		seen.add(file)
		return true
	})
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
	{ address, idPath, once = false, bare = 'moved', edit }: InstructionChange<File, Refusal>,
): { status: 'rewritten'; text: string; others: InstructionFileText[] } | InstructionChangeRefusal | Refusal {
	const source = normalizedText(text)
	const own: UseChange = { address: (use) => address(use), idPath: (use) => idPath(use), once, bare }
	const rewritten = rewriteUses(source, home.path, home, own)
	if ('status' in rewritten) return rewritten
	const next = edit(rewritten.text)
	if (typeof next !== 'string') return next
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
	for (const file of otherFiles(home, others)) {
		const before = normalizedText(file.text)
		const change: UseChange = { address: (use) => address(use, file), idPath: (use) => idPath(use, file), once, bare }
		const written = rewriteUses(before, file.path, home, change)
		if ('status' in written) return written
		const [was, now] = [before, written.text].map((one) => parseInstructionFile(one, file.path) as InstructionModel)
		const broken = wrongUse(
			{ text: before, model: was as InstructionModel },
			{ text: written.text, model: now as InstructionModel },
			home,
			after,
			change.idPath,
			written.removed,
		)
		if (broken !== undefined) return broken
		if (written.text !== before) changed.push({ path: file.path, text: asWritten(file.text, written.text) })
	}
	return { status: 'rewritten', text: asWritten(text, next), others: changed }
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

/** The answer for one file of an answer that also covers others. */
export function withoutOthers<Answer extends { status: string }>(
	answer: Answer,
): Exclude<Answer, { others: unknown }> | Omit<Extract<Answer, { others: unknown }>, 'others'> {
	if (!('others' in answer)) return answer as Exclude<Answer, { others: unknown }>
	const { others: _others, ...own } = answer
	return own as Omit<Extract<Answer, { others: unknown }>, 'others'>
}
