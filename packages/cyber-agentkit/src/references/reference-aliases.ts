import { isRecord } from '../plugins/json-file.js'
import type { ReferenceWarning, WarnFn } from './reference-codes.js'
import { type Contribution, layerNames, readContribution } from './reference-contribution.js'
import { interfaceIdOf, interfaceSuffix } from './reference-interface.js'
import type { ReferenceLayer, ReferenceLayers } from './reference-layers.js'
import { parseReferenceName, type ReferenceName } from './reference-name.js'
import type { ProjectFolderCache } from './reference-projects.js'
import type { ReferenceTraceLayer } from './resolve-reference.js'

/** The owner's contribution of a name that lists an older name in `aliases` (R96): a plugin's or a default's. */
export type AliasOwner = {
	/** The new name. */
	name: string
	tier: 'plugin' | 'default'
	plugin?: string
	skill?: string
	/** The file listing the alias: the contribution, or a non-Markdown name's metadata file. */
	path: string
}

/**
 * Every `aliases` the owners of names list (R96, R98), read once per set of layers. An interface
 * document's aliases are its older interface ids, kept apart in `interfaces` for `implements`, and
 * the older names of the document they give (R128), indexed like any other alias.
 */
export type AliasIndex = {
	/** Each older name, with the owners of the new names listing it. */
	byAlias: ReadonlyMap<string, readonly AliasOwner[]>
	/** Each new name, with the older names its owners list. */
	byName: ReadonlyMap<string, readonly string[]>
	/** The names a plugin's or a default's contribution holds as its own, each with who holds it. */
	owned: ReadonlyMap<string, readonly string[]>
	/** Each new name, with the warnings about an invalid alias its owners list (`alias-invalid`). */
	warnings: ReadonlyMap<string, readonly ReferenceWarning[]>
	/** Each interface id whose document lists older ids, with those ids and the owners listing them. */
	interfaces: ReadonlyMap<string, readonly { alias: string; owner: AliasOwner }[]>
	/**
	 * Each qualified older name `<old plugin>/<name>` another plugin's or a default's contribution lists:
	 * a name that moved from the old plugin to the owner (R154). Kept apart from `byAlias`, as the
	 * bare older name is not renamed by the move.
	 */
	moved: ReadonlyMap<string, readonly AliasOwner[]>
	/** Each `<plugin>/<name>` a plugin's contribution holds as its own. */
	held: ReadonlySet<string>
}

type Source = ReferenceLayers | readonly ReferenceLayer[]

/** A name a plugin's or a default's layer holds, as the index needs it. */
type OwnedName = { owner: AliasOwner; metadata: Record<string, unknown> }

const cache = new WeakMap<ReferenceLayers, AliasIndex>()

/**
 * What each plugin's and default's layer holds, kept for the run, so that the layers `withDefault` makes for each skill do
 * not read every plugin again. A run is known by its `projects` cache: a set of layers made from another shares it, and a
 * command that reads again after it writes replaces it.
 */
const ownedInRun = new WeakMap<ProjectFolderCache, Map<string, readonly OwnedName[]>>()

const quiet = () => () => {}

function ownerLabel(owner: Pick<AliasOwner, 'tier' | 'plugin' | 'skill'>): string {
	return owner.tier === 'plugin' ? `plugin ${owner.plugin}` : `default of ${owner.skill}`
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
	const list = map.get(key)
	if (list) list.push(value)
	else map.set(key, [value])
}

/** The `aliases` a contribution lists, as written: one name, or a list of them. */
function listed(value: unknown): unknown[] {
	if (value === undefined || value === null) return []
	return Array.isArray(value) ? value : [value]
}

function readOwned(layer: ReferenceLayer, tier: AliasOwner['tier']): OwnedName[] {
	return layerNames(layer).flatMap((name) => {
		const entry: ReferenceTraceLayer = { tier, path: layer.dir, outcome: '' }
		const read = readContribution(layer, name, entry, { display: (path) => path, without: undefined, warnAt: quiet })
		if (!read) return []
		const owner: AliasOwner = { name, tier, path: aliasFile(read) }
		if (layer.plugin !== undefined) owner.plugin = layer.plugin
		if (layer.skill !== undefined) owner.skill = layer.skill
		return [{ owner, metadata: read.metadata }]
	})
}

/** The names a layer holds, read once per run when the layers belong to one. */
function ownedNames(layer: ReferenceLayer, tier: AliasOwner['tier'], run: ProjectFolderCache | undefined) {
	if (!run) return readOwned(layer, tier)
	const known = ownedInRun.get(run) ?? new Map<string, readonly OwnedName[]>()
	ownedInRun.set(run, known)
	const key = JSON.stringify([tier, layer.dir, layer.plugin, layer.skill])
	const names = known.get(key) ?? readOwned(layer, tier)
	known.set(key, names)
	return names
}

/**
 * Reads the aliases every plugin and default lists. Only an owner renames a name, so the tier
 * folders are never read here. A set of layers a command built is read once, and each layer it shares with another set
 * of the same run too; a plain list of layers, which a caller may change between calls, is read each time.
 */
