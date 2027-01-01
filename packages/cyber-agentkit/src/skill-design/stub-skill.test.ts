import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
	callFits,
	mapStubFiles,
	pickStubReply,
	type StubReplies,
	stubFiles,
	stubFolders,
	stubNeedsScript,
	stubReplies,
	stubReplyScript,
	stubSkillText,
} from './stub-skill.js'

/** The sdd shape of #588: a verb picks the reply, the second Write gets its own, and an unmatched call the fallback. */
const sdd: StubReplies = {
	replies: [
		{ matches: '^\\W*Ask\\b', reply: 'ASK' },
		{ matches: '^\\W*Write\\b', nth: 2, reply: 'WRITE 2' },
		{ matches: '^\\W*Write\\b', reply: 'WRITE' },
		{ matches: 'Ready', with: 'archive', reply: 'READY ARCHIVE' },
	],
	reply: 'FALLBACK',
}

describe('callFits (#583, #588)', () => {
	it('holds when each with text is in the arguments and each pattern matches them', () => {
		expect(callFits({}, 'anything')).toBe(true)
		expect(callFits({ with: 'R2' }, 'Write R2')).toBe(true)
		expect(callFits({ with: ['R2', 'R3'] }, 'Write R2')).toBe(false)
		expect(callFits({ matches: '^Write' }, 'Write R2')).toBe(true)
		expect(callFits({ matches: ['^Write', 'R9'] }, 'Write R2')).toBe(false)
	})
})

describe('pickStubReply (#588)', () => {
	it('answers a call with the first entry its verb pattern matches', () => {
		expect(pickStubReply(sdd, 'Ask what the feature is', [])).toBe('ASK')
		expect(pickStubReply(sdd, '  Write the spec', [])).toBe('WRITE')
	})

	it('counts nth over the calls that match the entry, this one included', () => {
		const earlier = ['Ask a', 'Write one', 'Ask b']
		expect(pickStubReply(sdd, 'Write two', earlier)).toBe('WRITE 2')
		expect(pickStubReply(sdd, 'Write three', [...earlier, 'Write two'])).toBe('WRITE')
	})

	it('reads with as a skill check does', () => {
		expect(pickStubReply(sdd, 'Ready: archive the done items', [])).toBe('READY ARCHIVE')
		expect(pickStubReply(sdd, 'Ready: keep the done items', [])).toBe('FALLBACK')
	})

	it('falls back to the stub reply, or none, for a call no entry answers', () => {
		expect(pickStubReply(sdd, 'Reconcile the code', [])).toBe('FALLBACK')
		expect(pickStubReply({ replies: sdd.replies }, 'Reconcile the code', [])).toBeUndefined()
	})

	it('gives a stub with only a reply that reply to every call', () => {
		expect(pickStubReply({ replies: [], reply: 'ONE' }, 'Ask', ['Write'])).toBe('ONE')
	})
})

describe('stub files (#588)', () => {
	const stub = {
		replies: [{ matches: 'a', 'reply-file': 'stubs/a.md' }, { reply: 'inline' }],
		'reply-file': 'stubs/rest.md',
	}

	it('lists the files a stub names, a path stub its own path', () => {
		expect(stubFiles('stubs/one.md')).toEqual(['stubs/one.md'])
		expect(stubFiles(stub)).toEqual(['stubs/rest.md', 'stubs/a.md'])
		expect(stubFiles({ reply: 'x' })).toEqual([])
	})

	it('maps each file and keeps the rest', () => {
		expect(mapStubFiles('one.md', (file) => `/abs/${file}`)).toBe('/abs/one.md')
		expect(mapStubFiles(stub, (file) => `/abs/${file}`)).toEqual({
			replies: [{ matches: 'a', 'reply-file': '/abs/stubs/a.md' }, { reply: 'inline' }],
			'reply-file': '/abs/stubs/rest.md',
		})
	})

	it('reads each reply file into text, a path stub into its one reply', () => {
		const read = (file: string) => `text of ${file}`
		expect(stubReplies('one.md', read)).toEqual({ replies: [], reply: 'text of one.md' })
		expect(stubReplies(stub, read)).toEqual({
			replies: [{ matches: 'a', reply: 'text of stubs/a.md' }, { reply: 'inline' }],
			reply: 'text of stubs/rest.md',
		})
		expect(stubReplies({ reply: 'only' }, read)).toEqual({ replies: [], reply: 'only' })
	})
})

