import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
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

	it('E13: a bare name refuses an option whose file is empty, saying so, and lists no such option', () => {
		const { root, home, skill, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', ' \n\t\n')
		put(pluginB, 'assets/x.json', 'b\n')
		put(skill, 'assets/x.json', '')
		const select = (option: string) => () => selectAsset(layers, { root, home, name: 'x', option })
		expect(select('plugin-a')).toThrow(
			expect.objectContaining({
				code: 'option-invalid',
				message: '"plugin-a" cannot be selected for "x": its file is empty. Options: plugin-b.',
			}),
		)
		expect(select('default')).toThrow(/its file is empty\. Options: plugin-b\./)
		expect(select('plugin-c')).toThrow(/Options: plugin-b\./)
		put(pluginB, 'assets/x.json', '')
		expect(select('plugin-b')).toThrow(/its file is empty\. Options: none, every file that holds it is empty\./)
	})

	it('E13: a full file name still selects an empty file', () => {
		const { root, home, pluginA, pluginB, layers } = assetSetup()
		put(pluginA, 'assets/x.json', '')
		put(pluginB, 'assets/x.json', 'b\n')
		const chosen = selectAsset(layers, { root, home, name: 'x.json', option: 'plugin-a' })
		expect(chosen.after).toMatchObject({ status: 'found', content: '', warnings: [] })
	})
})

describe('select asset through links', () => {
	function setup() {
		const made = assetSetup()
		put(made.pluginA, 'assets/x.json', 'a\n')
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		const select = (scope: 'project' | 'user', clear = false) =>
			selectAsset(made.layers, {
				root: made.root,
				home: made.home,
				name: 'x.json',
				scope,
				...(clear ? { clear } : { option: 'plugin-a' }),
			})
		return { ...made, outside, select }
	}
	const refused = expect.objectContaining({ code: 'path-invalid' })

	it('E2: never writes a project selection through a link that leaves the repository', () => {
		const existing = setup()
		const target = put(existing.outside, 'kept', 'k')
		mkdirSync(join(existing.root, '.agents/assets'), { recursive: true })
		symlinkSync(target, join(existing.root, '.agents/assets/x.json.select'))
		expect(() => existing.select('project')).toThrow(refused)
		expect(readFileSync(target, 'utf8')).toBe('k')

		const dangling = setup()
		mkdirSync(join(dangling.root, '.agents/assets'), { recursive: true })
		symlinkSync(join(dangling.outside, 'none'), join(dangling.root, '.agents/assets/x.json.select'))
		expect(() => dangling.select('project')).toThrow(refused)
		expect(existsSync(join(dangling.outside, 'none'))).toBe(false)

		const folder = setup()
		symlinkSync(folder.outside, join(folder.root, '.agents'))
		expect(() => folder.select('project')).toThrow(refused)
		expect(existsSync(join(folder.outside, 'assets'))).toBe(false)
	})

	it('E2: never clears a project selection a link leads out of the repository', () => {
		const folder = setup()
		const target = put(folder.outside, 'assets/x.json.select', 'plugin-a\n')
		symlinkSync(folder.outside, join(folder.root, '.agents'))
		expect(() => folder.select('project', true)).toThrow(refused)
		expect(existsSync(target)).toBe(true)

		const file = setup()
		const kept = put(file.outside, 'kept', 'plugin-a\n')
		const link = join(file.root, '.agents/assets/x.json.select')
		mkdirSync(join(link, '..'), { recursive: true })
		symlinkSync(kept, link)
		expect(() => file.select('project', true)).toThrow(refused)
		expect(lstatSync(link).isSymbolicLink()).toBe(true)
	})

	it('E3: follows a link in the user folder to wherever it leads', () => {
		const { home, outside, select } = setup()
		mkdirSync(join(home, '.agents/assets'), { recursive: true })
		symlinkSync(join(outside, 'chosen'), join(home, '.agents/assets/x.json.select'))
		select('user')
		expect(readFileSync(join(outside, 'chosen'), 'utf8')).toBe('plugin-a\n')
		select('user', true)
		expect(existsSync(join(home, '.agents/assets/x.json.select'))).toBe(false)
	})

	it('E4: never writes or clears a project selection a link leads into .git or node_modules', () => {
		for (const to of ['.git', 'node_modules/pkg']) {
			const { root, select } = setup()
			const target = put(root, `${to}/x.json.select`, 'plugin-a\n')
			mkdirSync(join(root, '.agents'))
			symlinkSync(join(root, to), join(root, '.agents/assets'))
			expect(() => select('project', true)).toThrow(refused)
			expect(existsSync(target)).toBe(true)
			expect(() => select('project')).toThrow(refused)
		}

		const { root, select } = setup()
		mkdirSync(join(root, '.git/hooks'), { recursive: true })
		mkdirSync(join(root, '.agents/assets'), { recursive: true })
		symlinkSync(join(root, '.git/hooks/x'), join(root, '.agents/assets/x.json.select'))
		expect(() => select('project')).toThrow(refused)
		expect(existsSync(join(root, '.git/hooks/x'))).toBe(false)
	})

	it('E5: refuses a dangling link whose target has no parent folder, naming the link', () => {
		for (const at of ['.agents/assets/x.json.select', '.agents/assets']) {
			const { home, outside, select } = setup()
			const link = join(home, at)
			mkdirSync(join(link, '..'), { recursive: true })
			symlinkSync(join(outside, 'none', 'chosen'), link)
			expect(() => select('user')).toThrow(
				expect.objectContaining({ code: 'path-invalid', message: expect.stringContaining(link) }),
			)
			expect(existsSync(join(outside, 'none'))).toBe(false)
		}
	})

	it('E12: refuses a project folder that is a link to a folder that does not exist', () => {
		const { root, select } = setup()
		mkdirSync(join(root, '.agents'))
		symlinkSync('../shared', join(root, '.agents/assets'))
		expect(() => select('project')).toThrow(
			expect.objectContaining({
				code: 'path-invalid',
				message: expect.stringContaining(join(root, '.agents/assets')),
			}),
		)
		expect(existsSync(join(root, 'shared'))).toBe(false)
	})
})

