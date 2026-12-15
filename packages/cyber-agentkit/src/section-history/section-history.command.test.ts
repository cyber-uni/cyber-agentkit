import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from '../instruction-design/instruction.command.js'
import { parseHistory } from '../prose-update/history.js'
import { committedPlugin, entry, git, manifest, put } from './section-fixture.js'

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
		const root = plugin({ 'refs/a.md': '## A\nold\n', 'refs/b.md': '## B\nsame\n' })
		put(root, 'refs/a.md', '## A\nnew\n')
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
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'refs/a.md', 'new\n')
		put(root, 'refs/a.history.md', entry('not it'))
		expect(await check(root, 'json')).toBe(1)
		expect(`${printed()}${errors()}`).toMatch(/history-entry-differs/)
		expect(`${printed()}${errors()}`).toMatch(/"changed"/)
	})

	it('E3: a new or removed section requires nothing', async () => {
		const root = plugin({ 'refs/gone.md': 'x\n' })
		rmSync(join(root, 'refs/gone.md'))
		put(root, 'refs/fresh.md', 'y\n')
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/0 changed/)
	})

	it('E3: first adoption: a baseline with a manifest but no declaration passes, every section new', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'plugin.json', manifest('plug'))
		git(root, 'commit', '-qam', 'undeclared')
		git(root, 'tag', 'undeclared')
		put(root, 'plugin.json', manifest('plug', 'refs'))
		put(root, 'refs/a.md', 'new\n')
		expect(await check(root, 'text', 'undeclared')).toBe(0)
		expect(printed()).toMatch(/passed against undeclared \(0 changed, 0 failing\)/)
	})

	it('E3: a baseline declaring a folder it does not hold passes', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'plugin.json', manifest('plug', 'gone'))
		git(root, 'commit', '-qam', 'declared')
		git(root, 'tag', 'declared')
		put(root, 'plugin.json', manifest('plug', 'refs'))
		expect(await check(root, 'text', 'declared')).toBe(0)
	})

	it('E4: a baseline manifest that does not parse fails baseline-unreadable', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'plugin.json', '{ not json')
		git(root, 'commit', '-qam', 'broken')
		git(root, 'tag', 'broken')
		put(root, 'plugin.json', manifest('plug', 'refs'))
		expect(await check(root, 'text', 'broken')).toBe(1)
		expect(errors()).toMatch(/baseline-unreadable/)
	})

	it('E4: an unreadable baseline fails baseline-unreadable, apart from a missing entry', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'refs/a.md', 'new\n')
		expect(await check(root, 'text', 'no-such-ref')).toBe(1)
		expect(errors()).toMatch(/baseline-unreadable/)
		expect(printed()).not.toMatch(/history-entry/)
	})

	it('E5: changes no file', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'refs/a.md', 'new\n')
		const before = git(root, 'status', '--porcelain')
		await check(root)
		const first = printed()
		stdout.mockClear()
		await check(root)
		expect(printed()).toBe(first)
		expect(git(root, 'status', '--porcelain')).toBe(before)
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toBe('new\n')
	})

	it('E6: fails with the code of a manifest problem', async () => {
		const root = plugin({ 'refs/a.md': 'x\n' })
		put(root, 'plugin.json', manifest('plug'))
		expect(await check(root)).toBe(1)
		expect(errors()).toMatch(/sections-undeclared/)
	})

	it('E6: reads the folder the manifest declares, and a baseline whose manifest declared another', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		put(root, 'plugin.json', manifest('plug', 'text'))
		put(root, 'text/a.md', 'new\n')
		rmSync(join(root, 'refs'), { recursive: true })
		expect(await check(root)).toBe(1)
		expect(printed()).toMatch(/plug:a: error history-entry-missing/)
	})
})

describe('instruction history retire', () => {
	it('E12: names the section by its history key', async () => {
		const root = plugin({ 'refs/a.md': 'x\n' })
		await run('text', ...retireArgs(root, 'a'))
		expect(printed()).toMatch(/^plug:a: retired/)
	})

	it('E9: leaves the section text', async () => {
		const root = plugin({ 'refs/a.md': '## A\nold\n' })
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(0)
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toBe('## A\nold\n')
	})

	it('E7: adds the current text to the history under the older entries', async () => {
		const root = plugin({
			'refs/a.md': '## A\nold\n',
			'refs/a.history.md': entry('## A\nolder', '2026-01-01', 'first'),
		})
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(0)
		expect(printed()).toMatch(/plug:a: retired/)
		const history = parseHistory(readFileSync(join(root, 'refs/a.history.md'), 'utf8')).entries
		expect(history[0]).toEqual({ wording: '## A\nold', date: '2026-02-02', reason: 'tightened' })
		expect(history[1]?.wording).toBe('## A\nolder')
		expect(readFileSync(join(root, 'refs/a.md'), 'utf8')).toBe('## A\nold\n')
	})

	it('E7: creates a history file for a section with none, in a nested folder', async () => {
		const root = plugin({ 'refs/p/q.md': 'text\n' })
		expect(await run('text', ...retireArgs(root, 'p/q'))).toBe(0)
		expect(parseHistory(readFileSync(join(root, 'refs/p/q.history.md'), 'utf8')).entries[0]?.wording).toBe('text')
	})

	it('E8: a text equal to the newest entry adds nothing', async () => {
		const root = plugin({ 'refs/a.md': 'old\n', 'refs/a.history.md': entry('old') })
		const before = git(root, 'status', '--porcelain')
		expect(await run('text', ...retireArgs(root, 'a'))).toBe(0)
		expect(printed()).toMatch(/plug:a: unchanged/)
		expect(git(root, 'status', '--porcelain')).toBe(before)
	})

	it('E10: fails on an unknown section, a bad id, and a blank reason, writing nothing', async () => {
		const root = plugin({ 'refs/a.md': 'old\n' })
		expect(await run('text', ...retireArgs(root, 'zzz'))).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(await run('text', ...retireArgs(root, '../a'))).not.toBe(0)
		expect(errors()).toMatch(/bad-id/)
		expect(await run('text', 'retire', 'a', '--reason', '  ', '--root', root)).not.toBe(0)
		expect(errors()).toMatch(/bad-reason/)
		expect(git(root, 'status', '--porcelain')).toBe('')
	})

	it('E11: retire, then edit, then check passes', async () => {
		const root = plugin({ 'refs/a.md': '## A\nold\n' })
		await run('text', ...retireArgs(root, 'a'))
		put(root, 'refs/a.md', '## A\nnew\n')
		stdout.mockClear()
		expect(await check(root)).toBe(0)
		expect(printed()).toMatch(/1 changed, 0 failing/)
	})
})
