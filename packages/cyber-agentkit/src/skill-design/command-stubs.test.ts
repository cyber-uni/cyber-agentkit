import { execFileSync } from 'node:child_process'
import fs, { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type CommandCall, commandStubs, decideCommandCalls, placeCommandStubs, skillStubs } from './command-stubs.js'
import { inputHashes } from './input-hashes.js'
import { providerPart } from './provider-part.js'
import { goodEvals, goodSkill } from './skill-design.fixtures.js'
import { callFits } from './stub-skill.js'
import { planTest } from './test-plan.js'
import { checkVerification, evalsProblems } from './verification-checks.js'

// The commands here are made up: no test may name one that does something on the machine that runs it.
const withStubs = (stubs: string, extra = '') =>
	goodSkill({
		'evals/evals.yaml': goodEvals.replace('files: files/two-prs }', `files: files/two-prs, stubs: ${stubs}${extra} }`),
		'evals/stubs/spec.md': 'reply\n',
	})

describe("a case's stubs.commands (#749)", () => {
	const problems = (stubs: unknown) => evalsProblems({ outcome: [{ id: 'a', prompt: 'p', stubs }] })

	it('takes command names beside skills', () => {
		expect(problems({ commands: ['pretend-off', 'pretend-off.exe'], spec: 's.md' })).toEqual([])
		const stubs = { commands: ['a', 'b', 'a'], spec: 's.md' }
		expect(commandStubs(stubs)).toEqual(['a', 'b'])
		expect(skillStubs(stubs)).toEqual({ spec: 's.md' })
		expect(
			checkVerification(withStubs('{ commands: [pretend-off], spec: stubs/spec.md }')).find(({ id }) => id === 'VER-4'),
		).toEqual({ id: 'VER-4', status: 'pass' })
	})

	it('still takes a skill named commands, by the path of its reply', () => {
		expect(problems({ commands: 'stubs/commands.md' })).toEqual([])
		expect(commandStubs({ commands: 'stubs/commands.md' })).toEqual([])
		expect(skillStubs({ commands: 'stubs/commands.md' })).toEqual({ commands: 'stubs/commands.md' })
	})

	it('refuses an empty list, and a name that is a path or no name', () => {
		expect(problems({ commands: [] })).toEqual(['outcome case 1: `stubs` commands is an empty list'])
		for (const name of ['/opt/pretend-off', '../pretend-off', '', '-x', 3, 'a b'])
			expect(problems({ commands: [name] })).toEqual([expect.stringContaining('is not a command name')])
	})

	it('runs a case that stubs its effect, and still skips one marked effects: outside, saying what to remove', () => {
		const planned = planTest(withStubs('{ commands: [pretend-off] }'))
		if (!('plan' in planned)) throw new Error(planned.problem)
		expect(planned.plan.notRun).toEqual([])
		expect(planned.plan.cases.at(-1)).toMatchObject({ id: 'two-prs', commandStubs: ['pretend-off'] })
		expect(planned.plan.cases.at(-1)?.stubs).toBeUndefined()
		const outside = planTest(withStubs('{ commands: [pretend-off] }', ', effects: outside'))
		if (!('plan' in outside)) throw new Error(outside.problem)
		expect(outside.plan.notRun).toEqual([
			{ case: 'two-prs', kind: 'skipped', reason: expect.stringContaining('remove `effects: outside` to run it') },
		])
	})

	it('stales the case when the list changes, and keys its runs apart from a case that stubs none', () => {
		const hash = (stubs: string) => inputHashes(withStubs(stubs), ['C1', 'C2'])?.cases['two-prs']
		expect(hash('{ commands: [pretend-off] }')).toBeDefined()
		expect(hash('{ commands: [pretend-off] }')).not.toBe(hash('{ commands: [pretend-on] }'))
		expect(providerPart({ commandStubs: ['pretend-off'] })).toMatch(/^\d+\+command-stubs-\d+$/)
		expect(providerPart({})).toEqual(expect.any(Number))
	})
})