describe('stubSkillText (#484, #588)', () => {
	it('tells a fixed stub to reply with its text and run nothing, as before', () => {
		const text = stubSkillText('spec', undefined, 'R\n')
		expect(text).toContain('Do no work: write no file, run no command, load no skill.')
		expect(text).toContain('--- BEGIN STUB REPLY ---\nR\n--- END STUB REPLY ---')
		expect(text).toContain('is what this call returns')
		expect(text).toContain('it is not your final reply unless that task ends here')
		expect(text).not.toContain('and nothing else')
	})

	it('tells a stub with replies to run its one command with the call and reply with what it prints', () => {
		const text = stubSkillText('spec', undefined, 'FALLBACK', 'node "/x/scripts/stub-reply.mjs"')
		expect(text).toContain(`node "/x/scripts/stub-reply.mjs" <<'STUB_CALL'\n<the text you were called with>\nSTUB_CALL`)
		expect(text).toContain('run no other command, load no skill')
		expect(text).toContain('What the command prints is what this call returns')
		expect(text).toContain('it is not your final reply unless that task ends here')
		expect(text).not.toContain('and nothing else')
		expect(text).toContain('--- BEGIN STUB REPLY ---\nFALLBACK\n--- END STUB REPLY ---')
	})
})

describe('stubSkillText carries the replaced skill front matter (#621)', () => {
	const replaced = [
		'---',
		'name: workflow',
		'description: >-',
		'  Runs the workflow.',
		'  Second line.',
		'user-invocable: false',
		'metadata:',
		'  reads:',
		'    - specs',
		'  owns: [plans]',
		'allowed-tools: Bash',
		'---',
		'',
		'The real body, which a stub must not keep.',
		'',
	].join('\n')

	it('keeps the metadata block and other fields, with only the body replaced', () => {
		const text = stubSkillText('workflow', replaced, 'R')
		const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1]
		expect(front).toBe(
			[
				'name: workflow',
				'description: >-',
				'  Runs the workflow.',
				'  Second line.',
				'user-invocable: false',
				'metadata:',
				'  reads:',
				'    - specs',
				'  owns: [plans]',
			].join('\n'),
		)
		expect(text).not.toContain('The real body')
		expect(text).toContain('--- BEGIN STUB REPLY ---\nR\n--- END STUB REPLY ---')
	})

	it('adds no field for a skill with none, or with no replaced text', () => {
		expect(stubSkillText('a', '---\nname: a\ndescription: D\n---\nbody', 'R').split('---\n')[1]).toBe(
			'name: a\ndescription: D\n',
		)
		expect(stubSkillText('a', undefined, 'R').split('---\n')[1]).toBe('name: a\ndescription: By name only\n')
	})
})

// #943: a forked skill returns as a tool result; an inline stub of it would not (E-CC-H21).
describe('stubSkillText runs a stub the way a forked skill runs (#943)', () => {
	const skill = (...fields: string[]) =>
		['---', 'name: inner', 'description: D', ...fields, '---', '# Inner'].join('\n')
	const front = (text: string) => /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1]?.split('\n')
	const forked = skill('context: fork', 'agent: Explore', 'background: false')

	it('keeps context and agent, and tells the subagent what to reply', () => {
		const text = stubSkillText('inner', forked, 'done')
		expect(front(text)).toEqual([
			'name: inner',
			'description: D',
			'context: fork',
			'agent: Explore',
			'background: false',
		])
		expect(text).toContain('reply with exactly that text and nothing else')
		// A harness that does not fork the skill runs this body in the caller's conversation.
		expect(text).toContain('go on with the task that called it')
	})

	it('drops the agent from a stub that runs a command, which the agent may refuse', () => {
		const text = stubSkillText('inner', forked, 'done', 'node "/x/stub-reply.mjs"')
		expect(front(text)).toEqual(['name: inner', 'description: D', 'context: fork', 'background: false'])
		expect(text).toContain('reply with exactly that text and nothing else')
	})

	it('drops context and agent where the skill does not fork', () => {
		const text = stubSkillText('inner', skill('agent: Explore', 'context: inline'), 'done')
		expect(front(text)).toEqual(['name: inner', 'description: D'])
		expect(text).not.toContain('nothing else')
	})

	it('drops the fields that limit what a stub may do', () => {
		const text = stubSkillText('inner', skill('context: "fork"', 'disallowed-tools: Bash', 'model: opus'), 'done')
		expect(front(text)).toEqual(['name: inner', 'description: D', 'context: "fork"'])
	})
})

