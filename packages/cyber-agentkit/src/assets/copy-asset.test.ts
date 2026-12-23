import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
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

describe('copy asset through links', () => {
	function setup() {
		const made = assetSetup()
		put(made.skill, 'assets/x.json', 'skill\n')
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		const copy = (scope: 'project' | 'user') =>
			copyAsset(made.layers, { root: made.root, home: made.home, name: 'x.json', scope, copy: 'default' })
		return { ...made, outside, copy }
	}
	const refused = (code: string) => expect.objectContaining({ code })

	it('E4: refuses a project destination a link leads out of the repository, and writes nothing', () => {
		for (const at of ['.agents', '.agents/assets', '.agents/assets/x.json']) {
			const { root, outside, copy } = setup()
			const link = join(root, at)
			mkdirSync(join(link, '..'), { recursive: true })
			symlinkSync(join(outside, 'none'), link)
			expect(() => copy('project')).toThrow(refused('path-invalid'))
			expect(existsSync(join(outside, 'none'))).toBe(false)
		}
	})

	it('E4: refuses a project destination that links to a file or a folder outside the repository', () => {
		const file = setup()
		const target = put(file.outside, 'kept', 'k')
		mkdirSync(join(file.root, '.agents/assets'), { recursive: true })
		symlinkSync(target, join(file.root, '.agents/assets/x.json'))
		expect(() => file.copy('project')).toThrow(refused('path-invalid'))
		expect(readFileSync(target, 'utf8')).toBe('k')

		const folder = setup()
		symlinkSync(folder.outside, join(folder.root, '.agents'))
		expect(() => folder.copy('project')).toThrow(refused('path-invalid'))
		expect(existsSync(join(folder.outside, 'assets'))).toBe(false)
	})

	it('E5: never writes through a dangling link, in either scope', () => {
		for (const scope of ['project', 'user'] as const) {
			const { root, home, copy } = setup()
			const dir = join(scope === 'user' ? home : root, '.agents/assets')
			mkdirSync(dir, { recursive: true })
			symlinkSync(join(root, 'none'), join(dir, 'x.json'))
			expect(() => copy(scope)).toThrow(refused('exists'))
			expect(existsSync(join(root, 'none'))).toBe(false)
		}
	})

	it('E5: refuses a user folder that is a dangling link', () => {
		const { home, outside, copy } = setup()
		mkdirSync(join(home, '.agents'))
		symlinkSync(join(outside, 'none'), join(home, '.agents/assets'))
		expect(() => copy('user')).toThrow(refused('exists'))
		expect(existsSync(join(outside, 'none'))).toBe(false)
	})

	it('E6: follows a link in the user folder to wherever it leads', () => {
		const { home, outside, copy } = setup()
		mkdirSync(join(home, '.agents'))
		symlinkSync(outside, join(home, '.agents/assets'))
		copy('user')
		expect(readFileSync(join(outside, 'x.json'), 'utf8')).toBe('skill\n')
	})

	it('E4: holds the destination to the repository root, not to the folder worked in', () => {
		const { root, layers, home } = setup()
		const sub = join(root, 'sub')
		mkdirSync(join(root, 'shared'))
		mkdirSync(join(sub, '.agents'), { recursive: true })
		symlinkSync(join(root, 'shared'), join(sub, '.agents/assets'))
		copyAsset(layers, { root: sub, home, name: 'x.json', scope: 'project', copy: 'default' })
		expect(readFileSync(join(root, 'shared/x.json'), 'utf8')).toBe('skill\n')
	})

	it('E7: refuses a project destination a link leads into .git or node_modules', () => {
		for (const [at, to] of [
			['.agents/assets', '.git'],
			['.agents/assets/x.json', '.git/hooks/x'],
			['.agents', 'node_modules/pkg'],
		] as const) {
			const { root, copy } = setup()
			mkdirSync(join(root, to, '..'), { recursive: true })
			if (at !== '.agents/assets/x.json') mkdirSync(join(root, to), { recursive: true })
			mkdirSync(join(root, at, '..'), { recursive: true })
			symlinkSync(join(root, to), join(root, at))
			expect(() => copy('project')).toThrow(refused('path-invalid'))
			expect(existsSync(join(root, to, 'x.json'))).toBe(false)
			expect(existsSync(join(root, to, 'assets'))).toBe(false)
		}
	})
})

describe('copy asset in the home folder', () => {
	it('E8: follows links there, whose project folder is the user one', () => {
		const { home, skill, layers } = assetSetup()
		put(skill, 'assets/x.json', 'skill\n')
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		mkdirSync(join(home, '.agents'))
		symlinkSync(outside, join(home, '.agents/assets'))
		copyAsset(layers, { root: home, home, name: 'x.json', scope: 'project', copy: 'default' })
		expect(readFileSync(join(outside, 'x.json'), 'utf8')).toBe('skill\n')
	})
})
