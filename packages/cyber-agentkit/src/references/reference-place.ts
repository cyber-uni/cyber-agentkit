import { homedir } from 'node:os'
import { basename, dirname, resolve } from 'node:path'
import { harnessIds } from '../harness/harness-id.js'
import type { InstructionReferenceFile } from '../instruction-language/overrides.js'
import { pluginManifestName } from '../plugins/plugin-manifest.js'
import { managedFolders } from './harness-layers.js'
import { canonical, repoReferencesDir, userReferencesDir } from './reference-layers.js'

/**
 * What the Markdown file at `path` is a contribution to, told from the folder it sits in, or nothing when no tier reads
 * that folder. No harness is detected: a file is changed by its path, whichever harness runs.
 */
export function referencePlace(path: string, home: string = homedir()): InstructionReferenceFile | undefined {
	const file = resolve(path)
	const dir = dirname(file)
	const [, name, isDefault] = /^(.+?)(\.default)?\.md$/.exec(basename(file)) ?? []
	if (name === undefined || name.endsWith('.meta')) return undefined
	const isIn = (folder: string) => canonical(folder) === canonical(dir)
	if (isIn(userReferencesDir(home))) return { name, tier: 'user' }
	if (basename(dir) === 'references') {
		const above = dirname(dir)
		if (isDefault !== undefined) return { name, tier: 'default' }
		if (isIn(repoReferencesDir(dirname(above)))) return { name, tier: 'repo' }
		if (basename(above) === 'cyber-agentkit' && pluginManifestName(above) === undefined) return { name, tier: 'local' }
		const plugin = pluginManifestName(above)
		if (plugin !== undefined) return { name, tier: 'plugin', plugin }
	}
	const isManaged = harnessIds.some((harness) => managedFolders(harness, process.platform, process.env).read.some(isIn))
	return isManaged ? { name, tier: 'managed' } : undefined
}
