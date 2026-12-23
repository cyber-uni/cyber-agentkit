import type { AssetLayers } from './asset-layers.js'
import { parseFullAssetName } from './asset-name.js'
import { resolveAsset } from './resolve-asset.js'

/**
 * The file an `asset:<file name>` target names: the one of exactly that name that the asset loader answers with from
 * these layers, or undefined when the name is missing, ambiguous, or no full file name.
 */
export function assetTargetFile(name: string, source: AssetLayers | AssetLayers['layers']): string | undefined {
	const ref = parseFullAssetName(name)
	if (ref === undefined) return undefined
	const found = resolveAsset(ref, source)
	return found.status === 'found' ? found.trace.contributions.at(-1)?.path : undefined
}
