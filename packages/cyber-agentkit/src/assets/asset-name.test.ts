import { describe, expect, it } from 'vitest'
import { formatOfAssetFile, isBinaryAsset, parseAssetName, parseFullAssetName } from './asset-name.js'

describe('asset name', () => {
	it('E1: a file name ending in a bare-name extension is a full file name', () => {
		for (const name of ['x.md', 'x.json', 'x.yaml', 'x.yml', 'x.toml', 'x.txt', 'my_x.json', 'plugin-a/x.json']) {
			expect(parseAssetName(name), name).toMatchObject({ fullName: 'always' })
			expect(parseAssetName(name).invalid, name).toBeUndefined()
		}
	})

	it('E2: another name with a dot is a full file name only when held, and says when it is no bare name', () => {
		expect(parseAssetName('a.b')).toEqual({ raw: 'a.b', name: 'a.b', fullName: 'when-held', notBare: undefined })
		expect(parseAssetName('a_b.bat').notBare).toMatch(/not an asset name/)
		expect(parseAssetName('rules.default').notBare).toMatch(/default file/)
	})

	it('E3: a name with no dot, or ending .select, is never a full file name', () => {
		for (const name of ['x', 'x.select', 'x.json.select']) expect(parseAssetName(name).fullName, name).toBeUndefined()
		// Only `.select` names a selection file, so another case of it is a file name like any other.
		expect(parseAssetName('x.SELECT').fullName).toBe('when-held')
	})

	it('E4: any other character, a deeper folder, or `..` as a part is an invalid name', () => {
		for (const name of ['-x.json', '.env.json', 'a b.json', 'a:b.bat', '../x.json', 'a/b/x.json', 'p/..', 'x\\y.json'])
			expect(parseAssetName(name).invalid, name).toBeDefined()
	})

	it('E5: a text file of another extension is txt, and a zero byte makes a file binary', () => {
		expect(formatOfAssetFile('x.bat')).toBe('txt')
		expect(formatOfAssetFile('LICENSE')).toBe('txt')
		expect(formatOfAssetFile('x.md')).toBe('markdown')
		expect(isBinaryAsset(Buffer.from('text'))).toBe(false)
		expect(isBinaryAsset(Buffer.from([1, 0]))).toBe(true)
	})

	it('E6: a name asked for as a full one has no bare name to fall back to', () => {
		for (const name of ['x.md', 'a.b', 'plugin-a/x.json', 'x.default.md'])
			expect(parseFullAssetName(name), name).toMatchObject({ fullName: 'always' })
		for (const name of ['x', 'x.select', '../x.md', 'a/b/c.md', '.env', ''])
			expect(parseFullAssetName(name), name).toBeUndefined()
	})
})
