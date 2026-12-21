import { isUrl } from './resolve-edges.js'
import { type InstructionAddress, parseAddress } from './section-address.js'

/** A `depends` item as the grammar's `target`: a URL, a reference, or a path with an optional address. */
export type InstructionTarget =
	| { kind: 'url' }
	| { kind: 'reference'; name: string; address?: InstructionAddress; invalid: boolean }
	| { kind: 'path'; file: string; address?: InstructionAddress; invalid: boolean }

/** Offsets of one target's grammar parts inside the item text. */
export type InstructionTargetOffsets = {
	prefix?: { start: number; end: number }
	name?: { start: number; end: number }
	hash?: { start: number; end: number }
	address?: { start: number; end: number }
	namespace?: { start: number; end: number }
	namespaceColon?: { start: number; end: number }
	names: { start: number; end: number }[]
	slashes: { start: number; end: number }[]
	id?: { start: number; end: number }
	idDots: { start: number; end: number }[]
	idSegments: { start: number; end: number }[]
}

/** The grammar parts of one `depends` item, as offsets into that item. A URL has none. */
export function targetPartOffsets(target: string): InstructionTargetOffsets {
	if (isUrl(target)) return { names: [], slashes: [], idDots: [], idSegments: [] }
	if (target.startsWith('ref:')) return located(target, 4, true)
	return located(target, 0, false)
}

function located(target: string, nameAt: number, prefixed: boolean): InstructionTargetOffsets {
	const rest = target.slice(nameAt)
	const hash = rest.indexOf('#')
	const nameEnd = hash < 0 ? target.length : nameAt + hash
	const addressAt = hash < 0 ? undefined : nameAt + hash + 1
	const address = addressAt === undefined ? undefined : target.slice(addressAt)
	const addressParts =
		addressAt === undefined || address === undefined || address.length === 0
			? { names: [], slashes: [], idDots: [], idSegments: [] }
			: { address: { start: addressAt, end: target.length }, ...addressOffsets(address, addressAt) }
	return {
		...(prefixed ? { prefix: { start: 0, end: 4 } } : {}),
		...(nameEnd > nameAt ? { name: { start: nameAt, end: nameEnd } } : {}),
		...(hash < 0 ? {} : { hash: { start: nameAt + hash, end: nameAt + hash + 1 } }),
		...addressParts,
	}
}

function addressOffsets(
	address: string,
	base: number,
): Pick<
	InstructionTargetOffsets,
	'namespace' | 'namespaceColon' | 'names' | 'slashes' | 'id' | 'idDots' | 'idSegments'
> {
	const parsed = parseAddress(address)
	if (parsed === undefined) return { names: [], slashes: [], idDots: [], idSegments: [] }
	let cursor = base
	const namespace =
		parsed.namespace === undefined ? undefined : { start: cursor, end: (cursor += parsed.namespace.length) }
	const namespaceColon = namespace === undefined ? undefined : { start: cursor, end: (cursor += 1) }
	const names = parsed.names.map((name) => {
		const span = { start: cursor, end: cursor + name.length }
		cursor += name.length + 1
		return span
	})
	const slashes = names.map((span) => ({ start: span.end, end: span.end + 1 }))
	const id = { start: cursor, end: cursor + parsed.id.length }
	const idSegments: { start: number; end: number }[] = []
	const idDots: { start: number; end: number }[] = []
	let at = cursor
	for (const [index, segment] of parsed.entryId.segments.entries()) {
		if (index > 0) {
			idDots.push({ start: at, end: at + 1 })
			at += 1
		}
		idSegments.push({ start: at, end: at + segment.length })
		at += segment.length
	}
	return {
		...(namespace === undefined ? {} : { namespace }),
		...(namespaceColon === undefined ? {} : { namespaceColon }),
		names,
		slashes,
		id,
		idDots,
		idSegments,
	}
}

/** Reads one `depends` item. `invalid` is an empty reference name, an empty item, or an address the grammar rejects. */
export function parseTarget(target: string): InstructionTarget {
	if (isUrl(target)) return { kind: 'url' }
	if (target.startsWith('ref:')) {
		const rest = target.slice('ref:'.length)
		const hash = rest.indexOf('#')
		const name = hash < 0 ? rest : rest.slice(0, hash)
		const address = hash < 0 ? undefined : parseAddress(rest.slice(hash + 1))
		const invalid = name === '' || (hash >= 0 && address === undefined)
		return { kind: 'reference', name, ...(address === undefined ? {} : { address }), invalid }
	}
	const hash = target.indexOf('#')
	const file = hash < 0 ? target : target.slice(0, hash)
	const address = hash < 0 ? undefined : parseAddress(target.slice(hash + 1))
	const invalid = target === '' || (hash >= 0 && address === undefined)
	return { kind: 'path', file, ...(address === undefined ? {} : { address }), invalid }
}
