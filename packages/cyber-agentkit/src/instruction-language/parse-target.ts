import { parseFullAssetName } from '../assets/asset-name.js'
import { formatIdentifier, type InstructionIdentifier, parseIdentifier } from './identifier.js'
import { type InstructionAddress, parseAddress } from './section-address.js'

/**
 * A `depends` item as the grammar's `target`: a URL, a reference, an asset, or a path with an optional address. An
 * asset declares no ids, so an address after one makes it invalid (instruction-model/imports R9).
 */
export type InstructionTarget =
	| { kind: 'url' }
	| { kind: 'asset'; name: string; invalid?: true }
	| { kind: 'reference'; name: string; address?: InstructionAddress; invalid: boolean }
	| { kind: 'path'; file: string; address?: InstructionAddress; invalid: boolean }

/**
 * One declaration an item names, as a target of its own, and where the item writes it. `written` tells what stands
 * there: the whole target, one address of a group (`#{R1, R2}`), or a range of a group that takes it in (`#{R1..R4}`).
 */
export type InstructionTargetMember = {
	target: string
	start: number
	end: number
	written: 'target' | 'address' | 'range'
}

const assetPrefix = 'asset:'
const groupPattern = /^([^#{}]*#)\{([^{}]*)\}$/
/** More ids than one range names in any real file; past it, a range is a mistake such as `R1..R10000`. */
const longestRange = 1000

/** What follows the `#` of a short key for a URL: the name of a part of a page (instruction-model/imports R7). */
const urlAddressPattern = /^[A-Za-z][A-Za-z0-9._-]*$/

/** Whether a `depends` item is a URL, such as `https://example.com/a`: it is kept as written and never resolved. */
export function isUrl(target: string): boolean {
	return /^[a-z][a-z0-9+.-]*:\/\//i.test(target)
}

/** Why the name after `asset:` names no asset. */
export const noFullName = (name: string) =>
	`\`${name}\` is no full file name of an asset; give the full file name, with its extension`

/** Whether the text after the `#` of a short key for a URL is the name of a part of a page. */
export const isUrlAddress = (address: string) => urlAddressPattern.test(address)

/**
 * The targets one item names: the item itself, or, for a group, one per address and one per id of a range. `isUrlKey`
 * tells whether the name before the `#` is a short key for a URL, whose addresses have a form of their own.
 */
export function targetMembers(
	item: string,
	isUrlKey: (name: string) => boolean = () => false,
): InstructionTargetMember[] {
	const whole: InstructionTargetMember[] = [{ target: item, start: 0, end: item.length, written: 'target' }]
	const group = groupPattern.exec(item)
	if (group === null) return whole
	const [, head, inside] = group as unknown as [string, string, string]
	const isAddress = isUrlKey(head.slice(0, -1))
		? isUrlAddress
		: (address: string) => parseAddress(address) !== undefined
	const members: InstructionTargetMember[] = []
	let cursor = head.length + 1
	for (const part of inside.split(',')) {
		const text = part.trim()
		const start = cursor + part.length - part.trimStart().length
		cursor += part.length + 1
		const at = { start, end: start + text.length }
		if (text.includes('..')) {
			const ids = rangeIds(text)
			if (ids === undefined) return whole
			members.push(...ids.map((id) => ({ target: `${head}${id}`, ...at, written: 'range' as const })))
		} else if (!isAddress(text)) return whole
		else members.push({ target: `${head}${text}`, ...at, written: 'address' })
	}
	return members
}

/** `identifier` with its last number replaced, which is where the two ends of a range differ. */
function withLastNumber(identifier: InstructionIdentifier, value: string): InstructionIdentifier {
	return identifier.segments.length === 0
		? { ...identifier, number: value }
		: { ...identifier, segments: [...identifier.segments.slice(0, -1), value] }
}

/**
 * A group with each range that ends in a bare number, such as `#{UC1..3}`, written in full, `#{UC1..UC3}`; `undefined`
 * when there is none, or when the group written that way would still name nothing.
 */
export function fullRangeForm(item: string): string | undefined {
	const group = groupPattern.exec(item)
	if (group === null) return undefined
	const [, head, inside] = group as unknown as [string, string, string]
	const full = inside.split(',').map((part) => {
		const [first = '', last = '', ...more] = part.split('..')
		const from = parseIdentifier(first.trim())
		const to = last.trim()
		if (from === undefined || !/^\d+$/.test(to) || more.length > 0) return part
		return `${first}..${last.replace(to, formatIdentifier(withLastNumber(from, to)))}`
	})
	const written = `${head}{${full.join(',')}}`
	return written === item || targetMembers(written)[0]?.written === 'target' ? undefined : written
}

/** The Identifiers `R2..R5` takes in: its two ends differ only in their last number, which goes up. */
function rangeIds(range: string): string[] | undefined {
	const [first, last, more] = range.split('..').map((end) => parseIdentifier(end.trim()))
	if (first === undefined || last === undefined || more !== undefined || range.split('..').length > 2) return undefined
	const from = first.segments.at(-1) ?? first.number
	const to = last.segments.at(-1) ?? last.number
	const count = Number(to) - Number(from) + 1
	if (formatIdentifier(withLastNumber(first, to)) !== formatIdentifier(last) || count < 1 || count > longestRange)
		return undefined
	return Array.from({ length: count }, (_, index) =>
		formatIdentifier(withLastNumber(first, String(Number(from) + index).padStart(from.length, '0'))),
	)
}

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
	if (target.startsWith(assetPrefix)) return located(target, assetPrefix.length, true)
	return located(target, 0, false)
}

/** The grammar parts of what one member of an item writes, as offsets into the item: a range of a group has none. */
export function memberPartOffsets({ target, start, written }: InstructionTargetMember): InstructionTargetOffsets {
	if (written === 'target') return targetPartOffsets(target)
	if (written === 'range') return { names: [], slashes: [], idDots: [], idSegments: [] }
	const address = target.slice(target.indexOf('#') + 1)
	return { address: { start, end: start + address.length }, ...addressOffsets(address, start) }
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
		...(prefixed ? { prefix: { start: 0, end: nameAt } } : {}),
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

/** Reads one target. An item that is a group names several: see `targetMembers`. `invalid` is an empty reference name, an empty item, or an address the grammar rejects. */
export function parseTarget(target: string): InstructionTarget {
	if (isUrl(target)) return { kind: 'url' }
	if (target.startsWith(assetPrefix)) {
		const name = target.slice(assetPrefix.length)
		return parseFullAssetName(name) === undefined || name.includes('#')
			? { kind: 'asset', name, invalid: true }
			: { kind: 'asset', name }
	}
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
