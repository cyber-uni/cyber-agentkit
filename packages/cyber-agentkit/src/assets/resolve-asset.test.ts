import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { assetTargetFile } from './asset-target.js'
import { assetSetup, binaryBytes, put } from './asset.fixtures.js'
import { loadAsset } from './load-asset.js'
import { resolveAsset } from './resolve-asset.js'

describe('resolve asset', () => {
	it('E1: a full file name answers with the file of exactly that name from the highest tier, whatever its extension', () => {
		const { root, skill, layers } = assetSetup()
		put(skill, 'assets/x.json', 'skill json\n')
		put(skill, 'assets/run.bat', '@echo off\n')
		put(root, '.agents/assets/x.yaml', 'project yaml\n')
		put(root, '.agents/assets/x.json.md', 'another file\n')
		expect(resolveAsset('x.json', layers)).toMatchObject({ content: 'skill json\n', format: 'json', fullName: true })
		expect(resolveAsset('run.bat', layers)).toMatchObject({ content: '@echo off\n', format: 'txt' })
		expect(resolveAsset('x.toml', layers).status).toBe('missing')
		put(root, '.agents/assets/x.json', '')
		expect(resolveAsset('x.json', layers)).toMatchObject({ status: 'found', content: '' })
	})

	it('E2: a file of exactly the name, in any folder read, is chosen over one the bare name finds', () => {
		const { root, skill, layers } = assetSetup()
		put(root, '.agents/assets/a.b.json', 'bare\n')
		expect(resolveAsset('a.b', layers)).toMatchObject({ content: 'bare\n' })
		expect(resolveAsset('a.b', layers).fullName).toBeUndefined()
		put(skill, 'assets/a.b', 'exact\n')
		expect(resolveAsset('a.b', layers)).toMatchObject({ content: 'exact\n', fullName: true })
	})

	it('E2: for a qualified name only its plugin folder makes the name a full one', () => {
		const { skill, pluginA, layers } = assetSetup()
		put(skill, 'assets/a.b', 'skill exact\n')
		put(pluginA, 'assets/a.b.json', 'plugin bare\n')
		expect(resolveAsset('plugin-a/a.b', layers)).toMatchObject({ content: 'plugin bare\n' })
		put(pluginA, 'assets/a.b', 'plugin exact\n')
		expect(resolveAsset('plugin-a/a.b', layers)).toMatchObject({ content: 'plugin exact\n' })
	})

	it('E3: a bare name finds only a file with a bare-name extension, the first in their order', () => {
		const { skill, layers } = assetSetup()
		put(skill, 'assets/x', 'no extension\n')
		put(skill, 'assets/x.bat', 'bat\n')
		expect(resolveAsset('x', layers).status).toBe('missing')
		put(skill, 'assets/x.txt', 'txt\n')
		put(skill, 'assets/x.json', 'json\n')
		expect(resolveAsset('x', layers)).toMatchObject({ content: 'json\n', format: 'json' })
	})

	it('E4: a selection decides only the name it is made for', () => {
		const { root, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', 'a\n')
		put(pluginB, 'assets/x.json', 'b\n')
		put(root, '.agents/assets/x.select', 'plugin-b\n')
		expect(resolveAsset('x', layers)).toMatchObject({ content: 'b\n' })
		expect(resolveAsset('x.json', layers)).toMatchObject({
			status: 'ambiguous',
			options: ['plugin-a/x.json', 'plugin-b/x.json'],
		})
		put(root, '.agents/assets/x.json.select', 'plugin-a\n')
		expect(resolveAsset('x.json', layers)).toMatchObject({ content: 'a\n' })
	})

	it('E5: a binary file answers with its absolute path and no content, from loadAsset too', async () => {
		const { skill, base } = assetSetup()
		const png = put(skill, 'assets/logo.png', binaryBytes)
		put(skill, 'assets/data.json', binaryBytes)
		const loaded = await loadAsset('logo.png', base)
		expect(loaded).toMatchObject({ status: 'found', format: 'binary', path: png })
		expect(loaded).not.toHaveProperty('content')
		expect(await loadAsset('data', base)).toMatchObject({ format: 'binary', path: join(skill, 'assets/data.json') })
	})

	it('E6: a name that is neither a bare name nor a held file is invalid', () => {
		const { skill, layers } = assetSetup()
		expect(resolveAsset('a_b.bat', layers)).toMatchObject({ status: 'invalid', code: 'reference-invalid' })
		put(skill, 'assets/a_b.bat', 'x\n')
		expect(resolveAsset('a_b.bat', layers).status).toBe('found')
	})

	it('E7: a bare name passes over an empty file for one in a lower tier', () => {
		const { root, skill, layers } = assetSetup()
		put(skill, 'assets/x.json', 'skill\n')
		put(root, '.agents/assets/x.json', ' \n')
		expect(resolveAsset('x', layers)).toMatchObject({ status: 'found', content: 'skill\n' })
	})

	it('E8: warns that a second file of a folder is ignored for the bare name, not for its own', () => {
		const { skill, layers } = assetSetup()
		put(skill, 'assets/x.md', 'md\n')
		put(skill, 'assets/x.json', '{}\n')
		expect(resolveAsset('x', layers).warnings).toEqual([
			{ code: 'file-ignored', message: expect.stringContaining('it is ignored for "x": x.md answers first') },
		])
		expect(resolveAsset('x.json', layers)).toMatchObject({ status: 'found', warnings: [] })
	})

	it('E9: a project file answers over a qualified name, and a plugin without the name leaves it missing', () => {
		const { root, skill, pluginA, layers } = assetSetup()
		put(skill, 'assets/x.json', 'skill\n')
		put(pluginA, 'assets/x.json', 'plugin\n')
		put(root, '.agents/assets/x.json', 'project\n')
		for (const name of ['x', 'x.json']) {
			expect(resolveAsset(`plugin-a/${name}`, layers), name).toMatchObject({ content: 'project\n' })
			expect(resolveAsset(`plugin-b/${name}`, layers).status, name).toBe('missing')
		}
	})

	it('E10: an ignored selection hides a lower one when it names a plugin without the asset, not when unreadable', () => {
		const { root, home, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', 'a\n')
		put(pluginB, 'assets/x.json', 'b\n')
		put(home, '.agents/assets/x.select', 'plugin-a\n')
		put(root, '.agents/assets/x.select', 'plugin-c\n')
		expect(resolveAsset('x', layers)).toMatchObject({ status: 'ambiguous', warnings: [{ code: 'selection-invalid' }] })
		put(root, '.agents/assets/x.select', 'not a plugin\n')
		expect(resolveAsset('x', layers)).toMatchObject({ content: 'a\n', warnings: [{ code: 'selection-invalid' }] })
	})

	it("E11: a plugin's empty file counts as held, so two holders are ambiguous", () => {
		const { pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '')
		put(pluginB, 'assets/x.json', 'b\n')
		expect(resolveAsset('x', layers)).toMatchObject({
			status: 'ambiguous',
			options: ['plugin-a/x', 'plugin-b/x'],
		})
	})

	it('E12: names no file for a target that two plugins hold, is missing, or is no full file name', () => {
		const { pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', 'a\n')
		expect(assetTargetFile('x.json', layers)).toBe(join(pluginA, 'assets', 'x.json'))
		put(pluginB, 'assets/x.json', 'b\n')
		expect(assetTargetFile('x.json', layers)).toBeUndefined()
		expect(assetTargetFile('y.json', layers)).toBeUndefined()
		expect(assetTargetFile('x', layers)).toBeUndefined()
	})
})
