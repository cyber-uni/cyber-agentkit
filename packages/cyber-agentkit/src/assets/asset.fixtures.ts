import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { AssetLayer } from './asset-layers.js'

export function put(root: string, file: string, content: string | Uint8Array): string {
	const path = join(root, file)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
	return path
}

export const binaryBytes: Buffer = Buffer.from([0x89, 0x50, 0x00, 0xff])

/** A repository, a home, the skill `demo`, and two plugin folders, with no file in any `assets/` folder. */
export function assetSetup() {
	const root = mkdtempSync(join(tmpdir(), 'asset-'))
	mkdirSync(join(root, '.git'))
	const home = join(root, 'home')
	mkdirSync(home)
	const skill = join(root, 'skills', 'demo')
	put(skill, 'SKILL.md', '---\nname: demo\ndescription: d\n---\n')
	const pluginA = join(root, 'a')
	const pluginB = join(root, 'b')
	const base = { root, home, platform: 'linux' as const, env: {}, defaultSkill: skill }
	const layers: AssetLayer[] = [
		{ tier: 'project', dir: join(root, '.agents', 'assets') },
		{ tier: 'user', dir: join(home, '.agents', 'assets') },
		{ tier: 'plugin', dir: join(pluginA, 'assets'), plugin: 'plugin-a' },
		{ tier: 'plugin', dir: join(pluginB, 'assets'), plugin: 'plugin-b' },
		{ tier: 'default', dir: join(skill, 'assets'), skill: 'demo' },
	]
	return { root, home, skill, pluginA, pluginB, base, layers: { layers, harnesses: [] } }
}
