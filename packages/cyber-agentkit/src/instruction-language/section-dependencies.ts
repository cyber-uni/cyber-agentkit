import type {
	InstructionEdge,
	InstructionEdgeReason,
	InstructionEdgeStatus,
	InstructionModel,
	InstructionRange,
} from './instruction-model.js'
import { sectionReach } from './parse-instruction-file.js'
import { matchAddress } from './section-address.js'

/**
 * What the sections of opted-in files depend on, and what depends on them, from their models alone. A file is named by
 * its path, a section by `<path>#<id path>`, a named reference by `reference <name>` and its section by
 * `reference <name>#<id path>`: the names `skill test` gives the inputs of a scope.
 */

/**
 * The model of another file by its path, or of a named reference by `ref:<name>`, with its edges resolved; undefined
 * when it is not there or does not opt in.
 */
export type DependencyLookup = (key: string) => InstructionModel | undefined

/** One edge a section declares, as written, and what it leads to when it resolves. */
export type SectionRead = {
	/** The item as written. */
	target: string
	/** What the short key it is written with stands for in the file, with its address; for a URL, the URL as declared. Absent when it is written with none. */
	standsFor?: string
	/** The part of a page it names through a short key for a URL, which is kept beside the URL. */
	address?: string
	line: number
	status: InstructionEdgeStatus
	reason?: InstructionEdgeReason
	/** The name of the file, section, entry, or reference it leads to; a URL leads to itself. Absent when it does not resolve. */
	leadsTo?: string
}

/** The dependency facts of one section with an id, or of the file's root: what no section with an id owns. */
export type SectionFacts = {
	/** `<path>#<id path>` for a section, the path for the file's root. */
	name: string
	/** The index in the model's `sections`; absent for the file's root. */
	section?: number
	/** The edges it declares, in its own text and in that of its subsections that have no id, in file order. */
	reads: SectionRead[]
	/** Everything its edges lead to, through other sections, entries, and files in turn, sorted; itself too when a cycle leads back. */
	reaches: string[]
	/** The sections, and file roots, whose own edges lead to it, sorted. */
	dependedOnBy: string[]
	/** The sections, and file roots, whose reach includes it, sorted: what a change to it would make stale. */
	stale: string[]
	/** Those of `stale` that reach only an entry of it, so go stale only when that entry changes; absent when none does. */
	staleByEntry?: string[]
}

const referencePrefix = 'ref:'
/** How a key reads as a name: a path as it is, a named reference as `reference <name>`. */
const labelOf = (key: string) =>
	key.startsWith(referencePrefix) ? `reference ${key.slice(referencePrefix.length)}` : key
const within = (range: InstructionRange, at: number) => at >= range.start && at < range.end

/** Whether reaching `node` reaches `name`: the same name, or a section under a reached section. */
export function covers(node: string, name: string): boolean {
	return node === name || (node.includes('#') && name.startsWith(`${node}/`))
}

/** A reached file, section, or entry; `holder` names the section, or file root, whose own text holds the entry. */
type Node = { name: string; key?: string; index?: number; entry?: number; holder?: string }
type Entry = { model: InstructionModel; name: string; section?: number; edges: InstructionEdge[] }

/** The section with an id whose own text holds the offset; undefined for the file's root. */
const ownerAt = (model: InstructionModel, at: number): number | undefined =>
	model.owned.sections.find((owned) => owned.ranges.some((range) => within(range, at)))?.section

/** The section with an id that owns the text an edge sits in; undefined for the file's root. */
const ownerOf = (model: InstructionModel, edge: InstructionEdge): number | undefined =>
	edge.section === undefined ? undefined : ownerAt(model, model.sections[edge.section]?.range.start ?? -1)

function entriesOf(model: InstructionModel): Entry[] {
	const file = labelOf(model.path)
	const root: Entry = { model, name: file, edges: [] }
	const sections = new Map<number, Entry>()
	model.sections.forEach((section, index) => {
		if (section.name !== undefined)
			sections.set(index, { model, name: `${file}#${section.name}`, section: index, edges: [] })
	})
	// An entry's edges are followed only through an edge to the entry, so they are no edge of its section (instruction-explain R40).
	for (const edge of model.edges.filter((item) => item.entry === undefined)) {
		const owner = ownerOf(model, edge)
		;(owner === undefined ? root : (sections.get(owner) ?? root)).edges.push(edge)
	}
	return [root, ...sections.values()]
}

/**
 * The facts of each section with an id of `model`, after the facts of its root. `files` are the models whose sections
 * count as depending on it, such as every opted-in file of the same skill; `model` counts whether listed or not.
 * `lookup` finds the files and named references an edge leads to. An edge that does not resolve, or is not checked,
 * leads nowhere and is still listed in `reads`. `aliases` are the other names `model`'s file goes by, such as
 * `reference <name>` for the file a named reference resolves from: an edge to that name counts as one to the file. It
 * is pure and reads no file.
 */
