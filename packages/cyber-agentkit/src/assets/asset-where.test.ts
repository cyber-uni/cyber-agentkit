import { describe, expect, it } from 'vitest'
import { assetSetup, put } from './asset.fixtures.js'
import { whereAsset } from './asset-where.js'

describe('where asset', () => {
	it('E1: a full file name gives the path of the file of exactly that name', () => {
		const { root, layers } = assetSetup()
		put(root, '.agents/assets/x.json', '{}\n')
		put(root, '.agents/assets/r.json', '{}\n')
		expect(whereAsset('x.json', layers, { root }).places).toMatchObject([
			{ scope: 'project', path: '.agents/assets/x.json', status: 'used' },
			{ scope: 'user', status: 'empty' },
		])
		expect(whereAsset('r.toml', layers, { root }).places[0]).toMatchObject({
			path: '.agents/assets/r.toml',
			status: 'empty',
		})
	})

	it('E2: a bare name gives the path with the extension left open', () => {
		const { root, layers } = assetSetup()
		put(root, '.agents/assets/x.json', '{}\n')
		expect(whereAsset('x', layers, { root }).places[0]).toMatchObject({
			path: '.agents/assets/x.<ext>',
			status: 'used',
		})
	})
})
