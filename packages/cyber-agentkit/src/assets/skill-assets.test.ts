import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmdirSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs'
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

	it('refuses to show a binary file (asset#UC1.4)', () => {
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

describe('a link into .git or node_modules (R2)', () => {
	it('E5: refuses every write when assets/ links into .git or node_modules, in any case of letters', () => {
		for (const name of ['.git/kept', '.GIT', 'vendor/Node_Modules/pkg']) {
			const { root, skill } = repo()
			const folder = join(root, name)
			mkdirSync(folder, { recursive: true })
			writeFileSync(join(folder, 'config'), 'k')
			symlinkSync(folder, join(skill, 'assets'))
			expect(code(() => writeAsset('create', skill, root, 'new', 'x'))).toBe('path-invalid')
			expect(code(() => writeAsset('update', skill, root, 'config', 'x'))).toBe('path-invalid')
			expect(code(() => deleteAsset(skill, root, 'config'))).toBe('path-invalid')
			expect(existsSync(join(folder, 'new'))).toBe(false)
			expect(readFileSync(join(folder, 'config'), 'utf8')).toBe('k')
		}
	})

	it('E5: refuses a file link into .git', () => {
		const { root, skill } = repo()
		mkdirSync(join(root, '.git', 'hooks'))
		mkdirSync(join(skill, 'assets'))
		symlinkSync(join(root, '.git', 'hooks', 'x'), join(skill, 'assets', 'a'))
		expect(code(() => writeAsset('create', skill, root, 'a', 'x'))).toBe('path-invalid')
		expect(existsSync(join(root, '.git', 'hooks', 'x'))).toBe(false)
	})

	it('E6: writes to a folder of either name that no link leads to', () => {
		const { root, skill } = repo()
		writeAsset('create', skill, root, 'node_modules/a', 'x')
		writeAsset('create', skill, root, '.git/a', 'x')
		writeAsset('update', skill, root, 'node_modules/a', 'y')
		expect(readFileSync(join(skill, 'assets', 'node_modules', 'a'), 'utf8')).toBe('y')
	})

	it('E6: follows a link that stays inside the repository and leads to neither', () => {
		const { root, skill } = repo()
		mkdirSync(join(root, 'shared'))
		symlinkSync(join(root, 'shared'), join(skill, 'assets'))
		writeAsset('create', skill, root, 'a', 'x')
		expect(readFileSync(join(root, 'shared', 'a'), 'utf8')).toBe('x')
	})

	it('E7: serves a path through a linked folder that stays inside assets/, and lists none of it', () => {
		const { root, skill } = repo()
		const assets = join(skill, 'assets')
		mkdirSync(join(assets, 'real'), { recursive: true })
		symlinkSync('real', join(assets, 'linked'))
		writeAsset('create', skill, root, 'linked/a', 'x')
		writeAsset('update', skill, root, 'linked/a', 'y')
		expect(showAsset(skill, root, 'linked/a')).toBe('y')
		expect(listAssets(skill, root)).toEqual([{ path: 'real/a', bytes: 1 }])
		deleteAsset(skill, root, 'linked/a')
		expect(listAssets(skill, root)).toEqual([])
	})
})

describe('the folders a link may not lead into (R97)', () => {
	/** A repository whose `.git` and `node_modules` each hold a file, with a way to see that nothing wrote there. */
	function tools() {
		const made = repo()
		for (const file of ['.git/config', 'node_modules/pkg/i.js']) {
			mkdirSync(join(made.root, file, '..'), { recursive: true })
			writeFileSync(join(made.root, file), 'k')
		}
		const refuses = (create: string, held: string) => {
			expect(code(() => writeAsset('create', made.skill, made.root, create, 'x'))).toBe('path-invalid')
			expect(code(() => writeAsset('update', made.skill, made.root, held, 'x'))).toBe('path-invalid')
			expect(code(() => deleteAsset(made.skill, made.root, held))).toBe('path-invalid')
		}
		return { ...made, refuses }
	}

	it('E8: refuses a path below a linked assets/ that reaches .git or node_modules', () => {
		const { root, skill, refuses } = tools()
		symlinkSync('../..', join(skill, 'assets'))
		refuses('.git/hooks/pre-commit', '.git/config')
		refuses('.GIT/new', '.git/config')
		refuses('node_modules/new', 'node_modules/pkg/i.js')
		expect(existsSync(join(root, '.git/hooks'))).toBe(false)
		expect(readFileSync(join(root, '.git/config'), 'utf8')).toBe('k')
		expect(readFileSync(join(root, 'node_modules/pkg/i.js'), 'utf8')).toBe('k')
	})

	it('E9: refuses them when .git or node_modules is itself a link to another folder of the repository', () => {
		for (const [name, real] of [
			['.git', '.gd'],
			['node_modules', '.cache/nm'],
		] as const) {
			const { root, skill, refuses } = linkedTool(name, real)
			symlinkSync(`../../${name}`, join(skill, 'assets'))
			refuses('new', 'held')
			expect(existsSync(join(root, real, 'new'))).toBe(false)
			expect(readFileSync(join(root, real, 'held'), 'utf8')).toBe('k')
		}
	})

	function linkedTool(name: string, real: string) {
		const made = repo()
		renameSync(join(made.root, '.git'), join(made.root, '.kept'))
		if (name !== '.git') renameSync(join(made.root, '.kept'), join(made.root, '.git'))
		mkdirSync(join(made.root, real), { recursive: true })
		writeFileSync(join(made.root, real, 'held'), 'k')
		symlinkSync(real, join(made.root, name))
		const refuses = (create: string, held: string) => {
			expect(code(() => writeAsset('create', made.skill, made.root, create, 'x'))).toBe('path-invalid')
			expect(code(() => writeAsset('update', made.skill, made.root, held, 'x'))).toBe('path-invalid')
			expect(code(() => deleteAsset(made.skill, made.root, held))).toBe('path-invalid')
		}
		return { ...made, refuses }
	}

	it('E10: writes through a link that goes by node_modules to a workspace folder', () => {
		const { root, skill } = repo()
		mkdirSync(join(root, 'packages/p'), { recursive: true })
		mkdirSync(join(root, 'node_modules'))
		symlinkSync('../packages/p', join(root, 'node_modules/p'))
		symlinkSync('../../node_modules/p', join(skill, 'assets'))
		writeAsset('create', skill, root, 'a', 'x')
		expect(readFileSync(join(root, 'packages/p/a'), 'utf8')).toBe('x')
	})

	it("E10: refuses a worktree's git folder, which is outside the repository", () => {
		const { root, skill } = repo()
		const gitDir = mkdtempSync(join(tmpdir(), 'gitdir-'))
		rmdirSync(join(root, '.git'))
		writeFileSync(join(root, '.git'), `gitdir: ${gitDir}\n`)
		symlinkSync(gitDir, join(skill, 'assets'))
		expect(code(() => writeAsset('create', skill, root, 'a', 'x'))).toBe('path-invalid')
		expect(existsSync(join(gitDir, 'a'))).toBe(false)
	})
})

describe('the repository of the link checks (K11)', () => {
	it('E11: is the git folder above a nested workspace root', () => {
		const { root } = repo()
		const nested = join(root, 'nested')
		const skill = join(nested, 'skills', 'demo')
		mkdirSync(skill, { recursive: true })
		writeFileSync(join(nested, 'package.json'), '{"workspaces":[]}')
		writeFileSync(join(skill, 'SKILL.md'), '---\nname: demo\ndescription: d\n---\n')
		mkdirSync(join(root, 'shared'))
		symlinkSync(join(root, 'shared'), join(skill, 'assets'))
		writeAsset('create', skill, nested, 'a', 'x')
		expect(readFileSync(join(root, 'shared', 'a'), 'utf8')).toBe('x')
	})
})

describe('a create below a dangling link (R98)', () => {
	it('E12: is refused, naming the link, when assets/ or a folder inside it dangles in bounds', () => {
		for (const [at, to, path] of [
			['assets', '../../shared', 'a'],
			['assets/folder', 'none', 'folder/a'],
		] as const) {
			const { root, skill } = repo()
			const link = join(skill, at)
			mkdirSync(join(link, '..'), { recursive: true })
			symlinkSync(to, link)
			expect(() => writeAsset('create', skill, root, path, 'x')).toThrow(
				expect.objectContaining({ code: 'path-invalid', message: expect.stringContaining(link) }),
			)
		}
	})
})

describe('a tool folder nested in the repository (R97)', () => {
	it('E13: refuses a linked path that reaches node_modules or .git at any depth', () => {
		const { root, skill } = repo()
		for (const file of ['packages/a/node_modules/x/i.js', 'sub/.git/config', 'sub/.GIT2/.Git/config']) {
			mkdirSync(join(root, file, '..'), { recursive: true })
			writeFileSync(join(root, file), 'k')
		}
		symlinkSync('../..', join(skill, 'assets'))
		for (const file of ['packages/a/node_modules/x/i.js', 'sub/.git/config', 'sub/.GIT2/.Git/config']) {
			expect(code(() => writeAsset('create', skill, root, `${file}.new`, 'x'))).toBe('path-invalid')
			expect(code(() => writeAsset('update', skill, root, file, 'x'))).toBe('path-invalid')
			expect(code(() => deleteAsset(skill, root, file))).toBe('path-invalid')
			expect(readFileSync(join(root, file), 'utf8')).toBe('k')
		}
	})

	it('E14: does not count a link that only leads to the repository', () => {
		const { root, skill } = repo()
		const alias = join(mkdtempSync(join(tmpdir(), 'alias-')), 'repo')
		symlinkSync(root, alias)
		writeAsset('create', join(alias, 'skills/demo'), alias, 'node_modules/a', 'x')
		expect(readFileSync(join(skill, 'assets/node_modules/a'), 'utf8')).toBe('x')
	})
})

describe('a skill folder reached through a link (R97)', () => {
	function bridged(to: string) {
		const { root } = repo()
		const real = join(root, to)
		mkdirSync(real, { recursive: true })
		writeFileSync(join(real, 'SKILL.md'), '---\nname: demo\ndescription: d\n---\n')
		mkdirSync(join(root, '.claude/skills'), { recursive: true })
		symlinkSync(`../../${to}`, join(root, '.claude/skills/demo'))
		return { root, real, skill: join(root, '.claude/skills/demo') }
	}

	it('E15: writes a folder of either name below assets/ that no link there leads to', () => {
		const { root, real, skill } = bridged('skills/demo')
		writeAsset('create', skill, root, 'node_modules/d/f', 'x')
		writeAsset('update', skill, root, 'node_modules/d/f', 'y')
		expect(readFileSync(join(real, 'assets/node_modules/d/f'), 'utf8')).toBe('y')
		deleteAsset(skill, root, 'node_modules/d/f')
		expect(existsSync(join(real, 'assets/node_modules/d/f'))).toBe(false)
	})

	it('E16: still refuses what a link at assets/ or below leads into a tool folder, and a skill led into one', () => {
		const linked = bridged('skills/demo')
		symlinkSync('../..', join(linked.real, 'assets'))
		expect(code(() => writeAsset('create', linked.skill, linked.root, '.git/new', 'x'))).toBe('path-invalid')
		expect(code(() => writeAsset('create', linked.skill, linked.root, 'a/node_modules/new', 'x'))).toBe('path-invalid')

		for (const to of ['.git/demo', 'node_modules/demo']) {
			const { root, real, skill } = bridged(to)
			expect(code(() => writeAsset('create', skill, root, 'a', 'x'))).toMatch(/^(path|folder)-invalid$/)
			expect(existsSync(join(real, 'assets'))).toBe(false)
		}
	})
})
