import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AssetError, deleteAsset, listAssets, showAsset, writeAsset } from './skill-assets.js'

function repo() {
	const root = mkdtempSync(join(tmpdir(), 'skill-assets-'))
	mkdirSync(join(root, '.git'))
	const skill = join(root, 'skills', 'demo')
	mkdirSync(skill, { recursive: true })
	writeFileSync(join(skill, 'SKILL.md'), '---\nname: demo\ndescription: d\n---\n')
	return { root, skill }
}

function code(run: () => unknown): string | undefined {
	try {
		run()
	} catch (error) {
		return error instanceof AssetError ? error.code : 'other'
	}
	return undefined
}

describe('asset (R1 to R7)', () => {
	it('creates, lists, shows, updates, and deletes (R1, R3, R4)', () => {
		const { root, skill } = repo()
		expect(listAssets(skill, root)).toEqual([])
		writeAsset('create', skill, root, 'data/rules.json', '{"a":1}')
		writeAsset('create', skill, root, 'a.txt', 'hi')
		expect(listAssets(skill, root)).toEqual([
			{ path: 'a.txt', bytes: 2 },
			{ path: 'data/rules.json', bytes: 7 },
		])
		expect(showAsset(skill, root, 'data/rules.json')).toBe('{"a":1}')
		writeAsset('update', skill, root, 'a.txt', 'hello')
		expect(showAsset(skill, root, 'a.txt')).toBe('hello')
		deleteAsset(skill, root, 'data/rules.json')
		expect(existsSync(join(skill, 'assets', 'data'))).toBe(false)
		expect(existsSync(join(skill, 'assets'))).toBe(true)
	})

	it('refuses create over a file and update of a missing one (R3)', () => {
		const { root, skill } = repo()
		writeAsset('create', skill, root, 'a.txt', 'x')
		expect(code(() => writeAsset('create', skill, root, 'a.txt', 'y'))).toBe('exists')
		expect(code(() => writeAsset('update', skill, root, 'b.txt', 'y'))).toBe('no-file')
		expect(code(() => deleteAsset(skill, root, 'b.txt'))).toBe('no-file')
	})

	it('refuses paths that leave assets/ (R2)', () => {
		const { root, skill } = repo()
		for (const path of ['../SKILL.md', '/etc/passwd', 'a//b', 'a\\b', '']) {
			expect(code(() => showAsset(skill, root, path))).toBe('path-invalid')
		}
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		writeFileSync(join(outside, 'secret'), 's')
		mkdirSync(join(skill, 'assets'))
		symlinkSync(outside, join(skill, 'assets', 'link'))
		expect(code(() => showAsset(skill, root, 'link/secret'))).toBe('path-invalid')
		expect(listAssets(skill, root)).toEqual([])
	})

	it('refuses a folder that is not a skill, and a write outside the repository (R5)', () => {
		const { root, skill } = repo()
		expect(code(() => listAssets(root, root))).toBe('folder-invalid')
		const other = mkdtempSync(join(tmpdir(), 'elsewhere-'))
		writeFileSync(join(other, 'SKILL.md'), '---\nname: x\ndescription: d\n---\n')
		expect(code(() => writeAsset('create', other, root, 'a.txt', 'x'))).toBe('folder-invalid')
		expect(skill).toBeTruthy()
	})

	it('refuses to show a binary file (UC1.4)', () => {
		const { root, skill } = repo()
		mkdirSync(join(skill, 'assets'))
		writeFileSync(join(skill, 'assets', 'p.bin'), Buffer.from([1, 0, 2]))
		expect(code(() => showAsset(skill, root, 'p.bin'))).toBe('binary')
	})
})

describe('a link under assets/ (R2)', () => {
	function linked() {
		const made = repo()
		const assets = join(made.skill, 'assets')
		mkdirSync(assets)
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		return { ...made, assets, outside }
	}

	it('E1: refuses a write through a dangling link that leaves assets/, and writes nothing', () => {
		const { root, skill, assets, outside } = linked()
		const target = join(outside, 'new')
		symlinkSync(target, join(assets, 'a.txt'))
		expect(code(() => writeAsset('create', skill, root, 'a.txt', 'x'))).toBe('path-invalid')
		expect(code(() => writeAsset('update', skill, root, 'a.txt', 'x'))).toBe('path-invalid')
		expect(code(() => deleteAsset(skill, root, 'a.txt'))).toBe('path-invalid')
		expect(existsSync(target)).toBe(false)
		expect(lstatSync(join(assets, 'a.txt')).isSymbolicLink()).toBe(true)
	})

	it('E1: follows a chain of relative links, and refuses one below a linked folder whose target is missing', () => {
		const { root, skill, assets, outside } = linked()
		symlinkSync('second', join(assets, 'first'))
		symlinkSync('../../../../missing', join(assets, 'second'))
		symlinkSync(join(outside, 'none', 'deeper'), join(assets, 'folder'))
		expect(code(() => writeAsset('create', skill, root, 'first', 'x'))).toBe('path-invalid')
		expect(code(() => writeAsset('create', skill, root, 'folder/a.txt', 'x'))).toBe('path-invalid')
		expect(existsSync(join(root, 'missing'))).toBe(false)
		expect(existsSync(join(outside, 'none'))).toBe(false)
	})

	it('E1: refuses links that loop', () => {
		const { root, skill, assets } = linked()
		symlinkSync('b', join(assets, 'a'))
		symlinkSync('a', join(assets, 'b'))
		expect(code(() => writeAsset('create', skill, root, 'a', 'x'))).toBe('path-invalid')
	})

	it('E2: refuses every write when assets/ itself leads out of the repository', () => {
		const { root, skill } = repo()
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		writeFileSync(join(outside, 'kept'), 'k')
		symlinkSync(outside, join(skill, 'assets'))
		expect(code(() => writeAsset('create', skill, root, 'a.txt', 'x'))).toBe('path-invalid')
		expect(code(() => writeAsset('update', skill, root, 'kept', 'x'))).toBe('path-invalid')
		expect(code(() => deleteAsset(skill, root, 'kept'))).toBe('path-invalid')
		expect(existsSync(join(outside, 'a.txt'))).toBe(false)
		expect(readFileSync(join(outside, 'kept'), 'utf8')).toBe('k')
	})

	it('E2: refuses a write when assets/ is a dangling link out of the repository', () => {
		const { root, skill } = repo()
		const outside = join(mkdtempSync(join(tmpdir(), 'outside-')), 'none')
		symlinkSync(outside, join(skill, 'assets'))
		expect(code(() => writeAsset('create', skill, root, 'a.txt', 'x'))).toBe('path-invalid')
		expect(existsSync(outside)).toBe(false)
	})

	it('E3: create never writes through a link that stays inside assets/', () => {
		const { root, skill, assets } = linked()
		symlinkSync('target', join(assets, 'a.txt'))
		expect(code(() => writeAsset('create', skill, root, 'a.txt', 'x'))).toBe('exists')
		expect(existsSync(join(assets, 'target'))).toBe(false)
	})

	it('E4: update writes to the file a link inside assets/ links to', () => {
		const { root, skill, assets } = linked()
		writeFileSync(join(assets, 'target'), 'old')
		symlinkSync('target', join(assets, 'a.txt'))
		writeAsset('update', skill, root, 'a.txt', 'new')
		expect(readFileSync(join(assets, 'target'), 'utf8')).toBe('new')
	})
})