export function sectionDependencies(
	model: InstructionModel,
	files: readonly InstructionModel[],
	lookup: DependencyLookup,
	aliases: readonly string[] = [],
): SectionFacts[] {
	const modelOf = (from: InstructionModel, key: string) => (key === from.path ? from : lookup(key))
	const nodeOf = (from: InstructionModel, edge: InstructionEdge): Node | undefined => {
		if (edge.parsed.kind === 'url') return edge.status === 'unresolved' ? undefined : { name: edge.path }
		if (edge.status !== 'resolved') return undefined
		if (edge.parsed.kind === 'asset') return { name: `asset ${edge.parsed.name}` }
		const key = edge.reference === undefined ? edge.path : `${referencePrefix}${edge.reference}`
		if (edge.id === undefined) return { name: labelOf(key), key }
		const target = modelOf(from, key)
		const match = target ? matchAddress(target, edge.id) : undefined
		if (!target || match?.status !== 'found') return undefined
		if (match.kind === 'entry') {
			const entry = target.entries?.[match.index]
			const owner = ownerAt(target, entry?.range.start ?? -1)
			const holder = owner === undefined ? labelOf(key) : `${labelOf(key)}#${target.sections[owner]?.name}`
			return { name: `${labelOf(key)}#${entry?.name}`, key, entry: match.index, holder }
		}
		const section = target.sections[match.index]
		return { name: `${labelOf(key)}#${section?.name ?? section?.idPath}`, key, index: match.index }
	}
	// The edges a reached node leads on through: a section's whole subtree, an entry's own, or a file's root.
	const onward = (node: Node): { from: InstructionModel; edges: InstructionEdge[] } | undefined => {
		if (node.key === undefined) return undefined
		const from = node.key === model.path ? model : (files.find((file) => file.path === node.key) ?? lookup(node.key))
		if (!from) return undefined
		if (node.entry !== undefined) {
			const range = from.entries?.[node.entry]?.range
			const inEntry = (edge: InstructionEdge) =>
				range !== undefined && edge.entry !== undefined && within(range, from.entries?.[edge.entry]?.range.start ?? -1)
			return { from, edges: from.edges.filter(inEntry) }
		}
		if (node.index === undefined) return { from, edges: entriesOf(from)[0]?.edges ?? [] }
		if (!from.sections[node.index]) return { from, edges: [] }
		const reach = sectionReach(from.sections, node.index)
		return {
			from,
			edges: from.edges.filter(
				(edge) =>
					edge.entry === undefined &&
					edge.section !== undefined &&
					within(reach, from.sections[edge.section]?.range.start ?? -1),
			),
		}
	}
	const reachOf = (entry: Entry): Node[] => {
		const seen = new Map<string, Node>()
		const queue = entry.edges.map((edge) => ({ from: entry.model, edge }))
		while (queue.length) {
			const { from, edge } = queue.shift() as { from: InstructionModel; edge: InstructionEdge }
			const node = nodeOf(from, edge)
			if (!node || seen.has(node.name)) continue
			seen.set(node.name, node)
			const next = onward(node)
			if (next) queue.push(...next.edges.map((item) => ({ from: next.from, edge: item })))
		}
		return [...seen.values()]
	}

	const all = [model, ...files.filter((file) => file.path !== model.path)].flatMap(entriesOf)
	const facts = all.map((entry) => ({
		entry,
		direct: entry.edges.flatMap((edge) => nodeOf(entry.model, edge) ?? []),
		reaches: reachOf(entry),
	}))
	const sorted = (names: string[]) => [...new Set(names)].sort()
	const own = labelOf(model.path)
	// The names an entry of `model` goes by: its own, and the same under each alias of its file.
	const namesOf = (entry: Entry) => [entry.name, ...aliases.map((alias) => `${alias}${entry.name.slice(own.length)}`)]
	const leadsToWhole = (nodes: Node[], entry: Entry) =>
		nodes.some((node) => node.entry === undefined && namesOf(entry).some((name) => covers(node.name, name)))
	const leadsTo = (nodes: Node[], entry: Entry) =>
		leadsToWhole(nodes, entry) || nodes.some((node) => namesOf(entry).some((name) => node.holder === name))
	return facts
		.filter(({ entry }) => entry.model === model)
		.map(({ entry, reaches }) => {
			const stale = facts.filter((other) => other.entry !== entry && leadsTo(other.reaches, entry))
			const byEntry = stale.filter((other) => !leadsToWhole(other.reaches, entry))
			return {
				name: entry.name,
				...(entry.section === undefined ? {} : { section: entry.section }),
				reads: entry.edges.map((edge) => {
					const leadsTo = nodeOf(entry.model, edge)?.name
					return {
						target: edge.target,
						...(edge.standsFor === undefined ? {} : { standsFor: edge.standsFor }),
						...(edge.address === undefined ? {} : { address: edge.address }),
						line: edge.line,
						status: edge.status,
						...(edge.reason === undefined ? {} : { reason: edge.reason }),
						...(leadsTo === undefined ? {} : { leadsTo }),
					}
				}),
				reaches: sorted(reaches.map((node) => node.name)),
				dependedOnBy: sorted(
					facts
						.filter((other) => other.entry !== entry && leadsTo(other.direct, entry))
						.map((other) => other.entry.name),
				),
				stale: sorted(stale.map((other) => other.entry.name)),
				...(byEntry.length ? { staleByEntry: sorted(byEntry.map((other) => other.entry.name)) } : {}),
			}
		})
}
