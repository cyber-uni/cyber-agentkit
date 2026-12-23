import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { assetSetup, binaryBytes, put } from './asset.fixtures.js'
import { assetTargetFile } from './asset-target.js'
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
			options: ['plugin-b/x'],
		})
	})

	it('E12: a selection that names an empty file is warned for a bare name, and answers as before', () => {
		const { root, skill, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '')
		put(pluginB, 'assets/x.json', 'b\n')
		put(root, '.agents/assets/x.select', 'plugin-a\n')
		expect(resolveAsset('x', layers)).toMatchObject({
			status: 'missing',
			warnings: [{ code: 'selection-empty', message: expect.stringContaining('plugin-a, whose file is empty') }],
		})
		put(skill, 'assets/x.json', 'skill\n')
		expect(resolveAsset('x', layers)).toMatchObject({ content: 'skill\n', warnings: [{ code: 'selection-empty' }] })
		put(skill, 'assets/x.json', '')
		put(root, '.agents/assets/x.select', 'default\n')
		expect(resolveAsset('x', layers)).toMatchObject({ status: 'missing', warnings: [{ code: 'selection-empty' }] })
		put(root, '.agents/assets/x.json.select', 'plugin-a\n')
		expect(resolveAsset('x.json', layers)).toMatchObject({ content: '', warnings: [] })
	})

	it('E13: a text file that is not valid UTF-8 answers with a warning, and a binary one does not', () => {
		const { root, skill, layers } = assetSetup()
		const latin1 = Buffer.from('café\n', 'latin1')
		put(skill, 'assets/x.txt', latin1)
		expect(resolveAsset('x', layers)).toMatchObject({
			status: 'found',
			content: 'caf\uFFFD\n',
			warnings: [{ code: 'not-utf8', message: expect.stringContaining('save it as UTF-8') }],
		})
		expect(resolveAsset('x.txt', layers).warnings).toMatchObject([{ code: 'not-utf8' }])
		put(root, '.agents/assets/x.txt', 'café \uFFFD\n')
		expect(resolveAsset('x', layers).warnings).toEqual([])
		put(skill, 'assets/y.bin', Buffer.from([0x00, 0xe9]))
		expect(resolveAsset('y.bin', layers)).toMatchObject({ format: 'binary', warnings: [] })
	})

	it('E14: a default file in a tier folder is warned, saying a default asset is in the skill own assets folder', () => {
		const { root, layers } = assetSetup()
		put(root, '.agents/assets/y.default.md', 'd\n')
		expect(resolveAsset('y', layers).warnings).toEqual([
			{
				code: 'default-in-tier',
				message: expect.stringContaining("a skill's default asset is a file in the skill's own assets/ folder"),
			},
		])
	})

	it('E15: an ambiguous bare name offers no option whose file is empty', () => {
		const { skill, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '')
		put(pluginB, 'assets/x.json', 'b\n')
		put(skill, 'assets/x.json', '')
		const one = resolveAsset('x', layers)
		expect(one).toMatchObject({ status: 'ambiguous', options: ['plugin-b/x'] })
		expect(one.message).toContain('(options: plugin-b), ask for plugin-b/x, or put the file')
		put(skill, 'assets/x.json', 'skill\n')
		put(pluginB, 'assets/x.json', ' \n')
		const skillOnly = resolveAsset('x', layers)
		expect(skillOnly).toMatchObject({ status: 'ambiguous', options: ['default'] })
		expect(skillOnly.message).toContain('(options: default), or put the file')
		expect(skillOnly.message).not.toContain('ask for')
		put(skill, 'assets/x.json', '')
		const none = resolveAsset('x', layers)
		expect(none).toMatchObject({ status: 'ambiguous', options: [] })
		expect(none.message).toContain('every file that holds it is empty')
		expect(none.message).not.toContain('asset select')
		expect(resolveAsset('x.json', layers)).toMatchObject({
			status: 'ambiguous',
			options: ['plugin-a/x.json', 'plugin-b/x.json', 'default'],
		})
	})

	it('E16: names no file for a target that two plugins hold, is missing, or is no full file name', () => {
		const { pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', 'a\n')
		expect(assetTargetFile('x.json', layers)).toBe(join(pluginA, 'assets', 'x.json'))
		put(pluginB, 'assets/x.json', 'b\n')
		expect(assetTargetFile('x.json', layers)).toBeUndefined()
		expect(assetTargetFile('y.json', layers)).toBeUndefined()
		expect(assetTargetFile('x', layers)).toBeUndefined()
	})
})
