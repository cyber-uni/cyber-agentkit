import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { assetSetup, binaryBytes, put } from './asset.fixtures.js'
import { copyAsset } from './copy-asset.js'

describe('copy asset', () => {
	it('E1: copies the bytes of the source file to a file of the same name', () => {
		const { root, home, skill, layers } = assetSetup()
		put(skill, 'assets/logo.png', binaryBytes)
		const done = copyAsset(layers, { root, home, name: 'logo.png', scope: 'project', copy: 'default' })
		expect(done.path).toBe(join(root, '.agents/assets/logo.png'))
		expect(readFileSync(done.path)).toEqual(binaryBytes)
	})

	it('E2: a full file name is refused only over a file of that name, a bare name over any file it finds', () => {
		const { root, home, skill, layers } = assetSetup()
		put(skill, 'assets/x.json', '{}\n')
		put(root, '.agents/assets/x.yaml', 'a: 1\n')
		expect(() => copyAsset(layers, { root, home, name: 'x', scope: 'project', copy: 'default' })).toThrow(
			/already exists/,
		)
		const args = { root, home, name: 'x.json', scope: 'project', copy: 'default' }
		expect(copyAsset(layers, args).path).toBe(join(root, '.agents/assets/x.json'))
		expect(() => copyAsset(layers, args)).toThrow(/already exists/)
	})

	it('E3: refuses the managed tier as a source for a full file name too', () => {
		const { root, home, layers } = assetSetup()
		expect(() => copyAsset(layers, { root, home, name: 'x.json', scope: 'project', copy: 'managed' })).toThrow(
			expect.objectContaining({ code: 'managed-copy-refused' }),
		)
	})
})