describe('stubReplyScript (#588)', () => {
	const setup = (log?: string) => {
		const root = mkdtempSync(join(tmpdir(), 'stub-reply-'))
		const script = join(root, 'stub-reply.mjs')
		writeFileSync(script, stubReplyScript('spec', sdd, log === undefined ? undefined : join(root, log)))
		const run = (input = '') => execFileSync(process.execPath, [script], { cwd: root, input, encoding: 'utf8' })
		return { root, run }
	}

	const writeLog = (root: string, calls: { skill: string; args: string }[]) =>
		writeFileSync(join(root, 'skill-calls.jsonl'), `${calls.map((call) => JSON.stringify(call)).join('\n')}\n`)

	it("with nothing on standard input, takes the call from the run's Skill call log: the last call to the skill, by any name, after the earlier ones", () => {
		const { root, run } = setup('skill-calls.jsonl')
		const log = join(root, 'skill-calls.jsonl')
		writeLog(root, [
			{ skill: 'sdd:spec', args: 'Write one' },
			{ skill: 'sdd:code', args: 'Write the code' },
			{ skill: 'spec', args: 'Write two' },
		])
		expect(run()).toBe('WRITE 2\n')
		writeFileSync(log, `${readFileSync(log, 'utf8')}${JSON.stringify({ skill: 'sdd:spec', args: 'Ask x' })}\n`)
		expect(run()).toBe('ASK\n')
	})

	it('with no log, reads each call from standard input and keeps its own record in .skill-test/', () => {
		const { root, run } = setup()
		expect(run('Write one\n')).toBe('WRITE\n')
		expect(run('Write two\n')).toBe('WRITE 2\n')
		expect(run('Reconcile\n')).toBe('FALLBACK\n')
		expect(readFileSync(join(root, '.skill-test', 'stub-calls-spec.jsonl'), 'utf8')).toBe(
			'"Write one"\n"Write two"\n"Reconcile"\n',
		)
	})

	it('reads standard input when the log names no call to the skill yet', () => {
		const { run } = setup('skill-calls.jsonl')
		expect(run('Ask what\n')).toBe('ASK\n')
	})

	it("answers the call on standard input, not the log's last, when two calls are logged before either script runs (#701)", () => {
		const { root, run } = setup('skill-calls.jsonl')
		writeLog(root, [
			{ skill: 'sdd:spec', args: 'Write one' },
			{ skill: 'sdd:spec', args: 'Write two' },
		])
		expect(run('Write one\n')).toBe('WRITE\n')
		expect(run('Write two\n')).toBe('WRITE 2\n')
	})

	it('answers a script run with no new Skill call by its own call, not the logged one again (#701)', () => {
		const { root, run } = setup('skill-calls.jsonl')
		writeLog(root, [{ skill: 'sdd:spec', args: 'Write one' }])
		expect(run('Write one\n')).toBe('WRITE\n')
		expect(run('Reconcile the code\n')).toBe('FALLBACK\n')
	})

	it('answers the call on standard input when the log holds a later call (#701)', () => {
		const { root, run } = setup('skill-calls.jsonl')
		writeLog(root, [
			{ skill: 'sdd:spec', args: 'Ask what the feature is' },
			{ skill: 'sdd:spec', args: 'Reconcile the code' },
		])
		expect(run('Ask what the feature is\n')).toBe('ASK\n')
		expect(run('Reconcile the code\n')).toBe('FALLBACK\n')
	})
})

