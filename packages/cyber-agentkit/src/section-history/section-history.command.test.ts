import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from '../instruction-design/instruction.command.js'
import { parseHistory } from '../prose-update/history.js'
import { committedPlugin, entry, git, manifest, put, rawSectionFile, sectionFile, tempRoot } from './section-fixture.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
const roots: string[] = []
afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
const tempRootInRoots = () => {
	const root = tempRoot()
	roots.push(root)
	return root
}
const plugin = (files: Record<string, string>) => {
	const root = committedPlugin(files)
	roots.push(root)
	return root
}

async function run(format: 'text' | 'json', ...args: string[]): Promise<number> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format }).command(
		createInstructionCommand(),
	)
	try {
		const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', 'history', ...args])
		return typeof code === 'number' ? code : 0
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	}
}
const check = (root: string, format: 'text' | 'json' = 'text', base = 'base') =>
	run(format, 'check', '--base', base, '--root', root)
const retireArgs = (root: string, id: string, ...more: string[]) => [
	'retire',
	id,
	'--reason',
	'tightened',
	'--date',
	'2026-02-02',
	'--root',
	root,
	...more,
]

describe('instruction history check', () => {
	it('E1: fails a changed section with no entry, and passes once the entry is added', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n'), 'refs/b.md': sectionFile('## B\nsame\n') })
		put(root, 'refs/a.md', sectionFile('## A\nnew\n'))
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:a: error history-entry-missing/)
		expect(printed()).toMatch(/failed against base \(1 changed, 1 failing\)/)
		expect(printed()).not.toMatch(/plug:b/)
		put(root, 'refs/a.history.md', entry('## A\nold'))
		stdout.mockClear()
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/passed against base \(1 changed, 0 failing\)/)
	})

	it('E2: names an entry holding other text, and reports as json with the same shape', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'refs/a.md', sectionFile('new\n'))
		put(root, 'refs/a.history.md', entry('not it'))
		expect(await check(root, 'json')).toBe(1)
		expect(`${printed()}${errors()}`).toMatch(/history-entry-differs/)
		expect(`${printed()}${errors()}`).toMatch(/"changed"/)
	})

	it('E3: a new or removed section requires nothing', async () => {
		const root = plugin({ 'refs/gone.md': sectionFile('x\n') })
		rmSync(join(root, 'refs/gone.md'))
		put(root, 'refs/fresh.md', sectionFile('y\n'))
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed/)
	})

	it('E3: first adoption: a baseline with a manifest but no declaration passes, every section new', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'plugin.json', manifest('plug'))
		git(root, 'commit', '-qam', 'undeclared')
		git(root, 'tag', 'undeclared')
		put(root, 'plugin.json', manifest('plug', 'refs'))
		put(root, 'refs/a.md', sectionFile('new\n'))
		expect(await check(root, 'text', 'undeclared')).toBe(0)
		expect(printed()).toMatch(/passed against undeclared \(0 changed, 0 failing\)/)
	})

	it('E3: a baseline declaring a folder it does not hold passes', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'plugin.json', manifest('plug', 'gone'))
		git(root, 'commit', '-qam', 'declared')
		git(root, 'tag', 'declared')
		put(root, 'plugin.json', manifest('plug', 'refs'))
		expect(await check(root, 'text', 'declared')).toBe(0)
	})

	it('E4: a baseline manifest that does not parse fails baseline-unreadable', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'plugin.json', '{ not json')
		git(root, 'commit', '-qam', 'broken')
		git(root, 'tag', 'broken')
		put(root, 'plugin.json', manifest('plug', 'refs'))
		expect(await check(root, 'text', 'broken')).toBe(1)
		expect(errors()).toMatch(/baseline-unreadable/)
	})

	it('E4: an unreadable baseline fails baseline-unreadable, apart from a missing entry', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'refs/a.md', sectionFile('new\n'))
		expect(await check(root, 'text', 'no-such-ref')).toBe(1)
		expect(errors()).toMatch(/baseline-unreadable/)
		expect(printed()).not.toMatch(/history-entry/)
	})

	it('E5: changes no file', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'refs/a.md', sectionFile('new\n'))
		const before = git(root, 'status', '--porcelain')
		await check(root)
		const first = printed()
		stdout.mockClear()
		await check(root)
		expect(printed()).toBe(first)
		expect(git(root, 'status', '--porcelain')).toBe(before)
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toBe(sectionFile('new\n'))
	})

	it('E6: fails with the code of a manifest problem', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('x\n') })
		put(root, 'plugin.json', manifest('plug'))
		expect(await check(root)).toBe(1)
		expect(errors()).toMatch(/sections-undeclared/)
	})

	it('E6: reads the folder the manifest declares, and a baseline whose manifest declared another', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'plugin.json', manifest('plug', 'text'))
		put(root, 'text/a.md', sectionFile('new\n'))
		rmSync(join(root, 'refs'), { recursive: true })
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:a: error history-entry-missing/)
	})
})

