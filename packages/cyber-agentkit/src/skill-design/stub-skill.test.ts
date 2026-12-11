import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
	callFits,
	mapStubFiles,
	pickStubReply,
	type StubReplies,
	stubFiles,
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

describe('stubReplyScript (#588)', () => {
	const setup = (log?: string) => {
		const root = mkdtempSync(join(tmpdir(), 'stub-reply-'))
		const script = join(root, 'stub-reply.mjs')
		writeFileSync(script, stubReplyScript('spec', sdd, log === undefined ? undefined : join(root, log)))
		const run = (input = '') => execFileSync(process.execPath, [script], { cwd: root, input, encoding: 'utf8' })
		return { root, run }
	}

	it("takes the call from the run's Skill call log: the last call to the skill, by any name, after the earlier ones", () => {
		const { root, run } = setup('skill-calls.jsonl')
		const log = join(root, 'skill-calls.jsonl')
		const calls = [
			{ skill: 'sdd:spec', args: 'Write one' },
			{ skill: 'sdd:code', args: 'Write the code' },
			{ skill: 'spec', args: 'Write two' },
		]
		writeFileSync(log, `${calls.map((call) => JSON.stringify(call)).join('\n')}\n`)
		expect(run('ignored')).toBe('WRITE 2\n')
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
})
