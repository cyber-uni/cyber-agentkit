import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createWorkspace, type Workspace } from './workspace.js'
import { markdownFiles } from './workspace-files.js'

const rules = '<!-- ail 0.1 -->\n\n# Rules\n\n- **R4** The report is a CSV file.\n'
const citing = '<!-- ail 0.1; depends: rules.md#R4 -->\n\n# T\n'

let root: string
let workspace: Workspace
const failures: unknown[] = []

const at = (path: string) => join(root, path)
function write(path: string, text: string) {
	mkdirSync(dirname(at(path)), { recursive: true })
	writeFileSync(at(path), text)
}
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'pipe' })
const names = (files: readonly string[]) => files.map((file) => relative(root, file).replace(/\\/g, '/')).sort()
/** The files that cite R4 of `rules.md`. */
async function cited() {
	const index = await workspace.settled()
	const r4 = index.find(at('rules.md'), 'R4')
	return r4 && names(index.citationsOf(at('rules.md'), r4.idPath).map(({ file }) => file))
}
const indexed = async () => names((await workspace.settled()).files())

beforeEach(() => {
	root = mkdtempSync(join(realpathSync.native(tmpdir()), 'ail-ws-'))
	failures.length = 0
	workspace = createWorkspace((error) => failures.push(error))
})
afterEach(async () => {
	await workspace.settled()
	rmSync(root, { recursive: true, force: true })
	expect(failures).toEqual([])
})

it('answers from files that are not open, and leaves out one that does not opt in', async () => {
	git('init', '-q')
	write('rules.md', rules)
	write('docs/a.md', citing.replace('rules.md', '../rules.md'))
	write('README.md', citing.replace('<!-- ail 0.1; ', '<!-- '))
	workspace.setFolders([root])
	expect(await cited()).toEqual(['docs/a.md'])
	expect(await indexed()).toEqual(['docs/a.md', 'rules.md'])
})

it('follows a file that is changed, added, renamed, and deleted', async () => {
	git('init', '-q')
	write('rules.md', rules)
	write('a.md', citing)
	workspace.setFolders([root])
	expect(await cited()).toEqual(['a.md'])
	write('b.md', citing)
	workspace.changed([at('b.md')])
	expect(await cited()).toEqual(['a.md', 'b.md'])
	write('a.md', citing.replace('#R4', ''))
	workspace.changed([at('a.md')])
	expect(await cited()).toEqual(['b.md'])
	renameSync(at('b.md'), at('c.md'))
	workspace.changed([at('b.md'), at('c.md')])
	expect(await cited()).toEqual(['c.md'])
	rmSync(at('c.md'))
	workspace.changed([at('c.md')])
	expect(await cited()).toEqual([])
})

it.each([true, false])('follows a folder told of alone (in a repository: %s)', async (repository) => {
	if (repository) git('init', '-q')
	write('rules.md', rules)
	write('old/deep/a.md', citing.replace('rules.md', '../../rules.md'))
	workspace.setFolders([root])
	expect(await cited()).toEqual(['old/deep/a.md'])
	renameSync(at('old'), at('new'))
	workspace.changed([at('old'), at('new')])
	expect(await cited()).toEqual(['new/deep/a.md'])
	rmSync(at('new'), { recursive: true })
	workspace.changed([at('new')])
	expect(await cited()).toEqual([])
})

it('reads the text of an open file from the editor, and the saved one again once it closes', async () => {
	write('rules.md', rules)
	write('a.md', citing)
	workspace.setFolders([root])
	expect(await cited()).toEqual(['a.md'])
	workspace.open(at('a.md'), citing.replace('#R4', '#R9'))
	expect(await cited()).toEqual([])
	// A change on disk does not reach the document the editor holds.
	workspace.changed([at('a.md')])
	expect(await cited()).toEqual([])
	workspace.open(at('unsaved.md'), citing)
	expect(await cited()).toEqual(['unsaved.md'])
	workspace.close(at('unsaved.md'))
	workspace.close(at('a.md'))
	expect(await cited()).toEqual(['a.md'])
})

it('holds to the editor’s text for a file opened while the index is built', async () => {
	write('rules.md', rules)
	for (let i = 0; i < 20; i++) write(`many/${i}.md`, citing.replace('rules.md', '../rules.md'))
	workspace.setFolders([root])
	for (let i = 0; i < 20; i++) workspace.open(at(`many/${i}.md`), '<!-- ail 0.1 -->\n')
	expect(await cited()).toEqual([])
})

it('skips `node_modules` and what Git ignores, and follows a change to what it ignores', async () => {
	git('init', '-q')
	write('rules.md', rules)
	write('.gitignore', 'out/\n*.local.md\n!keep.local.md\n')
	for (const path of [
		'node_modules/p/a.md',
		'sub/node_modules/p/a.md',
		'out/a.md',
		'x.local.md',
		'keep.local.md',
		'b.md',
	])
		write(path, citing)
	// Tracked or not, a package's own files are no part of the workspace.
	git('add', '-f', 'sub/node_modules/p/a.md')
	workspace.setFolders([root])
	expect(await indexed()).toEqual(['b.md', 'keep.local.md', 'rules.md'])
	workspace.changed([at('out/a.md'), at('node_modules/p/a.md'), at('out')])
	expect(await indexed()).toEqual(['b.md', 'keep.local.md', 'rules.md'])
	write('.gitignore', 'b.md\n')
	workspace.changed([at('.gitignore')])
	expect(await indexed()).toEqual(['keep.local.md', 'out/a.md', 'rules.md', 'x.local.md'])
})

it('lists by Git’s rules in each repository under a folder that is none', async () => {
	write('a.md', citing)
	write('node_modules/p/a.md', citing)
	write('repo/.gitignore', 'out/\n')
	write('repo/a.md', citing)
	write('repo/out/a.md', citing)
	execFileSync('git', ['init', '-q', at('repo')])
	expect(names(await markdownFiles(root))).toEqual(['a.md', 'repo/a.md'])
	expect(names(await markdownFiles(root, [at('repo/out/a.md'), at('repo/a.md'), at('a.md')]))).toEqual([
		'a.md',
		'repo/a.md',
	])
})

it('runs no command that the repository names', async () => {
	git('init', '-q')
	write('a.md', citing)
	git('config', 'core.fsmonitor', `touch ${at('ran')}; false`)
	expect(names(await markdownFiles(root))).toEqual(['a.md'])
	expect(() => realpathSync(at('ran'))).toThrow()
})

it('knows a link and the file it leads to as one', async () => {
	git('init', '-q')
	write('rules.md', rules)
	write('a.md', citing.replace('rules.md', 'link.md'))
	symlinkSync('rules.md', at('link.md'))
	symlinkSync('a.md', at('b.md'))
	workspace.setFolders([root])
	expect(await cited()).toEqual(['a.md'])
	workspace.open(at('link.md'), rules.replace('R4', 'R5'))
	expect(await cited()).toBeUndefined()
})

it('answers the ids of one file, also one outside the workspace, while the rest is being indexed', async () => {
	write('in/a.md', citing)
	write('rules.md', rules)
	workspace.setFolders([at('in')])
	const ids = async () => (await workspace.idsIn(at('rules.md'))).map(({ id }) => id)
	expect(await ids()).toEqual(['rules', 'R4'])
	workspace.open(at('rules.md'), rules.replace('R4', 'R5'))
	expect(await ids()).toEqual(['rules', 'R5'])
	expect(await workspace.idsIn(at('nowhere.md'))).toEqual([])
})
