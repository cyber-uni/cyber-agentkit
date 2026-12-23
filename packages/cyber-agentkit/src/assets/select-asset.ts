import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { type AssetLayers, projectAssetsDir, userAssetsDir } from './asset-layers.js'
import { parseAssetName } from './asset-name.js'
import { holds } from './link-location.js'
import { type ResolvedAsset, resolveAsset } from './resolve-asset.js'
import { AssetError, tierFileLocation } from './skill-assets.js'

export type SelectAssetArgs = {
	root: string
	home: string
	name: string
	/** A plugin's manifest name, or `default` for the skill's own file. Not used with `clear`. */
	option?: string | undefined
	scope?: string | undefined
	clear?: boolean | undefined
	/** How a path is shown in a warning of the result; see `ResolveAssetOptions`. */
	display?: ((path: string) => string) | undefined
}

export type SelectAssetResult = { path: string; selected?: string; cleared: boolean; after: ResolvedAsset }

/**
 * The options a name can be selected between: each plugin holding it, and `default` when the skill's file
 * exists. An empty file never answers a bare name, so for one its option is set apart in `empty`.
 */
function options(layers: AssetLayers, name: string): { held: string[]; empty: string[] } {
	const { fullName, trace } = resolveAsset(name, layers)
	const isEmpty = new Map<string, boolean>()
	for (const { tier, plugin, file, empty } of trace.layers) {
		const option = tier === 'plugin' ? plugin : tier === 'default' ? tier : undefined
		if (option && file && !isEmpty.has(option)) isEmpty.set(option, !fullName && Boolean(empty))
	}
	const all = [...isEmpty.keys()]
	return { held: all.filter((option) => !isEmpty.get(option)), empty: all.filter((option) => isEmpty.get(option)) }
}

/**
 * Writes `<name>.select` in the project or user `assets/` folder: one line, the plugin or `default` that
 * answers the name. Nothing else is in the file, and nothing extends or merges.
 */
export function selectAsset(layers: AssetLayers, args: SelectAssetArgs): SelectAssetResult {
	const name = parseAssetName(args.name)
	if (name.invalid || name.plugin !== undefined) {
		throw new AssetError('name-invalid', name.invalid ?? 'select takes a name without "<plugin>/".', true)
	}
	if (args.scope !== undefined && args.scope !== 'project' && args.scope !== 'user') {
		throw new AssetError('options-invalid', '--scope is project or user.', true)
	}
	const dir = args.scope === 'user' ? userAssetsDir(args.home) : projectAssetsDir(resolve(args.root))
	const path = join(dir, `${name.name}.select`)
	const location = tierFileLocation(path, args.scope ?? 'project', args.root, args.home)
	if (args.clear) {
		// A link is there to remove even when it dangles.
		if (!holds(path)) throw new AssetError('no-file', `${path} does not exist, so there is no selection to clear.`)
		rmSync(path)
	} else {
		const current = resolveAsset(name, layers)
		if (current.status === 'invalid') throw new AssetError('name-invalid', current.message as string, true)
		const { held, empty } = options(layers, name.name)
		if (!args.option || !held.includes(args.option)) {
			const why = args.option && empty.includes(args.option) ? ': its file is empty' : ''
			const none = empty.length ? 'none, every file that holds it is empty' : 'none, no plugin or default holds it'
			throw new AssetError(
				'option-invalid',
				`"${args.option ?? ''}" cannot be selected for "${name.name}"${why}. Options: ${held.join(', ') || none}.`,
				!args.option,
			)
		}
		if (location.dangling && !existsSync(dirname(location.real))) {
			throw new AssetError(
				'path-invalid',
				`${location.dangling} is a link into a folder that does not exist; create the folder, or delete the link.`,
				true,
			)
		}
		mkdirSync(dirname(path), { recursive: true })
		// Exclusive for a new file, so a link put there since the check is not followed.
		writeFileSync(path, `${args.option}\n`, holds(path) ? {} : { flag: 'wx' })
	}
	const result: SelectAssetResult = {
		path,
		cleared: Boolean(args.clear),
		after: resolveAsset(name.name, layers, {
			without: args.clear ? path : undefined,
			...(args.display && { display: args.display }),
		}),
	}
	return args.clear ? result : { ...result, selected: args.option as string }
}
