import { join } from 'node:path'
import { pluginManifestName, pluginVersion } from '../plugins/plugin-manifest.js'
import { skillsIn } from '../skills/skill-folder.js'
import {
	type CheckOptions,
	checkReferences,
	entryOf,
	interfaceLookup,
	type ReferenceCheckEntry,
} from './reference-check.js'
import { baseMovedWarnings } from './reference-check-warnings.js'
import { layerNames } from './reference-contribution.js'
import type { ReferenceLayer, ReferenceLayers } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'
import { withDefault } from './skill-defaults.js'

/**
 * The layers a plugin's source folder is checked through (#455): the folder's `references/` as that plugin's tier,
 * in place of any installed copy of it, beside every other plugin read here, which its `extends` may name. No
 * managed, local, repo, user, or project tier joins: what is checked is what the plugin ships, as its own stack composes it.
 */
export function pluginSourceLayers(
	layers: ReferenceLayers,
	folder: string,
): { plugin: string; source: ReferenceLayers } {
	const plugin = pluginManifestName(folder) as string
	const own: ReferenceLayer = {
		tier: 'plugin',
		dir: join(folder, 'references'),
		plugin,
		origin: 'host',
		version: pluginVersion(folder),
		checked: true,
	}
	const others = layers.layers.filter(({ tier, plugin: name }) => tier === 'plugin' && name !== plugin)
	return { plugin, source: { layers: [own, ...others], harnesses: layers.harnesses, plugins: layers.plugins } }
}

/**
 * Checks the references a plugin's source folder ships, each as `<plugin>/<name>` through the plugin's own stack, or
 * only the names given. A skill in the folder's `skills/` that holds a default of a checked name adds an entry as that
 * skill loads the name, where its default changes what the name composes to.
 */
export function checkPluginSource(
	layers: ReferenceLayers,
	folder: string,
	options: CheckOptions = {},
): ReferenceCheckEntry[] {
	const { plugin, source } = pluginSourceLayers(layers, folder)
	const own = source.layers[0] as ReferenceLayer
	const prefix = `${plugin}/`
	const names = (options.names?.length ? options.names : layerNames(own)).map((name) =>
		name.startsWith(prefix) ? name.slice(prefix.length) : name,
	)
	const entries = checkReferences(source, { ...options, names: names.map((name) => `${prefix}${name}`) })
	const { names: _, since: __, ...rest } = options
	const resolveOptions = { ...rest, projectSections: false }
	const lookup = interfaceLookup(source, rest)
	const checked = new Set(names)
	for (const skill of skillsIn([join(folder, 'skills')])) {
		for (const name of layerNames({ tier: 'default', dir: join(skill.folder, 'references') })) {
			if (!checked.has(name)) continue
			const joined = withDefault(source, skill.folder)
			// The skill's default ships with the plugin that is checked, so its mistakes are the plugin's.
			const loadedSource: ReferenceLayers = {
				...joined,
				layers: joined.layers.map((layer) => (layer.tier === 'default' ? { ...layer, checked: true } : layer)),
			}
			const loaded = resolveReference(name, loadedSource, resolveOptions)
			const used = loaded.trace.layers.some(({ tier, outcome }) => tier === 'default' && outcome === 'used')
			if (loaded.status !== 'found' || !used) continue
			const plain = resolveReference(`${prefix}${name}`, source, resolveOptions)
			const moved = baseMovedWarnings(loaded, loadedSource)
			if (loaded.content === plain.content && !moved.length) continue
			entries.push({ ...entryOf({ main: loaded, full: loaded }, lookup, moved), loadedBy: skill.name })
		}
	}
	return entries
}
