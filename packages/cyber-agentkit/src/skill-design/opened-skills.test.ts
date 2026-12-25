import { posix } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type OpenedCall, openedPaths } from './opened-skills.js'

const root = '/tmp/skill-test-plugin-Ab12Cd'
const copy = { root, skills: ['skills/code', 'skills/code-review', 'skills/other'], dir: '/tmp/skill-test-run-Zz' }
const openedSkills = (calls: OpenedCall[], at: typeof copy, path: typeof posix) => openedPaths(calls, at, path)?.skills
const opened = (...calls: OpenedCall[]) => openedSkills(calls, copy, posix)
const bash = (command: string, cwd?: string) => opened({ name: 'Bash', input: { command }, cwd })

describe('openedSkills (#830)', () => {
	it('names each skill whose files a file tool or a shell command opened by path', () => {
		expect(opened({ name: 'Read', input: { file_path: `${root}/skills/code/SKILL.md` } })).toEqual(['skills/code'])
		expect(opened({ name: 'Grep', input: { pattern: '/', path: `${root}/skills/other` } })).toEqual(['skills/other'])
		expect(opened({ name: 'Glob', input: { pattern: `${root}/skills/code-review/**/*.md` } })).toEqual([
			'skills/code-review',
		])
		expect(bash(`cat "${root}/skills/code/SKILL.md"; ls ${root}/skills/other/`)).toEqual([
			'skills/code',
			'skills/other',
		])
		expect(bash(`node ${root}/skills/code/scripts/run.mjs --root . 2>&1 | head`)).toEqual(['skills/code'])
		expect(bash(`cat ${root}/docs/../skills/code/SKILL.md`)).toEqual(['skills/code'])
	})

	it('names none for a run that opened nothing of another skill', () => {
		expect(opened()).toEqual([])
		expect(bash('git log --oneline | head -5; ls -la; cat notes/a.md 2>/dev/null; sed "s/a/b/" x > /tmp/out')).toEqual(
			[],
		)
		expect(bash(`cat ${root}/docs/guide.md ${root}/package.json`)).toEqual([])
		for (const at of ['docs', 'bin/kit.mjs', 'references/a.md'])
			expect(opened({ name: 'Read', input: { file_path: `${root}/${at}` } }), at).toEqual([])
		expect(opened({ name: 'Grep', input: { pattern: '^/|skills' } })).toEqual([])
		expect(opened({ name: 'Glob', input: { pattern: '**/*.md' } })).toEqual([])
		// a Skill call names its skill itself
		expect(opened({ name: 'Skill', input: { skill: 'kit:code', args: `/ ${root}` } })).toEqual([])
	})

	it('cannot tell for a search over the plugin root, the skills folder, or a folder above them', () => {
		for (const path of [root, `${root}/`, `${root}/skills`, '/tmp', '/', '..'])
			for (const name of ['Grep', 'Glob'])
				expect(opened({ name, input: { pattern: 'x', path } }), `${name} ${path}`).toBeUndefined()
		expect(opened({ name: 'Glob', input: { pattern: `${root}/**/SKILL.md` } })).toBeUndefined()
		expect(opened({ name: 'Glob', input: { pattern: '../*/skills/*/SKILL.md' } })).toBeUndefined()
		for (const command of [
			`grep -r x ${root}`,
			`cd ${root} && cat skills/code/SKILL.md`,
			`cat ${root}/skills/*/SKILL.md`,
			`cat ${root}/skills/co*/SKILL.md`,
			`cat ${root}/skills/{code,other}/SKILL.md`,
			`P=${root}; cat $P/skills/code/SKILL.md`,
			'cat /tmp/skill-test-plugin-*/skills/code/SKILL.md',
			'find / -name SKILL.md',
			'find /tmp -name SKILL.md',
			'find "$TMPDIR" -name SKILL.md',
			'grep -r x ..',
		])
			expect(bash(command), command).toBeUndefined()
	})

	it('cannot tell for a script or a folder of the plugin that is in no skill, or a path that climbs', () => {
		for (const command of [
			`node ${root}/bin/kit.mjs check`,
			`cd ${root}/dist && node cli.js`,
			`cd ${root}/skills/code && cat ../other/SKILL.md`,
			`D=${root}/skills/code; cat $D/../other/SKILL.md`,
			`ls "$(dirname ${root}/skills/code)"`,
		])
			expect(bash(command), command).toBeUndefined()
	})

	it('follows a shell that stayed in the plugin after an earlier cd', () => {
		expect(bash('cat SKILL.md', `${root}/skills/code`)).toEqual(['skills/code'])
		expect(bash('cat ../other/SKILL.md', `${root}/skills/code`)).toBeUndefined()
		expect(bash('cat skills/code/SKILL.md', root)).toBeUndefined()
		expect(opened({ name: 'Grep', input: { pattern: 'x' }, cwd: root })).toBeUndefined()
	})

	it('counts a path of the plugin that a file tool writes, since a later command can run it', () => {
		const write = (content: string) => opened({ name: 'Write', input: { file_path: 'run.sh', content } })
		expect(write(`cat ${root}/skills/code/SKILL.md\n`)).toEqual(['skills/code'])
		expect(write(`node ${root}/bin/kit.mjs`)).toBeUndefined()
		expect(write('See /tmp and / for more.')).toEqual([])
	})

	it("takes a subagent's calls as the run's, and cannot tell for a subagent the plugin defines", () => {
		const prompt = `Read ${root}`
		expect(opened({ name: 'Task', input: { subagent_type: 'general-purpose', prompt } })).toEqual([])
		expect(opened({ name: 'Agent', input: { subagent_type: 'kit:reviewer', prompt } })).toBeUndefined()
	})

	it('leaves the calls it reads as they were', () => {
		const call = { name: 'Glob', input: { pattern: `${root}/skills/code/*` } }
		const before = structuredClone(call)
		opened(call)
		expect(call).toEqual(before)
	})
})

describe('the other paths openedPaths names (#869)', () => {
	const files = (...calls: OpenedCall[]) => openedPaths(calls, { ...copy, bins: ['kit'] }, posix)?.files
	const shell = (command: string, cwd?: string) => files({ name: 'Bash', input: { command }, cwd })
	const read = (file: string) => files({ name: 'Read', input: { file_path: `${root}/${file}` } })

	it('names each path a file tool or a shell command opened outside the skills, in lower case', () => {
		expect(read('dist/CLI.js')).toEqual(['dist/cli.js'])
		expect(files({ name: 'Grep', input: { pattern: 'x', path: `${root}/.agents/spec` } })).toEqual(['.agents/spec'])
		expect(files({ name: 'Glob', input: { pattern: `${root}/references/*.md` } })).toEqual(['references'])
		expect(shell(`cat ${root}/GLOSSARY.md ${root}/skills/code/SKILL.md`)).toEqual(['glossary.md'])
		expect(shell('git log --oneline | head -5')).toEqual([])
	})

	it('cannot tell them after a script of a skill, or a command run in the copy', () => {
		expect(shell(`node ${root}/skills/code/scripts/run.mjs`)).toBeUndefined()
		expect(shell(`cd ${root}/skills/code && ./run`)).toBeUndefined()
		expect(shell('cat SKILL.md', `${root}/skills/code`)).toBeUndefined()
	})

	it('cannot tell anything after an executable of the plugin, or a search of the whole plugin', () => {
		expect(openedPaths([{ name: 'Bash', input: { command: 'kit check' } }], { ...copy, bins: ['kit'] }, posix)).toBe(
			undefined,
		)
		expect(shell(`grep -r x ${root}`)).toBeUndefined()
	})
})
