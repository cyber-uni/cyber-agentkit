import { readFileSync, realpathSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { composedMetadata, composeOrder, type OrderedContribution } from './reference-compose.js'
import type { Contribution } from './reference-contribution.js'
import { renderComposed } from './reference-document.js'
import { readImplements } from './reference-interface.js'
import type { ReferenceLayer } from './reference-layers.js'
import { runsTheSame } from './reference-same-copy.js'

/** The interface a name implements, when exactly the plugins listed hold its interface document. */
export type InterfaceHolding = { id: string; holders: ReadonlyMap<string, Contribution> }

/** What load was told about who owns a name. */
export type Ownership = {
	/** The plugin that ships the loading skill. */
	skillPlugin?: string | undefined
	/** The loading skill's folder, as a command shows it. */
	skillFolder?: string | undefined
	/** The interfaces the name may implement: `<name>` itself, and the `many` one whose namespace holds it. */
	ifaces?: readonly InterfaceHolding[] | undefined
}

export function implementedId(contribution: Contribution): string | undefined {
	return readImplements(contribution.metadata).entry?.id
}

/** `value` as text that does not depend on the order its keys were written in. */
function stable(value: unknown): string {
	return JSON.stringify(value, (_, held) =>
		held && typeof held === 'object' && !Array.isArray(held)
			? Object.fromEntries(Object.entries(held).sort(([a], [b]) => a.localeCompare(b)))
			: held,
	)
}

/**
 * Everything a load would deliver from these contributions, bottom first: the text and the front matter.
 * Two orders that give the same answer differ in nothing a reader or a script can see.
 */
export function composedOutcome(order: readonly OrderedContribution[]): string {
	// Composing records each outcome on its entry, so each run gets entries of its own.
	const copies = order.map((item) => ({
		...item,
		contribution: { ...item.contribution, entry: { ...item.contribution.entry } },
	}))
	const { composed, applied, removedBy, used, whole, citations } = composeOrder(copies, () => () => {})
	const text = whole ? [whole.format, whole.body.trim()] : applied.length ? renderComposed(composed).trim() : null
	const shown = used.filter(({ entry }) => entry.outcome === 'used')
	return citations.restore(stable([text, composedMetadata(shown), Boolean(removedBy)]))
}

const alone = (contribution: Contribution): OrderedContribution => ({
	contribution,
	operation: contribution.merge ?? 'patch',
	from: 'default',
})

/** Whether a contribution changes nothing over another one: not its text, and not its front matter. */
export function changesNothing(contribution: Contribution, below: Contribution): boolean {
	return composedOutcome([alone(below), alone(contribution)]) === composedOutcome([alone(below)])
}

/**
 * The owner of a name: the plugin that ships the loading skill, when its own copy is no
 * implementation; for an implementation, the one plugin that holds the interface document, when every
 * plugin holding the name declares it, so no plugin takes a plain name over by shipping an interface;
 * else the loading skill's plugin. With none told, the one plugin every other holder builds on
 * (`reach`: what each holder's own `extends` brings in).
 */
export function ownerOf(
	{ skillPlugin, ifaces = [] }: Ownership,
	holders: ReadonlyMap<string, Contribution>,
	reach: ReadonlyMap<string, ReadonlySet<string>>,
	defaultContribution: Contribution | undefined,
): string | undefined {
	const own = skillPlugin === undefined ? undefined : holders.get(skillPlugin)
	if (own && implementedId(own) === undefined) return skillPlugin
	const declared = ifaces.find(({ id }) => [...holders.values()].every((held) => implementedId(held) === id))
	const [interfaceOwner, another] = declared ? [...declared.holders.keys()] : []
	if (interfaceOwner !== undefined && another === undefined) return interfaceOwner
	if (
		skillPlugin !== undefined &&
		(own || defaultContribution || ifaces.some((iface) => iface.holders.has(skillPlugin)))
	)
		return skillPlugin
	const names = [...holders.keys()]
	const [root, second] = names.filter((name) => !reach.get(name)?.size)
	if (root === undefined || second !== undefined) return undefined
	if (names.some((name) => name !== root && !reach.get(name)?.has(root))) return undefined
	// A standalone skill's default is its owner's text, unless the plugin at the root carries that same text.
	if (defaultContribution && !changesNothing(holders.get(root) as Contribution, defaultContribution)) return undefined
	return root
}

/**
 * Whether the owner locks the name: `locked: true` in its own copy, its skill's default, or its
 * interface document. No other plugin's `locked` is read.
 */
export function isLocked(
	owner: string | undefined,
	{ skillPlugin, ifaces = [] }: Ownership,
	holders: ReadonlyMap<string, Contribution>,
	defaultContribution: Contribution | undefined,
): boolean {
	const locks = (contribution: Contribution | undefined) => contribution?.metadata['locked'] === true
	// A standalone skill owns what only its default holds.
	if (owner === undefined) return skillPlugin === undefined && locks(defaultContribution)
	return (
		locks(holders.get(owner)) ||
		(owner === skillPlugin && locks(defaultContribution)) ||
		ifaces.some((iface) => locks(iface.holders.get(owner)))
	)
}

/** A folder as the file system names it, through any link. */
function canonical(path: string): string {
	try {
		return realpathSync(path)
	} catch {
		return path
	}
}

/** Whether a plugin layer is the `references/` of the plugin that ships the loading skill. */
export function isSkillsOwn(layer: ReferenceLayer, root: string | undefined): boolean {
	return root !== undefined && canonical(dirname(layer.dir)) === canonical(root)
}

export type NameHolders = {
	/** One contribution per plugin name. */
	holders: Map<string, Contribution>
	/** Each plugin name two plugins hold differently, with what answers it. */
	shared: string[]
	/** Why nothing answers: two plugins of one name differ, one locks the name, and nothing tells which is the owner. */
	ambiguous?: string
}

/** The text of the script a contribution names, which its front matter alone does not show. */
function scriptOf({ metadata, path }: Contribution): string | undefined {
	const script = metadata['check-script']
	if (typeof script !== 'string') return undefined
	try {
		return readFileSync(resolve(dirname(path), script.trim()), 'utf8')
	} catch {
		return undefined
	}
}

/**
 * Plugin names are unique only within a marketplace, so two plugins read here may share one. The plugin
 * that ships the loading skill is told by its folder, else the running plugin answers, else the first
 * one read. A second that differs is never read, and is reported.
 */
export function onePerPlugin(
	name: string,
	contributions: readonly Contribution[],
	layers: readonly ReferenceLayer[],
	{ skillPlugin, skillRoot }: { skillPlugin?: string | undefined; skillRoot?: string | undefined },
	defaultContribution: Contribution | undefined,
	display: (path: string) => string,
): NameHolders {
	const result: NameHolders = { holders: new Map(), shared: [] }
	const byPlugin = new Map<string, Contribution[]>()
	for (const contribution of contributions) {
		const plugin = contribution.layer.plugin as string
		byPlugin.set(plugin, [...(byPlugin.get(plugin) ?? []), contribution])
	}
	const locks = (contribution: Contribution | undefined) => contribution?.metadata['locked'] === true
	const says = (contribution: Contribution) =>
		stable([
			composedOutcome([alone(contribution)]),
			locks(contribution),
			contribution.merge,
			contribution.steps,
			scriptOf(contribution),
		])
	for (const [plugin, all] of byPlugin) {
		const skills = plugin === skillPlugin
		const told =
			skills && layers.some((layer) => layer.plugin === plugin && !layer.skipped && isSkillsOwn(layer, skillRoot))
		let chosen = told
			? all.find(({ layer }) => isSkillsOwn(layer, skillRoot))
			: (all.find(({ layer }) => layer.origin === 'host') ?? all[0])
		const trusted = told || chosen?.layer.origin === 'host'
		// The skill's locked default is its plugin's own text: a plugin of that name from another folder does not beat it.
		if (skills && !trusted && chosen && skillRoot && locks(defaultContribution)) {
			if (composedOutcome([alone(chosen)]) !== composedOutcome([alone(defaultContribution as Contribution)])) {
				chosen = undefined
			}
		}
		const base = chosen ?? defaultContribution
		const others = all.filter((contribution) => contribution !== chosen)
		for (const other of others) {
			const from = chosen ? `plugin ${plugin} answers from ${display(chosen.path)}` : `not the skill's own ${plugin}`
			other.entry.outcome = `not read (${from})`
		}
		if (chosen) result.holders.set(plugin, chosen)
		// A script that runs from a plugin nothing told may import what this comparison did not see.
		const untold = trusted ? undefined : chosen
		const differing = others.filter(
			(other) =>
				!base ||
				says(other) !== says(base) ||
				(untold !== undefined && !runsTheSame(untold, untold.layer.dir, other.layer.dir)),
		)
		if (!differing.length) continue
		const paths = differing.map(({ path }) => display(path)).join(', ')
		if (!trusted && chosen && [chosen, ...differing].some(locks)) {
			result.ambiguous = `two plugins are named ${plugin} and hold "${name}" differently, one of them locks it, and nothing tells which is the owner: ${display(chosen.path)}, ${paths}`
			continue
		}
		const answers = chosen ? `${display(chosen.path)} answers` : "the skill's own answers"
		result.shared.push(
			`two plugins are named ${plugin} and hold "${name}" differently: ${answers}, and ${paths} is not read`,
		)
	}
	return result
}