describe("a stub's script in the Skill call record (#727)", () => {
	const setup = (stub: StubReplies = sdd, { asLog = true } = {}) => {
		const root = mkdtempSync(join(tmpdir(), 'stub-record-'))
		const record = join(root, '.skill-test', 'skill-calls.jsonl')
		mkdirSync(join(root, '.skill-test'))
		const script = join(root, 'stub-reply.mjs')
		writeFileSync(script, stubReplyScript('spec', stub, asLog ? record : undefined, record))
		const run = (input = '') => spawnSync(process.execPath, [script], { cwd: root, input, encoding: 'utf8' })
		// What the run's hook writes at a Skill call.
		const skillCall = (skill: string, args: string) => appendFileSync(record, `${JSON.stringify({ skill, args })}\n`)
		const calls = () =>
			readFileSync(record, 'utf8')
				.split('\n')
				.filter(Boolean)
				.map((line) => {
					const { skill, args } = JSON.parse(line)
					return [skill, args]
				})
		return { root, run, skillCall, calls }
	}

	it('records a call made with no Skill call', () => {
		const { run, calls } = setup()
		run('Write one\n')
		expect(calls()).toEqual([['spec', 'Write one']])
	})

	it('records nothing more for the script a Skill call runs, even when it rewords the call', () => {
		const { run, skillCall, calls } = setup()
		skillCall('sdd:spec', 'Write one')
		run('Write one\n')
		skillCall('spec', 'Ask x')
		run('Ask about x\n')
		expect(calls()).toEqual([
			['sdd:spec', 'Write one'],
			['spec', 'Ask x'],
		])
	})

	it('counts two real calls with the same arguments as two', () => {
		const { run, skillCall, calls } = setup()
		skillCall('spec', 'Write one')
		expect(run('Write one\n').stdout).toBe('WRITE\n')
		expect(run('Write one\n').stdout).toBe('WRITE 2\n')
		run('Write one\n')
		expect(calls()).toEqual([
			['spec', 'Write one'],
			['spec', 'Write one'],
			['spec', 'Write one'],
		])
	})

	it('pairs each of two Skill calls logged before either script runs with one run (#701)', () => {
		const { run, skillCall, calls } = setup()
		skillCall('spec', 'Write one')
		skillCall('spec', 'Write two')
		run('Write one\n')
		run('Write two\n')
		expect(calls()).toHaveLength(2)
	})

	it('with nothing on standard input, reads the last Skill call, not one a script recorded', () => {
		const { run, skillCall } = setup()
		skillCall('spec', 'Ask x')
		run('Ask x\n')
		run('Reconcile\n')
		expect(run().stdout).toBe('ASK\n')
	})

	it('records into a record the script reads no call from, as for a harness with no arguments in its log', () => {
		const { run, skillCall, calls } = setup(sdd, { asLog: false })
		skillCall('spec', '')
		expect(run('Write one\n').stdout).toBe('WRITE\n')
		expect(run('Write two\n').stdout).toBe('WRITE 2\n')
		expect(calls()).toEqual([
			['spec', ''],
			['spec', 'Write two'],
		])
	})

	it('counts a call that fails in the stub once, however it was made', () => {
		const { run, skillCall, calls } = setup({ replies: [], reply: 'Fixed', patch: 'not a diff' })
		skillCall('spec', 'fix it')
		expect(run('fix it\n').status).toBe(1)
		expect(calls()).toEqual([['spec', 'fix it']])
		expect(run('fix the rest\n').status).toBe(1)
		expect(calls()).toEqual([
			['spec', 'fix it'],
			['spec', 'fix the rest'],
		])
	})
})

