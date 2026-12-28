import { join, posix, win32 } from 'node:path'
import { detectHarness } from '../detection/detect-harness.js'
import type { HarnessEnvironment } from '../harness/harness-environment.js'
import type { HarnessId } from '../harness/harness-id.js'
import type { Platform } from '../harness/platform.js'
import { type ManagedPolicyKind, managedPolicyLocations } from '../managed-policy/managed-policy-locations.js'
import { enabledPlugins } from '../plugins/enabled-plugins.js'
import { type InstalledPlugin, installedPlugins } from '../plugins/installed-plugins.js'
import { pluginManifestName, pluginVersion } from '../plugins/plugin-manifest.js'
import type { ReferenceLayer } from './reference-layers.js'

type Env = Readonly<Record<string, string | undefined>>

/** Nested harnesses leave `detectHarness` at `unknown`; each candidate is still a harness in play. */
export function detectedHarnesses(env: Env): readonly HarnessId[] {
	return detectHarness({ env }).candidates
}

const unreadableKind: Partial<Record<ManagedPolicyKind, string>> = {
	'macos-managed-preferences': 'a macOS managed-preferences domain delivered by MDM',
	'windows-registry': 'a Windows registry key delivered by MDM or Group Policy',
	server: 'server-side settings',
}

function skippedLayer(tier: ReferenceLayer['tier'], dir: string, skipped: string, plugin?: string): ReferenceLayer {
	const layer: ReferenceLayer = { tier, dir, skipped }
	if (tier === 'plugin') layer.origin = 'enabled'
	if (plugin !== undefined) layer.plugin = plugin
	return layer
}

/**
 * The folder holding a harness's managed files gets a `references/` beside them. A `directory`
 * location inside that folder, such as a drop-in `managed-settings.d`, is part of it, not a folder
 * of its own.
 */
export function managedFolders(harness: HarnessId, platform: Platform, env: Env) {
	const path = platform === 'win32' ? win32 : posix
	const locations = managedPolicyLocations(harness, { platform, env })
	const folders = [
		...new Set(
			locations.flatMap(({ kind, location }) =>
				kind === 'file' ? [path.dirname(location)] : kind === 'directory' ? [location] : [],
			),
		),
	]
	const outermost = folders.filter((folder) => !folders.some((other) => folder.startsWith(other + path.sep)))
	return {
		read: outermost.map((folder) => path.join(folder, 'references')),
		unread: locations.flatMap(({ kind, location }) => {
			const where = unreadableKind[kind]
			return where
				? [{ location, reason: `${harness} keeps this policy in ${where}, which cannot be read locally` }]
				: []
		}),
	}
}

/**
 * Managed is read for the detected harness only (R12): its folder is the one beside the managed
 * files `managedPolicyLocations` gives, each location citing its research evidence ID. When detection
 * names no harness, or several (nested harnesses leave detection at `unknown`), no managed folder is
 * read, and the one layer says which harnesses were detected and why.
 */
export function harnessManagedLayers(harnesses: readonly HarnessId[], platform: Platform, env: Env): ReferenceLayer[] {
	const [harness] = harnesses
	if (harness === undefined) {
		return [skippedLayer('managed', '(no harness detected)', 'no harness detected, so no managed folder is read')]
	}
	if (harnesses.length > 1) {
		return [
			skippedLayer(
				'managed',
				'(several harnesses detected)',
				`detection names several harnesses (${harnesses.join(', ')}), so no managed folder is read`,
			),
		]
	}
	const { read, unread } = managedFolders(harness, platform, env)
	return [
		...read.map((dir): ReferenceLayer => ({ tier: 'managed', dir })),
		...unread.map(({ location, reason }) => skippedLayer('managed', location, reason)),
	]
}

/**
 * Claude Code installs one plugin at several scopes; a project- or local-scoped install loads only in
 * its own project, recorded by its project path, so the nearest folder of the walk from the working
 * folder up to the root picks it, and a user install answers elsewhere. This is the one place the
 * walk is read.
 */
function activeInstall(installs: readonly InstalledPlugin[], chain: readonly string[]): InstalledPlugin | undefined {
	for (const dir of chain) {
		const install = installs.find(({ projectPath }) => projectPath === dir)
		if (install) return install
	}
	return installs.find(({ projectPath }) => projectPath === undefined)
}

/**
 * Only plugins the harness has enabled: installing a plugin never activates it, and a reference is
 * instruction text an agent follows.
 */
export async function enabledPluginLayers(
	harnesses: readonly HarnessId[],
	chain: readonly string[],
	environment: HarnessEnvironment,
): Promise<ReferenceLayer[]> {
	const layers: ReferenceLayer[] = []
	for (const harness of harnesses) {
		const [enabled, installed] = await Promise.all([
			enabledPlugins(harness, environment),
			installedPlugins(harness, environment),
		])
		if (!enabled.supported) {
			layers.push(
				skippedLayer(
					'plugin',
					`(${harness} enabled plugins)`,
					`${harness} keeps no readable record of enabled plugins`,
				),
			)
			continue
		}
		if (enabled.unread.length) {
			layers.push(
				skippedLayer(
					'plugin',
					`(${harness} plugin policy)`,
					`${enabled.unread.join('; ')} may also enable or disable ${harness} plugins`,
				),
			)
		}
		for (const { id, enabled: on } of enabled.plugins) {
			if (!on) continue
			const recorded = id.split('@')[0] as string
			const install = activeInstall(
				installed.plugins.filter((candidate) => candidate.id === id),
				chain,
			)
			if (install) {
				const plugin = pluginManifestName(install.path) ?? recorded
				layers.push({
					tier: 'plugin',
					dir: join(install.path, 'references'),
					plugin,
					origin: 'enabled',
					version: pluginVersion(install.path, install.version),
				})
				continue
			}
			layers.push(
				skippedLayer(
					'plugin',
					`(${id})`,
					`enabled in ${harness}, but no install folder for this project is recorded`,
					recorded,
				),
			)
		}
	}
	return layers
}
