import type { Contribution } from './reference-contribution.js'
import { readImplements } from './reference-interface.js'

/** The interface a name implements, when exactly the plugins listed hold its interface document. */
export type InterfaceHolding = { id: string; holders: ReadonlyMap<string, Contribution> }

/** What load was told about who owns a name. */
export type Ownership = {
	/** The plugin that ships the loading skill. */
	skillPlugin?: string | undefined
	/** The loading skill's folder, as a command shows it. */
	skillFolder?: string | undefined
	iface?: InterfaceHolding | undefined
}

export function implementedId(contribution: Contribution): string | undefined {
	return readImplements(contribution.metadata).entry?.id
}

/** Whether a contribution says what another one says: it changes nothing over it. */
export function sameText(contribution: Contribution, below: Contribution): boolean {
	return (
		contribution.merge !== 'combine' &&
		contribution.merge !== 'remove' &&
		contribution.body.trim() === below.body.trim()
	)
}

/**
 * The owner of a name: the plugin that ships the loading skill, when its own copy is no
 * implementation; for an implementation, the one plugin that holds the interface document, when every
 * plugin holding the name declares it, so no plugin takes a plain name over by shipping an interface;
 * else the loading skill's plugin. With none told, the one plugin every other holder builds on
 * (`reach`: what each holder's own `extends` brings in).
 */
export function ownerOf(
	{ skillPlugin, iface }: Ownership,
	holders: ReadonlyMap<string, Contribution>,
	reach: ReadonlyMap<string, ReadonlySet<string>>,
	defaultContribution: Contribution | undefined,
): string | undefined {
	const own = skillPlugin === undefined ? undefined : holders.get(skillPlugin)
	if (own && implementedId(own) === undefined) return skillPlugin
	const declared = iface && [...holders.values()].every((held) => implementedId(held) === iface.id)
	const [interfaceOwner, another] = declared ? [...iface.holders.keys()] : []
	if (interfaceOwner !== undefined && another === undefined) return interfaceOwner
	if (skillPlugin !== undefined && (own || defaultContribution || iface?.holders.has(skillPlugin))) return skillPlugin
	const names = [...holders.keys()]
	const [root, second] = names.filter((name) => !reach.get(name)?.size)
	if (root === undefined || second !== undefined) return undefined
	if (names.some((name) => name !== root && !reach.get(name)?.has(root))) return undefined
	// A standalone skill's default is its owner's text, unless the plugin at the root carries that same text.
	if (defaultContribution && !sameText(holders.get(root) as Contribution, defaultContribution)) return undefined
	return root
}

/**
 * Whether the owner locks the name: `locked: true` in its own copy, its skill's default, or its
 * interface document. No other plugin's `locked` is read.
 */
export function isLocked(
	owner: string | undefined,
	{ skillPlugin, iface }: Ownership,
	holders: ReadonlyMap<string, Contribution>,
	defaultContribution: Contribution | undefined,
): boolean {
	const locks = (contribution: Contribution | undefined) => contribution?.metadata['locked'] === true
	// A standalone skill owns what only its default holds.
	if (owner === undefined) return skillPlugin === undefined && locks(defaultContribution)
	return (
		locks(holders.get(owner)) ||
		(owner === skillPlugin && locks(defaultContribution)) ||
		locks(iface?.holders.get(owner))
	)
}
