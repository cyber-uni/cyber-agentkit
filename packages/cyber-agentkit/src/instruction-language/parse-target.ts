import { isUrl } from './resolve-edges.js'
import { type InstructionAddress, parseAddress } from './section-address.js'

/** A `depends` item as the grammar's `target`: a URL, a reference, or a path with an optional address. */
export type InstructionTarget =
	| { kind: 'url' }
	| { kind: 'reference'; name: string; address?: InstructionAddress; invalid: boolean }
	| { kind: 'path'; file: string; address?: InstructionAddress; invalid: boolean }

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