describe('a stub reply that applies file changes (#601)', () => {
	const diff = [
		'diff --git a/src/archive.js b/src/archive.js',
		'--- a/src/archive.js',
		'+++ b/src/archive.js',
		'@@ -1 +1 @@',
		'-broken',
		'+fixed',
		'',
	].join('\n')

	const repo = () => {
		const root = mkdtempSync(join(tmpdir(), 'stub-effects-'))
		mkdirSync(join(root, 'src'))
		writeFileSync(join(root, 'src', 'archive.js'), 'broken\n')
		execFileSync('git', ['init', '-q'], { cwd: root })
		const run = (stub: Parameters<typeof stubReplyScript>[1], input = '', log?: string) => {
			const script = join(root, '..', `${root.split('/').pop()}-script.mjs`)
			writeFileSync(script, stubReplyScript('code', stub, log))
			return spawnSync(process.execPath, [script], { cwd: root, input, encoding: 'utf8' })
		}
		return { root, run, read: (file: string) => readFileSync(join(root, file), 'utf8') }
	}

	it('carries the patch text and the files folder of a stub and its entries', () => {
		const stub = stubReplies(
			{
				replies: [
					{ with: 'fix', reply: 'Fixed', patch: 'fix.diff' },
					{ reply: 'Done', files: 'after' },
				],
				reply: 'x',
				files: 'base',
			},
			(file) => `text of ${file}`,
		)
		expect(stub.replies[0]).toMatchObject({ patch: 'text of fix.diff' })
		expect(stub.replies[1]).toMatchObject({ files: 'after' })
		expect(stub).toMatchObject({ files: 'base' })
		expect(stubNeedsScript({ replies: [], reply: 'plain' })).toBe(false)
		expect(stubNeedsScript({ replies: [], reply: 'plain', patch: 'd' })).toBe(true)
	})

	it('names the patch and the folder among the files a stub owns, and maps them', () => {
		const stub = {
			replies: [
				{ reply: 'a', patch: 'p.diff' },
				{ reply: 'b', files: 'after' },
			],
			reply: 'c',
		}
		expect(stubFiles(stub)).toEqual(['p.diff'])
		expect(stubFolders(stub)).toEqual(['after'])
		expect(mapStubFiles(stub, (file) => `/abs/${file}`)).toEqual({
			replies: [
				{ reply: 'a', patch: '/abs/p.diff' },
				{ reply: 'b', files: '/abs/after' },
			],
			reply: 'c',
		})
	})

	it('applies the picked entry patch to the run folder before it prints the reply', () => {
		const { run, read } = repo()
		const out = run(
			{ replies: [{ with: 'fix', reply: 'Fixed src/archive.js', patch: diff }], reply: 'Nothing' },
			'fix it',
		)
		expect(out.status).toBe(0)
		expect(out.stdout).toBe('Fixed src/archive.js\n')
		expect(read('src/archive.js')).toBe('fixed\n')
	})

	it('copies the picked entry files folder over the run folder', () => {
		const { root, run, read } = repo()
		mkdirSync(join(root, '..', 'after-folder'), { recursive: true })
		writeFileSync(join(root, '..', 'after-folder', 'new.txt'), 'new\n')
		const out = run({ replies: [{ with: 'add', reply: 'Added', files: join(root, '..', 'after-folder') }] }, 'add it')
		expect(out.stdout).toBe('Added\n')
		expect(read('new.txt')).toBe('new\n')
	})

	it('leaves the tree alone for a reply with no effects, and applies a stub-level patch to its own reply', () => {
		const { run, read } = repo()
		expect(run({ replies: [{ with: 'ask', reply: 'Asked', patch: diff }], reply: 'Plain' }, 'other').stdout).toBe(
			'Plain\n',
		)
		expect(read('src/archive.js')).toBe('broken\n')
		expect(run({ replies: [], reply: 'Fixed', patch: diff }, 'any').stdout).toBe('Fixed\n')
		expect(read('src/archive.js')).toBe('fixed\n')
	})

	it('applies each once-only patch for its own call when both calls are logged before either script runs (#701)', () => {
		const { root, run, read } = repo()
		writeFileSync(join(root, 'src', 'restore.js'), 'old\n')
		const restore = diff.replaceAll('archive.js', 'restore.js').replace('-broken', '-old').replace('+fixed', '+new')
		const stub = {
			replies: [
				{ with: 'archive', nth: 1, reply: 'Archived', patch: diff },
				{ with: 'restore', nth: 1, reply: 'Restored', patch: restore },
			],
			reply: 'Nothing',
		}
		const log = join(root, '..', `${root.split('/').pop()}-calls.jsonl`)
		writeFileSync(
			log,
			`${JSON.stringify({ skill: 'code', args: 'archive it' })}\n${JSON.stringify({ skill: 'code', args: 'restore it' })}\n`,
		)
		const first = run(stub, 'archive it\n', log)
		expect(first.stdout).toBe('Archived\n')
		const second = run(stub, 'restore it\n', log)
		expect(second.status).toBe(0)
		expect(second.stdout).toBe('Restored\n')
		expect(read('src/archive.js')).toBe('fixed\n')
		expect(read('src/restore.js')).toBe('new\n')
	})

	it('does not pick a patch entry already applied for a different call (#701)', () => {
		const { run, read } = repo()
		const stub = { replies: [{ with: 'fix', reply: 'Fixed', patch: diff }], reply: 'Nothing' }
		expect(run(stub, 'fix it\n').stdout).toBe('Fixed\n')
		const again = run(stub, 'fix the rest\n')
		expect(again.status).toBe(0)
		expect(again.stdout).toBe('Nothing\n')
		expect(read('src/archive.js')).toBe('fixed\n')
	})

	it('reports a patch that does not apply, and fails', () => {
		const { run } = repo()
		const out = run({ replies: [], reply: 'Fixed', patch: diff.replace('-broken', '-other') }, 'x')
		expect(out.status).toBe(1)
		expect(out.stdout).toContain('could not apply the file changes')
	})
})