describe('select asset: the folders and the repository of the link checks', () => {
	function setup() {
		const made = assetSetup()
		put(made.pluginA, 'assets/x.json', 'a\n')
		const select = (args: { root?: string; home?: string; scope?: 'project' | 'user'; clear?: boolean } = {}) =>
			selectAsset(made.layers, {
				root: args.root ?? made.root,
				home: args.home ?? made.home,
				name: 'x.json',
				scope: args.scope ?? 'project',
				...(args.clear ? { clear: true } : { option: 'plugin-a' }),
			})
		return { ...made, select }
	}
	const refused = expect.objectContaining({ code: 'path-invalid' })

	it('E6: refuses a selection that reaches .git or node_modules when that folder is a link', () => {
		for (const [name, real] of [
			['.git', '.gd'],
			['node_modules', '.cache/nm'],
		] as const) {
			const { root, select } = setup()
			if (name === '.git') rmdirSync(join(root, '.git'))
			const target = put(root, `${real}/x.json.select`, 'plugin-a\n')
			symlinkSync(real, join(root, name))
			mkdirSync(join(root, '.agents'))
			symlinkSync(`../${name}`, join(root, '.agents/assets'))
			expect(() => select({ clear: true })).toThrow(refused)
			expect(() => select()).toThrow(refused)
			expect(existsSync(target)).toBe(true)
		}
	})

	it('E7: takes the git folder above a nested workspace root as the repository', () => {
		const { root, select } = setup()
		put(root, 'nested/package.json', '{"workspaces":[]}')
		mkdirSync(join(root, 'shared'))
		mkdirSync(join(root, 'nested/.agents'))
		symlinkSync(join(root, 'shared'), join(root, 'nested/.agents/assets'))
		select({ root: join(root, 'nested') })
		expect(readFileSync(join(root, 'shared/x.json.select'), 'utf8')).toBe('plugin-a\n')
	})

	it('E8: follows links in the home folder, whose project folder is the user one', () => {
		const { home, select } = setup()
		const outside = mkdtempSync(join(tmpdir(), 'outside-'))
		mkdirSync(join(home, '.agents'))
		symlinkSync(outside, join(home, '.agents/assets'))
		select({ root: home, home })
		expect(readFileSync(join(outside, 'x.json.select'), 'utf8')).toBe('plugin-a\n')
	})

	it('E9: follows the links of the root before looking for the repository', () => {
		const { root, select } = setup()
		mkdirSync(join(root, 'sub/.agents'), { recursive: true })
		mkdirSync(join(root, 'shared'))
		symlinkSync(join(root, 'shared'), join(root, 'sub/.agents/assets'))
		const linked = join(mkdtempSync(join(tmpdir(), 'linked-')), 'sub')
		symlinkSync(join(root, 'sub'), linked)
		select({ root: linked })
		expect(existsSync(join(root, 'shared/x.json.select'))).toBe(true)
	})

	it('E10: clears a selection link that dangles, and leaves what it names alone', () => {
		for (const scope of ['project', 'user'] as const) {
			const { root, home, select } = setup()
			const link = join(scope === 'user' ? home : root, '.agents/assets/x.json.select')
			mkdirSync(join(link, '..'), { recursive: true })
			symlinkSync(join(root, 'none'), link)
			expect(select({ scope, clear: true }).cleared).toBe(true)
			expect(() => lstatSync(link)).toThrow()
		}
	})
})

describe('select asset below a nested tool folder', () => {
	it('E11: refuses a selection a link takes to a place inside node_modules at any depth', () => {
		const made = assetSetup()
		put(made.pluginA, 'assets/x.json', 'a\n')
		const root = join(made.root, 'packages/a/node_modules/x')
		mkdirSync(join(root, '.agents'), { recursive: true })
		mkdirSync(join(root, 'store'))
		symlinkSync('../store', join(root, '.agents/assets'))
		expect(() => selectAsset(made.layers, { root, home: made.home, name: 'x.json', option: 'plugin-a' })).toThrow(
			expect.objectContaining({ code: 'path-invalid' }),
		)
		expect(existsSync(join(root, 'store/x.json.select'))).toBe(false)
	})
})