describe('instruction history retire', () => {
	it('E12: names the section by its history key', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('x\n') })
		await run('text', ...retireArgs(root, 'a'))
		expect(printed()).toMatch(/^plug:a: retired/)
	})

	it('E9: leaves the section text', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n') })
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(0)
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toBe(sectionFile('## A\nold\n'))
	})

	it('E7: adds the current text to the history under the older entries', async () => {
		const root = plugin({
			'refs/a.md': sectionFile('## A\nold\n'),
			'refs/a.history.md': entry('## A\nolder', '2026-01-01', 'first'),
		})
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(0)
		expect(printed()).toMatch(/plug:a: retired/)
		const history = parseHistory(readFileSync(join(root, 'refs/a.history.md'), 'utf8')).entries
		expect(history[0]).toEqual({ wording: '## A\nold', date: '2026-02-02', reason: 'tightened' })
		expect(history[1]?.wording).toBe('## A\nolder')
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toBe(sectionFile('## A\nold\n'))
	})

	it('E7: creates a history file for a section with none, in a nested folder', async () => {
		const root = plugin({ 'refs/p/q.md': sectionFile('text\n') })
		expect(await run('text', ...retireArgs(root, 'p/q'))).toBe(0)
		expect(parseHistory(readFileSync(join(root, 'refs/p/q.history.md'), 'utf8')).entries[0]?.wording).toBe('# S\ntext')
	})

	it('E8: a text equal to the newest entry adds nothing', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n'), 'refs/a.history.md': entry('# S\nold') })
		const before = git(root, 'status', '--porcelain')
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(0)
		expect(printed()).toMatch(/plug:a: unchanged/)
		expect(git(root, 'status', '--porcelain')).toBe(before)
	})

	it('E10: fails on an unknown section, a bad id, and a blank reason, writing nothing', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		expect(await run('text', ...retireArgs(root, 'zzz'))).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(await run('text', ...retireArgs(root, '../a'))).not.toBe(0)
		expect(errors()).toMatch(/bad-id/)
		expect(await run('text', 'retire', 'a', '--reason', '  ', '--root', root)).not.toBe(0)
		expect(errors()).toMatch(/bad-reason/)
		expect(git(root, 'status', '--porcelain')).toBe('')
	})

	it('E11: retire, then edit, then check passes', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n') })
		await run('text', ...retireArgs(root, 'a'))
		put(root, 'refs/a.md', sectionFile('## A\nnew\n'))
		stdout.mockClear()
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/1 changed, 0 failing/)
	})
})

