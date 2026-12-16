import type {
	InstructionEdge,
	InstructionEdgeReason,
	InstructionEdgeStatus,
	InstructionModel,
	InstructionRange,
} from './instruction-model.js'
import { isUrl } from './resolve-edges.js'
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
	line: number
	status: InstructionEdgeStatus
	reason?: InstructionEdgeReason
	/** The name of the file, section, or reference it leads to; a URL leads to itself. Absent when it does not resolve. */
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
	/** Everything its edges lead to, through other sections and files in turn, sorted; itself too when a cycle leads back. */
	reaches: string[]
	/** The sections, and file roots, whose own edges lead to it, sorted. */
	dependedOnBy: string[]
	/** The sections, and file roots, whose reach includes it, sorted: what a change to it would make stale. */
	stale: string[]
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

type Node = { name: string; key?: string; index?: number; entry?: true }
type Entry = { model: InstructionModel; name: string; section?: number; edges: InstructionEdge[] }

/** The section with an id that owns the text an edge sits in; undefined for the file's root. */
function ownerOf(model: InstructionModel, edge: InstructionEdge): number | undefined {
	if (edge.section === undefined) return undefined
	const at = model.sections[edge.section]?.range.start ?? -1
	return model.owned.sections.find((owned) => owned.ranges.some((range) => within(range, at)))?.section
}

function entriesOf(model: InstructionModel): Entry[] {
	const file = labelOf(model.path)
	const root: Entry = { model, name: file, edges: [] }
	const sections = new Map<number, Entry>()
	model.sections.forEach((section, index) => {
		if (section.idPath !== undefined)
			sections.set(index, { model, name: `${file}#${section.idPath}`, section: index, edges: [] })
	})
	// An entry's edges are in the model and the check, and not here (instruction-model N5).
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
		if (isUrl(edge.target)) return { name: edge.target }
		if (edge.status !== 'resolved') return undefined
		const key = edge.reference === undefined ? edge.path : `${referencePrefix}${edge.reference}`
		if (edge.id === undefined) return { name: labelOf(key), key }
		const target = modelOf(from, key)
		const match = target ? matchAddress(target, edge.id) : undefined
		if (!target || match?.status !== 'found') return undefined
		// An edge to an entry is resolved and named, and adds no reach of its own (instruction-explain R40).
		if (match.kind === 'entry') return { name: `${labelOf(key)}#${target.entries?.[match.index]?.idPath}`, entry: true }
		return { name: `${labelOf(key)}#${target.sections[match.index]?.idPath}`, key, index: match.index }
	}
	// The edges a reached node leads on through: a section's whole subtree, or a file's root.
	const onward = (node: Node): { from: InstructionModel; edges: InstructionEdge[] } | undefined => {
		if (node.key === undefined) return undefined
		const from = node.key === model.path ? model : (files.find((file) => file.path === node.key) ?? lookup(node.key))
		if (!from) return undefined
		if (node.index === undefined) return { from, edges: entriesOf(from)[0]?.edges ?? [] }
		const reach = from.owned.sections.find((owned) => owned.section === node.index)?.reach
		if (!reach) return { from, edges: [] }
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
	const reachOf = (entry: Entry): string[] => {
		const seen = new Set<string>()
		const queue = entry.edges.map((edge) => ({ from: entry.model, edge }))
		while (queue.length) {
			const { from, edge } = queue.shift() as { from: InstructionModel; edge: InstructionEdge }
			const node = nodeOf(from, edge)
			if (!node || node.entry || seen.has(node.name)) continue
			seen.add(node.name)
			const next = onward(node)
			if (next) queue.push(...next.edges.map((item) => ({ from: next.from, edge: item })))
		}
		return [...seen].sort()
	}

	const all = [model, ...files.filter((file) => file.path !== model.path)].flatMap(entriesOf)
	const facts = all.map((entry) => ({
		entry,
		direct: entry.edges.flatMap((edge) => {
			const node = nodeOf(entry.model, edge)
			return node && !node.entry ? node.name : []
		}),
		reaches: reachOf(entry),
	}))
	const sorted = (names: string[]) => [...new Set(names)].sort()
	const own = labelOf(model.path)
	// The names an entry of `model` goes by: its own, and the same under each alias of its file.
	const namesOf = (entry: Entry) => [entry.name, ...aliases.map((alias) => `${alias}${entry.name.slice(own.length)}`)]
	const leadsTo = (nodes: string[], entry: Entry) =>
		nodes.some((node) => namesOf(entry).some((name) => covers(node, name)))
	return facts
		.filter(({ entry }) => entry.model === model)
		.map(({ entry, reaches }) => ({
			name: entry.name,
			...(entry.section === undefined ? {} : { section: entry.section }),
			reads: entry.edges.map((edge) => {
				const leadsTo = nodeOf(entry.model, edge)?.name
				return {
					target: edge.target,
					line: edge.line,
					status: edge.status,
					...(edge.reason === undefined ? {} : { reason: edge.reason }),
					...(leadsTo === undefined ? {} : { leadsTo }),
				}
			}),
			reaches,
			dependedOnBy: sorted(
				facts.filter((other) => other.entry !== entry && leadsTo(other.direct, entry)).map((other) => other.entry.name),
			),
			stale: sorted(
				facts
					.filter((other) => other.entry !== entry && leadsTo(other.reaches, entry))
					.map((other) => other.entry.name),
			),
		}))
}
