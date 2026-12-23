import { describe, expect, it } from 'vitest'
import { assetSetup, put } from './asset.fixtures.js'
import { listAssetNames } from './asset-catalog.js'

describe('asset names', () => {
	it('E1: lists each bare name and each full file name no bare name gives', () => {
		const { root, skill, layers } = assetSetup()
		put(skill, 'assets/x.json', '{}\n')
		put(root, '.agents/assets/x.yaml', 'a: 1\n')
		put(skill, 'assets/run.bat', 'x\n')
		put(skill, 'assets/LICENSE', 'x\n')
		put(skill, 'assets/a.b', 'x\n')
		put(skill, 'assets/a.b.json', '{}\n')
		put(skill, 'assets/y.json.md', 'x\n')
		// `x` gives the project's x.yaml, so x.json is listed and x.yaml is not.
		expect(listAssetNames(layers).references.map(({ name }) => name)).toEqual([
			'a.b',
			'a.b.json',
			'run.bat',
			'x',
			'x.json',
			'y.json.md',
		])
	})

	it('E2: an ambiguous bare name covers the file of each option', () => {
		const { skill, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '{}\n')
		put(pluginB, 'assets/x.yaml', 'a: 1\n')
		put(skill, 'assets/x.toml', 'a = 1\n')
		put(pluginA, 'assets/r.bat', 'a\n')
		put(pluginB, 'assets/r.bat', 'b\n')
		expect(listAssetNames(layers).references).toEqual([
			{ name: 'r.bat', status: 'ambiguous', options: ['plugin-a/r.bat', 'plugin-b/r.bat'] },
			{ name: 'x', status: 'ambiguous', options: ['plugin-a/x', 'plugin-b/x'] },
		])
	})

	it('E3: lists no selection file', () => {
		const { root, skill, layers } = assetSetup()
		put(skill, 'assets/x.json', '{}\n')
		put(root, '.agents/assets/x.select', 'default\n')
		put(root, '.agents/assets/x.json.select', 'default\n')
		expect(listAssetNames(layers).references.map(({ name }) => name)).toEqual(['x'])
	})

	it('E1: a bare name that only empty files hold finds nothing and gets no row', () => {
		const { skill, layers } = assetSetup()
		put(skill, 'assets/x.json', '')
		expect(listAssetNames(layers).references.map(({ name }) => name)).toEqual(['x.json'])
	})

	it('E4: an empty option does not cover the full file name it alone holds', () => {
		const { pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '')
		put(pluginB, 'assets/x.yaml', 'b\n')
		const names = listAssetNames(layers).references.map(({ name }) => name)
		expect(names).toEqual(['x', 'x.json'])
	})

	it('E5: the row of an ambiguous name with no option carries the reason, and one with options does not', () => {
		const { pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '')
		put(pluginB, 'assets/x.json', '')
		const row = () => listAssetNames(layers).references.find(({ name }) => name === 'x')
		expect(row()?.message).toContain('every file that holds it is empty')
		put(pluginB, 'assets/x.json', 'b\n')
		expect(row()).toMatchObject({ status: 'ambiguous', options: ['plugin-b/x'] })
		expect(row()?.message).toBeUndefined()
	})
})