describe('placeCommandStubs', () => {
	it('records each call with its arguments as given, does nothing else, and starts a new record when placed again', () => {
		const root = mkdtempSync(join(tmpdir(), "command stubs'"))
		const folders = {
			bin: join(root, 'bin'),
			script: join(root, 'stub.cjs'),
			log: join(root, 'calls.jsonl'),
			node: process.execPath,
		}
		mkdirSync(folders.bin)
		writeFileSync(join(folders.bin, 'pretend-off'), '#!/bin/sh\necho mine\n', { mode: 0o755 })
		placeCommandStubs(['pretend-off', 'pretend-off.exe'], folders, fs)
		// The stand-ins are all there is on PATH.
		const run = (...args: string[]) =>
			execFileSync(args[0] as string, args.slice(1), { env: { PATH: folders.bin }, encoding: 'utf8' })
		expect(run('pretend-off', '/s', "it's", '$HOME "x"', '')).toBe('')
		run('pretend-off.exe')
		const calls = readFileSync(folders.log, 'utf8')
			.trim()
			.split('\n')
			.map((line) => JSON.parse(line))
		expect(calls).toEqual([
			{ command: 'pretend-off', args: ['/s', "it's", '$HOME "x"', ''], at: expect.any(Number) },
			{ command: 'pretend-off.exe', args: [], at: expect.any(Number) },
		])
		placeCommandStubs(['pretend-off'], folders, fs)
		expect(readFileSync(folders.log, 'utf8')).toBe('')
	})

	it('writes nothing for a case that stubs no command', () => {
		const root = mkdtempSync(join(tmpdir(), 'command-stubs-'))
		placeCommandStubs([], { bin: root, script: join(root, 's'), log: join(root, 'l'), node: 'node' }, fs)
		expect(fs.readdirSync(root)).toEqual([])
	})
})

describe('decideCommandCalls', () => {
	const calls: CommandCall[] = [
		{ command: 'pretend-off', args: ['/s', '/t', '120'], at: 200 },
		{ command: 'pretend-off', args: ['/a'], at: 300 },
	]
	const decide = (kind: string, value: unknown, made: CommandCall[] | undefined = calls) =>
		decideCommandCalls(kind, value, made, (file) => ({ 'early.md': 150, 'late.md': 250 })[file as 'early.md'], callFits)
	const called = (value: unknown, made?: CommandCall[]) => decide('command-called', value, made).pass

	it('counts calls by command, arguments, count, and min', () => {
		expect(called('pretend-off')).toBe(true)
		expect(called('other')).toBe(false)
		expect(called(['other', 'pretend-off'])).toBe(true)
		expect(called({ command: 'pretend-off', matches: '/t 120\\b', count: 1 })).toBe(true)
		expect(called({ command: 'pretend-off', count: 1 })).toBe(false)
		expect(called({ command: 'pretend-off', with: ['/s', '/a'] })).toBe(false)
		expect(called({ command: 'pretend-off', min: 2 })).toBe(true)
		expect(called({ command: 'pretend-off', count: 0 })).toBe(false)
		expect(called({ command: 'other', count: 0 })).toBe(true)
	})

	it('takes only a call made after a file was last written, for after-file', () => {
		expect(called({ command: 'pretend-off', with: '/s', 'after-file': 'early.md' })).toBe(true)
		const late = decide('command-called', { command: 'pretend-off', with: '/s', 'after-file': 'late.md' })
		expect(late.pass).toBe(false)
		expect(late.detail).toContain('1 came before late.md was last written')
		const gone = decide('command-called', { command: 'pretend-off', 'after-file': 'gone.md' })
		expect(gone.pass).toBe(false)
		expect(gone.detail).toContain('2 came before gone.md was there')
	})

	it('decides command-not-called as the opposite, naming the calls made', () => {
		expect(decide('command-not-called', 'other').pass).toBe(true)
		expect(decide('command-not-called', 'pretend-off')).toEqual({
			pass: false,
			detail: expect.stringContaining('Command calls: 1. pretend-off /s /t 120, 2. pretend-off /a'),
		})
	})

	it('decides neither when the case stubs no command', () => {
		for (const kind of ['command-called', 'command-not-called'])
			expect(decideCommandCalls(kind, 'pretend-off', undefined, () => undefined, callFits)).toEqual({
				pass: false,
				detail: expect.stringContaining('stubs no command'),
			})
	})
})
