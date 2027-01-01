import {
	type InstructionEdge,
	type InstructionModel,
	parseTarget,
	resolveInstructionEdges,
} from 'cyber-agentkit/instruction-language'

/** What matching reads of a declared id. */
export type Addressable = {
	kind: 'section' | 'entry'
	idPath: string
	anchorPath?: string | undefined
	level?: number | undefined
}

/**
 * What each address names among the ids of one file; one that names nothing, or more than one id, is left out. Whether it
 * names one is the library's own answer, the one its check gives. The library does not say which, so that is worked out
 * here, and a public matcher of the library can replace this.
 */
export function matchAddresses<Id extends Addressable>(
	ids: readonly Id[],
	addresses: Iterable<string>,
): Map<string, Id> {
	const asked = [...new Set(addresses)]
	const edges = asked.map(
		(id): InstructionEdge => ({
			kind: 'edge',
			target: `#${id}`,
			parsed: parseTarget(`#${id}`),
			path: '',
			id,
			status: 'unchecked',
			line: 1,
		}),
	)
	const of = (kind: Addressable['kind']) => ids.filter((one) => one.kind === kind)
	const model = { path: '', sections: of('section'), entries: of('entry'), edges, problems: [] }
	const resolved = resolveInstructionEdges(model as unknown as InstructionModel).edges

	const byLastId = new Map<string, Id[]>()
	for (const one of ids)
		for (const last of new Set(pathsOf(one).map((path) => path.slice(path.lastIndexOf('/') + 1)))) {
			const held = byLastId.get(last)
			if (held) held.push(one)
			else byLastId.set(last, [one])
		}

	const found = new Map<string, Id>()
	for (const [index, address] of asked.entries()) {
		if (resolved[index]?.status !== 'resolved') continue
		const near = (byLastId.get(address.slice(address.lastIndexOf('/') + 1)) ?? []).filter((one) =>
			pathsOf(one).some((path) => path === address || path.endsWith(`/${address}`)),
		)
		// Of several, the library takes the one whose whole path it is, else the file's own over those plugins claim.
		const one =
			near.length === 1
				? near[0]
				: (near.find(({ idPath }) => idPath === address) ?? near.find(({ idPath }) => !namespace.test(idPath)))
		if (one) found.set(address, one)
	}
	return found
}

const namespace = /^[A-Za-z0-9_.-]+:/

const pathsOf = ({ idPath, anchorPath }: Addressable) => [
	idPath,
	idPath.replace(namespace, ''),
	...(anchorPath === undefined ? [] : [anchorPath]),
]

/** The shortest address that names each id; an id that no address names alone has none. */
export function shortestAddresses<Id extends Addressable>(ids: readonly Id[]): Map<Id, string> {
	const endings = (one: Id) =>
		[one.idPath, ...(one.anchorPath === undefined ? [] : [one.anchorPath])].flatMap((path) => {
			const parts = path.split('/')
			return parts.map((_, index) => parts.slice(parts.length - 1 - index).join('/'))
		})
	const named = matchAddresses(ids, ids.flatMap(endings))
	return new Map(
		ids.flatMap((one): [Id, string][] => {
			const address = endings(one).find((ending) => named.get(ending) === one)
			return address === undefined ? [] : [[one, address]]
		}),
	)
}
