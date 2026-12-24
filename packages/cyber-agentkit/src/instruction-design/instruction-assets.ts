import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { type AssetPlugin, assetLayers, defaultAssetLayer } from '../assets/asset-layers.js'
import { assetTargetFile } from '../assets/asset-target.js'
import type { InstructionAssetLookup } from '../instruction-language/resolve-edges.js'
import { findSkillPlugin, type SkillPlugin } from '../skill-design/skill-plugin.js'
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

/** The nearest plugin folder above `path`, for a file in no skill. */
function pluginAbove(path: string): SkillPlugin | undefined {
	for (let folder = dirname(resolve(path)); ; folder = dirname(folder)) {
		try {
			const manifest = JSON.parse(readFileSync(join(folder, '.claude-plugin', 'plugin.json'), 'utf8')) as {
				name?: unknown
			}
			if (typeof manifest.name === 'string' && manifest.name !== '') return { root: folder, name: manifest.name }
		} catch {}
		if (dirname(folder) === folder) return undefined
	}
}

/**
 * The assets `instruction check` looks for: what `asset load` reads from the folder `root`, the working folder by
 * default, with the `assets/` folder of the plugin that holds the file at the plugin tier, in place of any installed copy
 * of it, and that of the skill that holds the file as its default (instruction-check R29).
 */
export async function instructionAssets(plugin?: AssetPlugin, root = process.cwd()): Promise<InstructionAssets> {
	const { layers } = await assetLayers({
		root,
		home: homedir(),
		platform: process.platform,
		env: process.env,
		plugin,
	})
	return (path) => {
		const skill = holdingSkill(path)
		// A skill's plugin is the one a run of the skill loads, so the check and `skill check` agree.
		const own = skill === undefined ? pluginAbove(path) : findSkillPlugin(skill)
		const read = [
			...layers.filter((layer) => own === undefined || layer.tier !== 'plugin' || layer.plugin !== own.name),
			...(own ? [{ tier: 'plugin' as const, dir: join(own.root, 'assets'), plugin: own.name }] : []),
			...(skill === undefined ? [] : [defaultAssetLayer(skill)]),
		]
		return (name) => assetTargetFile(name, read) !== undefined
	}
}
