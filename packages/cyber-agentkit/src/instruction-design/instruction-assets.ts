import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { type AssetPlugin, assetLayers, defaultAssetLayer } from '../assets/asset-layers.js'
import { assetTargetFile } from '../assets/asset-target.js'
import type { InstructionAssetLookup } from '../instruction-language/resolve-edges.js'
import { skillName } from '../skills/skill-folder.js'

/** The assets an edge of the file at `path` can name. */
export type InstructionAssets = (path: string) => InstructionAssetLookup

/** The nearest folder above `path` that holds a `SKILL.md`. */
function holdingSkill(path: string): string | undefined {
	for (let folder = dirname(resolve(path)); ; folder = dirname(folder)) {
		if (skillName(folder) !== undefined) return folder
		if (dirname(folder) === folder) return undefined
	}
}

/**
 * The assets `instruction check` looks for: what `asset load` reads from the working folder, with the `assets/` folder of
 * the skill that holds the file as its default (instruction-check R29).
 */
export async function instructionAssets(plugin?: AssetPlugin): Promise<InstructionAssets> {
	const { layers } = await assetLayers({
		root: process.cwd(),
		home: homedir(),
		platform: process.platform,
		env: process.env,
		plugin,
	})
	return (path) => {
		const skill = holdingSkill(path)
		const read = skill === undefined ? layers : [...layers, defaultAssetLayer(skill)]
		return (name) => assetTargetFile(name, read) !== undefined
	}
}
