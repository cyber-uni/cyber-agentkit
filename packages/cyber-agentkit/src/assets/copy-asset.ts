import { constants, copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { type AssetLayers, projectAssetsDir, userAssetsDir } from './asset-layers.js'
import { parseAssetName } from './asset-name.js'
import { assetCandidateFiles, resolveAsset } from './resolve-asset.js'
import { AssetError, tierFileLocation } from './skill-assets.js'

export type CopyAssetArgs = {
	root: string
	home: string
	name: string
	/** `project` or `user`: the tier folder the new file goes in. */
	scope: string | undefined
	/** A plugin's manifest name, `default`, `project`, or `user`. Never `managed`. */
	copy: string
}

export type CopyAssetResult = { path: string; source: string; from: string }

/**
 * Creates a file in the project or user `assets/` folder as a copy of the one another tier or plugin
 * holds under the name, with the same file name,
 * so it can be edited as an override. The managed tier is never a source: it is policy an
 * administrator keeps out of repositories and home folders, and a copy would show stale text as if it
 * were in effect (the managed file would still win).
 */
export function copyAsset(layers: AssetLayers, args: CopyAssetArgs): CopyAssetResult {
	const name = parseAssetName(args.name)
	if (name.invalid || name.plugin !== undefined) {
		throw new AssetError('name-invalid', name.invalid ?? 'create takes a name without "<plugin>/".', true)
	}
	if (args.scope !== 'project' && args.scope !== 'user') {
		throw new AssetError('options-invalid', '--scope is project or user.', true)
	}
	if (args.copy === 'managed') {
		throw new AssetError(
			'managed-copy-refused',
			'the managed tier is policy and is never copied into a project or user folder. Ask the administrator, or read it with "asset load".',
		)
	}
	const resolved = resolveAsset(name, layers)
	if (resolved.status === 'invalid') throw new AssetError('name-invalid', resolved.message as string, true)
	const found = resolved.trace.layers.filter(({ file }) => file)
	const source = found.find((layer) =>
		args.copy === 'default' || args.copy === 'project' || args.copy === 'user'
			? layer.tier === args.copy
			: layer.tier === 'plugin' && layer.plugin === args.copy,
	)
	if (!source) {
		const held = found.map((layer) => (layer.tier === 'plugin' ? (layer.plugin as string) : layer.tier))
		throw new AssetError(
			'no-source',
			`"${args.copy}" holds no asset "${name.name}". Held by: ${held.filter((tier) => tier !== 'managed').join(', ') || 'nothing'}.`,
		)
	}
	const dir = args.scope === 'user' ? userAssetsDir(args.home) : projectAssetsDir(resolve(args.root))
	const path = join(dir, source.file as string)
	const location = tierFileLocation(path, args.scope, args.root, args.home)
	const taken = assetCandidateFiles(name.name, resolved.fullName)
		.map((file) => join(dir, file))
		.find((file) => existsSync(file))
	if (taken) {
		throw new AssetError('exists', `${taken} already exists; edit it, or delete it first.`)
	}
	if (location.dangling) {
		throw new AssetError('exists', `${path} is on a link to something that does not exist; delete the link first.`)
	}
	mkdirSync(dir, { recursive: true })
	// Exclusive, so a link put there since the check is not followed.
	copyFileSync(source.path, path, constants.COPYFILE_EXCL)
	return { path, source: source.path, from: args.copy }
}