export function aliasIndex(source: Source): AliasIndex {
	const keyed = Array.isArray(source) ? undefined : (source as ReferenceLayers)
	const hit = keyed && cache.get(keyed)
	if (hit) return hit
	const layers = Array.isArray(source) ? (source as readonly ReferenceLayer[]) : (source as ReferenceLayers).layers
	const byAlias = new Map<string, AliasOwner[]>()
	const byName = new Map<string, string[]>()
	const owned = new Map<string, string[]>()
	const warnings = new Map<string, ReferenceWarning[]>()
	const interfaces = new Map<string, { alias: string; owner: AliasOwner }[]>()
	const moved = new Map<string, AliasOwner[]>()
	const held = new Set<string>()
	for (const layer of layers) {
		if ((layer.tier !== 'plugin' && layer.tier !== 'default') || layer.skipped) continue
		for (const { owner, metadata } of ownedNames(layer, layer.tier, keyed?.projects)) {
			const { name } = owner
			push(owned, name, ownerLabel(owner))
			if (layer.plugin !== undefined) held.add(`${layer.plugin}/${name}`)
			const id = interfaceIdOf(name)
			for (const value of listed(metadata['aliases'])) {
				const alias = typeof value === 'string' ? value.trim() : undefined
				const parsed = alias === undefined ? undefined : parseReferenceName(alias)
				// A qualified alias names the plugin a name moved from (R154): never the owner's own plugin, nor on an interface document.
				if (
					parsed &&
					!parsed.invalid &&
					parsed.plugin !== undefined &&
					parsed.plugin !== layer.plugin &&
					id === undefined
				) {
					push(moved, `${parsed.plugin}/${parsed.name}`, owner)
					continue
				}
				if (alias === undefined || !parsed || parsed.invalid || parsed.plugin !== undefined || alias === (id ?? name)) {
					push(warnings, name, {
						code: 'alias-invalid',
						message: `${ownerLabel(owner)}: the alias ${JSON.stringify(value)} is not a reference name of its own; it is ignored`,
					})
					continue
				}
				if (id !== undefined) push(interfaces, id, { alias, owner })
				for (const older of id === undefined ? [alias] : documentNames(alias, metadata)) {
					push(byAlias, older, owner)
					const known = byName.get(name) ?? []
					if (!known.includes(older)) byName.set(name, [...known, older])
				}
			}
		}
	}
	const index: AliasIndex = { byAlias, byName, owned, warnings, interfaces, moved, held }
	if (keyed) cache.set(keyed, index)
	return index
}

/**
 * The older names of an interface document that lists `alias` (R128): `<old id>.interface` always,
 * and `<old id>` itself when the interface is `many`, as no implementation of one is named `<old id>`.
 * For a `one` interface, `<old id>` is the implementation's older name (R96).
 */
function documentNames(alias: string, metadata: Record<string, unknown>): string[] {
	const block = metadata['interface']
	const many = isRecord(block) && block['cardinality'] === 'many'
	return many ? [alias, `${alias}${interfaceSuffix}`] : [`${alias}${interfaceSuffix}`]
}

function aliasFile(read: Contribution): string {
	return read.entry.frontmatter && read.whole ? read.path.replace(/\.[^./]+$/, '.meta.md') : read.path
}

/** How a requested name reads once its aliases are followed. */
export type AliasResolution =
	/** Not an older name: it resolves as itself. */
	| { kind: 'own' }
	/** An older name: it resolves as `ref`, the name listing it. */
	| { kind: 'renamed'; ref: ReferenceName; alias: string }
	/** Two names list it: each is an option. */
	| { kind: 'ambiguous'; names: string[]; message: string }

/**
 * The pre-pass before a name's layers are read (R96, R98): an older name resolves as the name
 * listing it, a qualified `<plugin>/<older name>` as that plugin's new name. A name a plugin or a
 * default holds as its own is never read as an alias, and an alias two names list is ambiguous.
 * Aliases are not followed transitively.
 */
export function resolveAlias(ref: ReferenceName, index: AliasIndex, warn: WarnFn): AliasResolution {
	if (ref.invalid) return { kind: 'own' }
	const owners = (index.byAlias.get(ref.name) ?? []).filter(
		(owner) => ref.plugin === undefined || owner.plugin === ref.plugin,
	)
	if (!owners.length) return resolveMove(ref, index, warn)
	const holders = index.owned.get(ref.name)
	if (holders) {
		warn('alias-not-used', notUsedMessage(ref.name, holders, owners))
		return { kind: 'own' }
	}
	const names = [...new Set(owners.map(({ name }) => name))].sort((a, b) => a.localeCompare(b))
	if (names.length > 1) {
		const options = ref.plugin === undefined ? names : names.map((name) => `${ref.plugin}/${name}`)
		return {
			kind: 'ambiguous',
			names: options,
			message: `"${ref.name}" is an older name of ${names.join(' and ')}; load one of them by its own name`,
		}
	}
	const name = names[0] as string
	warn('reference-renamed', `"${ref.raw}" is renamed "${name}"; load "${name}" instead`)
	const renamed: ReferenceName = { raw: ref.raw, name }
	if (ref.plugin !== undefined) renamed.plugin = ref.plugin
	return { kind: 'renamed', ref: renamed, alias: ref.name }
}

