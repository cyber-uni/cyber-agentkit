import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { assetSetup, put } from './asset.fixtures.js'
import { selectAsset } from './select-asset.js'

describe('select asset', () => {
	it('E1: a full file name is selected among the files of exactly that name, in a selection file of its own', () => {
		const { root, home, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', 'a\n')
		put(pluginB, 'assets/x.yaml', 'b\n')
		expect(() => selectAsset(layers, { root, home, name: 'x.json', option: 'plugin-b' })).toThrow(/Options: plugin-a\./)
		const chosen = selectAsset(layers, { root, home, name: 'x.json', option: 'plugin-a' })
		expect(chosen.path).toBe(join(root, '.agents/assets/x.json.select'))
		expect(chosen.after).toMatchObject({ content: 'a\n' })
		expect(selectAsset(layers, { root, home, name: 'x.json', clear: true }).cleared).toBe(true)
	})

	it('E1: the skill is an option for a full file name only when it holds a file of exactly that name', () => {
		const { root, home, skill, layers } = assetSetup()
		put(skill, 'assets/x.yaml', 'a: 1\n')
		expect(() => selectAsset(layers, { root, home, name: 'x.json', option: 'default' })).toThrow(/cannot be selected/)
		put(skill, 'assets/x.json', 'skill\n')
		expect(selectAsset(layers, { root, home, name: 'x.json', option: 'default' }).after).toMatchObject({
			content: 'skill\n',
		})
	})
})
