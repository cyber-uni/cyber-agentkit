/**
 * The value of a statement's `seal` (design D14): the fingerprint, then the tool keys it covers beside the statement's
 * state, qualifiers, and words, as in `4a857fc7 sdd.grade`. The language reads nothing into a covered key: it holds what is written.
 */

import { isPrefixedKey } from './annotations.js'
import { declarationOf } from './declaration-keys.js'
import { fingerprint } from './states.js'

/** A tool's key, the tool's id and the key apart. */
export type InstructionSealedKey = { tool: string; key: string }

/** The tool keys a statement holds, each `<tool>.<key>` with its items. */
export type HeldToolKeys = ReadonlyMap<string, readonly string[]>

/** Whether a name is one a seal can cover: a tool's `<tool>.<key>`, not one of the language's own. */
export const isToolKeyName = (name: string) => isPrefixedKey(name) && declarationOf(name) === undefined

/** The key names a seal's value writes after its fingerprint. */
export const sealedNames = (seal: string): string[] => seal.trim().split(/\s+/).slice(1)

/** A written name as a tool id and a key, parted at its first dot. */
export function sealedKey(name: string): InstructionSealedKey {
	const dot = name.indexOf('.')
	return dot < 0 ? { tool: name, key: '' } : { tool: name.slice(0, dot), key: name.slice(dot + 1) }
}

/** The name `sealedKey` parted. */
export const sealedName = ({ tool, key }: InstructionSealedKey) => (key === '' ? tool : `${tool}.${key}`)

/**
 * The text a seal covers: the statement's state, qualifiers, and words, then a line for each covered key, in name order, so that the
 * order of the names says nothing. A seal that names no key covers the words alone, as it did before keys could be named.
 */
export function sealedWords(words: string, names: readonly string[], held: HeldToolKeys): string {
	const lines = [...names].sort().flatMap((name) => {
		const items = held.get(name)
		return items === undefined ? [] : [`${name}: ${items.join(', ').replace(/\s+/g, ' ')}`]
	})
	return [words, ...lines].join('\n')
}

/** The value a seal of these words and keys holds, its names as given. */
export const sealValue = (words: string, names: readonly string[], held: HeldToolKeys): string =>
	[fingerprint(sealedWords(words, names, held)), ...names].join(' ')

/** The most keys left unnamed that are tried to find which one a seal covered. */
const tried = 8

/**
 * What about the covered keys broke a seal, when that can be told: a named key that is gone, or a key the seal covered
 * and no longer names. One fingerprint cannot tell a changed key from changed words, so those answer `undefined`.
 */
export function brokenKeys(
	seal: string,
	words: string,
	held: HeldToolKeys,
): { removed: string[] } | { unnamed: string[] } | undefined {
	const names = sealedNames(seal)
	const removed = names.filter((name) => !held.has(name))
	if (removed.length) return { removed }
	const [print] = seal.trim().split(/\s+/)
	const others = [...held.keys()].filter((name) => !names.includes(name)).slice(0, tried)
	for (let mask = 1; mask < 1 << others.length; mask++) {
		const unnamed = others.filter((_, at) => mask & (1 << at))
		if (fingerprint(sealedWords(words, [...names, ...unnamed], held)) === print) return { unnamed }
	}
	return undefined
}