/**
 * A qualified `<old plugin>/<name>` another plugin or a default lists as an alias, a name that moved
 * (R154): it resolves as the owner's name, pinned to the owner's plugin, unless the old plugin still
 * holds the name. Two owners listing it make it ambiguous.
 */
function resolveMove(ref: ReferenceName, index: AliasIndex, warn: WarnFn): AliasResolution {
	if (ref.plugin === undefined) return { kind: 'own' }
	const key = `${ref.plugin}/${ref.name}`
	const owners = index.moved.get(key) ?? []
	if (!owners.length) return { kind: 'own' }
	if (index.held.has(key)) {
		warn('alias-not-used', notUsedMessage(key, [`plugin ${ref.plugin}`], owners))
		return { kind: 'own' }
	}
	const pins = [...new Set(owners.map(movedPin))].sort((a, b) => a.localeCompare(b))
	if (pins.length > 1) {
		return {
			kind: 'ambiguous',
			names: pins,
			message: `"${key}" moved to ${pins.join(' and ')}; load one of them by its own name`,
		}
	}
	const owner = owners[0] as AliasOwner
	const pin = pins[0] as string
	warn('reference-renamed', `"${ref.raw}" moved to "${pin}"; load "${pin}" instead`)
	const renamed: ReferenceName = { raw: ref.raw, name: owner.name }
	if (owner.plugin !== undefined) renamed.plugin = owner.plugin
	return { kind: 'renamed', ref: renamed, alias: key }
}

/** The name a moved name is loaded by now: `<plugin>/<name>`, or the bare name for a default. */
export function movedPin(owner: Pick<AliasOwner, 'name' | 'plugin'>): string {
	return owner.plugin === undefined ? owner.name : `${owner.plugin}/${owner.name}`
}

/**
 * Where a step `<plugin>/<name>` of an `extends` now points, when that plugin holds no such name and
 * another plugin or a default lists it as a qualified alias (R154): the one owner, or `undefined`.
 */
export function movedOwner(plugin: string, name: string, index: AliasIndex): AliasOwner | undefined {
	const key = `${plugin}/${name}`
	if (index.held.has(key)) return undefined
	const owners = index.moved.get(key) ?? []
	return new Set(owners.map(movedPin)).size === 1 ? owners[0] : undefined
}

function notUsedMessage(alias: string, holders: readonly string[], owners: readonly AliasOwner[]): string {
	const listing = [...new Set(owners.map((owner) => `${ownerLabel(owner)}'s "${owner.name}"`))].join(' and ')
	return `the alias "${alias}" that ${listing} lists is not used: ${holders.join(' and ')} ${holders.length > 1 ? 'hold' : 'holds'} "${alias}" as its own name`
}

/**
 * The older names a file filed under applies as `name` (R97): each alias its owners list that no
 * plugin or default holds as its own and no other name lists. Resolving `name` raises the warnings
 * about its aliases: one not used (R98), and one that is invalid (R96).
 */
export function olderNames(name: string, index: AliasIndex, warn: WarnFn): string[] {
	for (const warning of index.warnings.get(name) ?? []) warn(warning.code, warning.message)
	const usable: string[] = []
	for (const alias of index.byName.get(name) ?? []) {
		const owners = index.byAlias.get(alias) ?? []
		const holders = index.owned.get(alias)
		if (holders) {
			warn('alias-not-used', notUsedMessage(alias, holders, owners))
			continue
		}
		if (new Set(owners.map((owner) => owner.name)).size > 1) continue
		usable.push(alias)
	}
	return usable
}

/** The name a listed name shows as: an older name a single name lists shows as that name (R98). */
export function shownName(name: string, index: AliasIndex): string {
	if (index.owned.has(name)) return name
	const names = new Set((index.byAlias.get(name) ?? []).map((owner) => owner.name))
	return names.size === 1 ? ([...names][0] as string) : name
}

/**
 * `aliases` on a contribution other than an owner's (a managed, `local`, `repo`, or `user` one) is ignored with
 * an `alias-invalid` warning: only the owner renames a name (UC19.4). A project section's is warned
 * about as a key a section does not carry (R110).
 */
export function warnMisplacedAliases(contributions: readonly Contribution[], warnAt: (where: string) => WarnFn): void {
	for (const contribution of contributions) {
		const { tier } = contribution.layer
		if (tier === 'plugin' || tier === 'default' || !('aliases' in contribution.metadata)) continue
		warnAt(contribution.label)(
			'alias-invalid',
			"`aliases` is ignored: only the owner's contribution, a plugin's or a skill's default, renames a name",
		)
	}
}
