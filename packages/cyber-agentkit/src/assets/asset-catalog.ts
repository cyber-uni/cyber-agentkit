import { basename } from 'node:path'
import type { AssetLayer, AssetLayers, AssetTier, AssetWarning } from './asset-layers.js'
import { bareNameExtensions } from './asset-name.js'
import {
	type AssetStatus,
	assetNames,
	noOptionReason,
	type ResolveAssetOptions,
	type ResolvedAsset,
	resolveAsset,
} from './resolve-asset.js'

/** One row per name. */
export type AssetListRow = {
	format?: string
	name: string
	status: AssetStatus
	/** When `ambiguous`: each `<plugin>/<name>`, and `default` when the skill has one. */
	options?: string[]
	/** Set when `ambiguous` with no option to choose, and why. */
	message?: string
}

/** One row per name per tier or plugin layer holding it, with the outcome that file gets. */
export type AssetListLayerRow = {
	name: string
	tier: AssetTier
	plugin?: string
	skill?: string
	path: string
	outcome: string
}

export type AssetListing = {
	references: AssetListRow[]
	layers: AssetListLayerRow[]
	warnings: AssetWarning[]
}

export type ListAssetOptions = ResolveAssetOptions & {
	/** Keep only names matching this pattern: `*` stands for any run of characters, everything else is literal and case-sensitive. */
	pattern?: string | undefined
}

function patternMatcher(pattern: string): RegExp {
	const source = pattern.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
	return new RegExp(`^${source.join('.*')}$`, 's')
}

/** The files a bare name gives: the one that answers it, or, when ambiguous, the one of each option. */
function filesGiven(resolved: ResolvedAsset): string[] {
	if (resolved.fullName) return []
	if (resolved.status === 'found') return resolved.trace.contributions.map(({ path }) => basename(path))
	if (resolved.status !== 'ambiguous') return []
	// An empty file is no option of a bare name, so its bare name does not give it.
	return resolved.trace.layers.flatMap(({ file, outcome, tier, empty }) =>
		file && !empty && outcome === 'ambiguous' && (tier === 'plugin' || tier === 'default') ? [file] : [],
	)
}

/**
 * One row per asset name any layer holds, and one row per name per layer holding it (the skill's own
 * `default` tier is not listed per layer). A `pattern` keeps only the names it matches exactly.
 */
export function listAssetNames(
	source: AssetLayers | readonly AssetLayer[],
	{ pattern, ...resolveOptions }: ListAssetOptions = {},
): AssetListing {
	const matcher = pattern === undefined ? undefined : patternMatcher(pattern)
	const listing: AssetListing = { references: [], layers: [], warnings: [] }
	const seen = new Set<string>()
	const cache = new Map<string, ResolvedAsset>()
	const answer = (name: string): ResolvedAsset => {
		const resolved = cache.get(name) ?? resolveAsset(name, source, resolveOptions)
		cache.set(name, resolved)
		return resolved
	}
	/** A full file name is left out when its bare name already gives that file. */
	const covered = (name: string): boolean =>
		bareNameExtensions.some(
			(extension) => name.endsWith(extension) && filesGiven(answer(name.slice(0, -extension.length))).includes(name),
		)
	for (const name of assetNames(source)) {
		if (matcher && !matcher.test(name)) continue
		const resolved = answer(name)
		if (resolved.fullName && covered(name)) continue
		// A name that finds nothing, such as one only empty files hold, gets no row.
		const listed = resolved.status !== 'missing'
		for (const warning of resolved.warnings) {
			const key = `${warning.code} ${warning.message}`
			if (!seen.has(key)) listing.warnings.push(warning)
			seen.add(key)
		}
		const row: AssetListRow = { name, status: resolved.status }
		if (resolved.format && resolved.format !== 'markdown') row.format = resolved.format
		// The skill's own file is not named as an option: `select` takes it as `default`.
		if (resolved.options) row.options = resolved.options.filter((option) => option !== 'default')
		const reason = noOptionReason(resolved)
		if (reason) row.message = reason
		if (listed) listing.references.push(row)
		for (const entry of resolved.trace.layers) {
			if (entry.file === undefined || entry.tier === 'default') continue
			const layerRow: AssetListLayerRow = { name, tier: entry.tier, path: entry.path, outcome: entry.outcome }
			if (entry.plugin !== undefined) layerRow.plugin = entry.plugin
			if (entry.skill !== undefined) layerRow.skill = entry.skill
			listing.layers.push(layerRow)
		}
	}
	return listing
}