describe('instruction history, the P3 section format', () => {
	it('E14: editing front-matter metadata alone is no wording change', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n', 'title: One') })
		put(root, 'refs/a.md', sectionFile('## A\nold\n', 'title: Two'))
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed/)
	})

	it('E14: a file without the marker is no section, so editing it requires nothing', async () => {
		const root = plugin({ 'refs/notes.md': '# notes\n' })
		put(root, 'refs/notes.md', '# changed\n')
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed/)
	})

	it('E13: a history beside a file that lost its marker fails section-marker-lost, apart from a missing entry, changing no file', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n'), 'refs/a.history.md': entry('older') })
		put(root, 'refs/a.md', '## A\nold\n')
		const before = git(root, 'status', '--porcelain')
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:a: error section-marker-lost/)
		expect(printed()).not.toMatch(/history-entry/)
		expect(git(root, 'status', '--porcelain')).toBe(before)
	})

	it('E17: a malformed section fails section-body-malformed, apart from history failures, changing no file', async () => {
		const root = plugin({
			'refs/a.md': rawSectionFile('no heading\n'),
			'refs/b.md': rawSectionFile('# B\n<!-- ail plugin: plug:b -->\n'),
			'refs/c.md': sectionFile('fine\n'),
		})
		const before = git(root, 'status', '--porcelain')
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:a: error section-body-malformed: .*heading line/)
		expect(printed()).toMatch(/plug:b: error section-body-malformed: .*own claim/)
		expect(printed()).not.toMatch(/history-entry/)
		expect(git(root, 'status', '--porcelain')).toBe(before)
	})

	it('E24: a section that names a destination that is neither global nor repository fails section-destination-invalid (R42)', async () => {
		const root = plugin({
			'refs/a.md': sectionFile('fine\n', 'destination: elsewhere'),
			'refs/b.md': sectionFile('fine\n', 'destination: global, because it is personal'),
		})
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:a: error section-destination-invalid: .*"elsewhere"/)
		expect(printed()).not.toMatch(/plug:b/)
	})

	it('E4: a git read that fails is baseline-unreadable, not a pass with no sections', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		// a ref that resolves to a tree, not a commit, cannot be a baseline
		expect(await check(root, 'text', 'HEAD^{tree}')).toBe(1)
		expect(errors()).toMatch(/baseline-unreadable/)
	})

	it('E15: a rename starts a new history: the old history is neither read nor moved for the new id (R4, history#UC1.2)', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n') })
		await run('text', ...retireArgs(root, 'a'))
		git(root, 'add', '-A')
		git(root, 'commit', '-qm', 'retire')
		git(root, 'tag', 'retired')
		const oldHistory = readFileSync(join(root, 'refs/a.history.md'), 'utf8')
		git(root, 'mv', 'refs/a.md', 'refs/b.md')
		put(root, 'refs/b.md', sectionFile('## B\nnew\n'))
		expect(await check(root, 'text', 'retired')).toBe(0)
		stdout.mockClear()
		expect(await run('text', ...retireArgs(root, 'b'))).toBe(0)
		const history = parseHistory(readFileSync(join(root, 'refs/b.history.md'), 'utf8')).entries
		expect(history.map((e) => e.wording)).toEqual(['## B\nnew'])
		expect(readFileSync(join(root, 'refs/a.history.md'), 'utf8')).toBe(oldHistory)
	})

	it('E19: a plugin root in a subfolder of the git repository, with a nested id (R26)', async () => {
		const repo = tempRootInRoots()
		git(repo, 'init', '-q', '-b', 'main')
		put(repo, 'pkg/p/plugin.json', manifest('plug', 'refs'))
		put(repo, 'pkg/p/refs/sub/n.md', sectionFile('## N\nold\n'))
		put(repo, 'other.txt', 'x')
		git(repo, 'add', '-A')
		git(repo, 'commit', '-qm', 'base')
		git(repo, 'tag', 'base')
		const pkg = join(repo, 'pkg/p')
		put(repo, 'pkg/p/refs/sub/n.md', sectionFile('## N\nnew\n'))
		expect(await check(pkg)).toBe(1)
		expect(printed()).toMatch(/plug:sub\/n: error history-entry-missing/)
		await run('text', 'retire', 'sub/n', '--reason', 'r', '--date', '2026-02-02', '--root', pkg)
		stdout.mockClear()
		put(repo, 'pkg/p/refs/sub/n.history.md', entry('## N\nold'))
		expect(await check(pkg)).toBe(0)
		expect(printed()).toMatch(/1 changed, 0 failing/)
	})

	it('E20: CRLF checkout of LF-committed files, and a BOM, are no change (R26)', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n'), 'refs/b.md': sectionFile('## B\nsame\n') })
		put(root, 'refs/a.md', sectionFile('## A\nold\n').replaceAll('\n', '\r\n'))
		put(root, 'refs/b.md', `\uFEFF${sectionFile('## B\nsame\n')}`)
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed, 0 failing/)
	})

	it('E20: a checkout with core.autocrlf=true of LF-committed files reports nothing changed (R26)', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\nold\n') })
		git(root, 'config', 'core.autocrlf', 'true')
		rmSync(join(root, 'refs/a.md'))
		git(root, 'checkout', '--', 'refs/a.md')
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toMatch(/\r\n/)
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed/)
	})

	it('E21: --base compares at the merge base with HEAD, so a branch is not charged for the ref moving on (R38)', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('## A\na0\n'), 'refs/b.md': sectionFile('## B\nb0\n') })
		git(root, 'checkout', '-q', '-b', 'branch')
		put(root, 'refs/b.md', sectionFile('## B\nb1\n'))
		put(root, 'refs/b.history.md', entry('## B\nb0'))
		git(root, 'add', '-A')
		git(root, 'commit', '-qm', 'branch rewords b')
		git(root, 'checkout', '-q', 'main')
		put(root, 'refs/a.md', sectionFile('## A\na1\n'))
		put(root, 'refs/a.history.md', entry('## A\na0'))
		git(root, 'add', '-A')
		git(root, 'commit', '-qm', 'main rewords a')
		git(root, 'checkout', '-q', 'branch')
		expect(await check(root, 'text', 'main')).toBe(0)
		expect(printed()).toMatch(/1 changed, 0 failing/)
	})

	it('E22: a marked file whose id retire would refuse fails check section-id-invalid, and retire refuses it (R39)', async () => {
		const root = plugin({ 'refs/my notes.md': sectionFile('x\n') })
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:my notes: error section-id-invalid/)
		expect(await run('text', ...retireArgs(root, 'my notes'))).not.toBe(0)
		expect(errors()).toMatch(/bad-id/)
	})

	it('E23: a file unmarked at the baseline and marked now is a new section, changed or not, so it requires nothing (R41)', async () => {
		const root = plugin({ 'refs/a.md': '## A\nold\n', 'refs/b.md': '## B\nsame\n' })
		put(root, 'refs/a.md', sectionFile('## A\nnew\n'))
		put(root, 'refs/b.md', sectionFile('## B\nsame\n'))
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed, 0 failing/)
	})

	it('E16: the same inputs give the same verdicts and text', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('old\n') })
		put(root, 'refs/a.md', sectionFile('new\n'))
		const outputs: string[] = []
		for (const format of ['text', 'json'] as const)
			for (let i = 0; i < 2; i++) {
				stdout.mockClear()
				stderr.mockClear()
				const code = await check(root, format)
				outputs.push(`${code}|${printed()}|${errors()}`)
			}
		expect(outputs[0]).toBe(outputs[1])
		expect(outputs[2]).toBe(outputs[3])
	})

	it('E7: retire writes the body wording only, not the front matter', async () => {
		const root = plugin({ 'refs/a.md': sectionFile('\n## A\nold\n\n', 'title: T') })
		await run('text', ...retireArgs(root, 'a'))
		const history = readFileSync(join(root, 'refs/a.history.md'), 'utf8')
		expect(history).not.toMatch(/instruction-section|title: T/)
		expect(parseHistory(history).entries[0]?.wording).toBe('## A\nold')
	})

	it('E7: retire defaults the date to the local date', async () => {
		vi.useFakeTimers()
		vi.setSystemTime(new Date(2026, 5, 7, 23, 30))
		try {
			const root = plugin({ 'refs/a.md': sectionFile('x\n') })
			await run('text', 'retire', 'a', '--reason', 'r', '--root', root)
			expect(parseHistory(readFileSync(join(root, 'refs/a.history.md'), 'utf8')).entries[0]?.date).toBe('2026-06-07')
		} finally {
			vi.useRealTimers()
		}
	})

	it('E10: retire fails on a history entry that does not parse, with a hint, writing nothing', async () => {
		const root = plugin({
			'refs/a.md': sectionFile('x\n'),
			'refs/a.history.md': '## Superseded 2026-01-01 — why\n\nno fence\n',
		})
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(1)
		expect(errors()).toMatch(/history-unparseable.*line 1.*fenced block/)
		expect(git(root, 'status', '--porcelain')).toBe('')
	})

	it('E10: retire fails on a section that lost its marker', async () => {
		const root = plugin({ 'refs/a.md': '## A\n', 'refs/a.history.md': entry('o') })
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(1)
		expect(errors()).toMatch(/section-marker-lost/)
	})

	it('E18: retire fails section-body-malformed on a malformed section, writing nothing', async () => {
		const root = plugin({ 'refs/a.md': rawSectionFile('no heading\n') })
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(1)
		expect(errors()).toMatch(/section-body-malformed.*heading line/)
		expect(git(root, 'status', '--porcelain')).toBe('')
	})
})
