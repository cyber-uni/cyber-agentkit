// biome-ignore-all lint/suspicious/noTemplateCurlyInString: these are shell scripts as text
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { behavioralPart } from './case-fields.js'
import { readDeclaredEffects, unsandboxedEffectProblem } from './declared-effects.js'
import { effectCalls, takesOverride } from './effect-calls.js'
import { checkEffects } from './effect-checks.js'
import { createSkillCommand } from './skill.command.js'
import { checkSkill } from './skill-check.js'
import { byId, goodEvals, goodSkill, goodSkillMd, shippedSandbox } from './skill-design.fixtures.js'
import type { PromptfooRun } from './skill-test.js'

// Every script here is text the checks read. None is made executable or run.
const declares = (effects: string) => goodSkillMd.replace('\n---\n', `\nmetadata:\n  effects: ${effects}\n---\n`)
const caseWith = (extra: string) => goodEvals.replace('files: files/two-prs }', `files: files/two-prs${extra} }`)
const adapter = '#!/bin/sh\n# one way to stop\n"${AFK_CMD:-shutdown.exe}" /s /t "$1"\n'
const skillWith = ({ effects, script, extra = '' }: { effects?: string; script?: string; extra?: string }) =>
	goodSkill({
		...(effects ? { 'SKILL.md': declares(effects) } : {}),
		...(script ? { 'scripts/afk.sh': script } : {}),
		'evals/evals.yaml': caseWith(extra),
	})
const results = (skill: ReturnType<typeof goodSkill>) => byId(checkEffects(skill) ?? [])

describe('effectCalls (#749)', () => {
	const calls = (file: string, text: string) => effectCalls(file, text).map(({ command, line }) => `${line} ${command}`)

	it('finds a command where a shell runs it, or holds it as a default', () => {
		expect(
			calls(
				'a.sh',
				[
					'# shutdown now',
					'sudo shutdown -h now',
					'if true; then reboot; fi',
					'"${STOP_CMD:-shutdown.exe}" /s',
					'systemctl --no-wall poweroff',
					'systemctl status nginx',
					'echo "it will shutdown soon"',
					'mode=shutdown',
					'case "$1" in',
					'  shutdown) plan ;;',
					'  reboot|halt) plan ;;',
					'esac',
					'my-shutdown --soon',
					'run=(sudo -n shutdown -h +2)',
					'exe="$(command -v shutdown.exe || true)"',
				].join('\n'),
			),
		).toEqual(['2 shutdown', '3 reboot', '4 shutdown.exe', '5 systemctl', '14 shutdown', '15 shutdown.exe'])
	})

	it('finds one that other languages start, and not an event or a word of that name', () => {
		expect(
			calls(
				'a.mjs',
				[
					"server.on('shutdown', close)",
					"const states = ['halt', 'reboot']",
					"execFileSync('shutdown', ['-h', 'now'])",
					"spawn('systemctl', ['suspend'])",
					"execFileSync('gh', ['pr', 'merge', number])",
					"execFileSync('gh', ['pr', 'view', number])",
				].join('\n'),
			),
		).toEqual(['3 shutdown', '4 systemctl', '5 gh'])
		expect(calls('a.ps1', '# Stop-Computer\nStop-Computer -Force')).toEqual(['2 powershell'])
		expect(calls('a.sh', 'npm publish --access public\nnpm run publish-docs\nnpm view publish')).toEqual(['1 npm'])
	})

	it('reads an override or a dry-run switch, and no variable that only describes the machine', () => {
		expect(takesOverride('"${AFK_CMD:-stop}"')).toBe(true)
		expect(takesOverride('process.env.STOP_CMD')).toBe(true)
		expect(takesOverride('if (args.includes("--dry-run"))')).toBe(true)
		expect(takesOverride('cd "${HOME:-/root}"; "$1"')).toBe(false)
	})
})

describe('the effects a skill declares (#749)', () => {
	it('reads them as names separated by spaces, and refuses a list or another form', () => {
		const read = (effects: unknown) => readDeclaredEffects({ frontmatter: { metadata: { effects } } })
		expect(read('system:power  net:github-write')).toEqual({ effects: ['system:power', 'net:github-write'] })
		expect(read(['system:power']).problem).toContain('is not a string')
		expect(read('power system:power')).toEqual({
			effects: ['system:power'],
			problem: expect.stringContaining('names power'),
		})
		expect(readDeclaredEffects({ frontmatter: undefined })).toEqual({ effects: [] })
	})

	it('reports nothing for a skill that declares none and makes none', () => {
		expect(checkEffects(goodSkill())).toBeUndefined()
		expect(checkSkill(goodSkill(), [], () => ({ outcomes: [] })).aspects.map(({ aspect }) => aspect)).not.toContain(
			'effects',
		)
	})

	it('warns of an effect a script makes that the skill does not declare, and fails no critical check', () => {
		const skill = skillWith({ script: adapter })
		expect(results(skill)).toMatchObject({
			'EFF-1': { status: 'skipped' },
			'EFF-2': { status: 'skipped' },
			'EFF-3': {
				status: 'fail',
				message: expect.stringContaining('scripts/afk.sh:3 calls shutdown.exe (system:power)'),
			},
		})
		const before = checkSkill(goodSkill(), [], () => ({ outcomes: [] }))
		const report = checkSkill(skill, [], () => ({ outcomes: [] }))
		expect(report.critical).toBe(before.critical)
		expect(
			report.aspects.find(({ aspect }) => aspect === 'effects')?.checks.every((c) => c.severity === 'warning'),
		).toBe(true)
	})

	it('passes a skill with one adapter whose case stubs the command it calls', () => {
		const skill = skillWith({
			effects: 'system:power',
			script: adapter,
			extra: ', stubs: { commands: [shutdown.exe] }',
		})
		expect(checkEffects(skill)).toEqual(['EFF-1', 'EFF-2', 'EFF-3'].map((id) => ({ id, status: 'pass' })))
	})

	it('EFF-1 names an adapter with no override, one called by its path, and an effect made in two scripts', () => {
		const message = (script: string, more: Record<string, string> = {}) =>
			byId(checkEffects(goodSkill({ 'SKILL.md': declares('system:power'), 'scripts/afk.sh': script, ...more })) ?? [])[
				'EFF-1'
			]?.message
		expect(message('#!/bin/sh\nshutdown -h now\n')).toContain('takes no override')
		expect(message('#!/bin/sh\n"${AFK_CMD:-/mnt/c/Windows/System32/shutdown.exe}" /s\n')).toContain(
			'by its path, which no stub replaces',
		)
		expect(message(adapter, { 'scripts/other.sh': adapter })).toContain('scripts/afk.sh, scripts/other.sh each make it')
		expect(message('#!/bin/sh\necho hi\n')).toContain('no script of the skill takes an override')
	})

	it('EFF-1 takes an effect with no known command on the word of a script with an override', () => {
		const skill = skillWith({ effects: 'net:chat-post', script: '#!/bin/sh\n"${POST_CMD:-poster}" "$1"\n' })
		expect(results(skill)['EFF-1']).toEqual({ id: 'EFF-1', status: 'pass' })
		expect(results(skill)['EFF-2']?.message).toContain('case two-prs: net:chat-post is not stubbed')
	})

	it('EFF-2 takes a case that stubs each command called, is outside, or reaches none', () => {
		const status = (extra: string) => results(skillWith({ effects: 'system:power', script: adapter, extra }))['EFF-2']
		expect(status('')?.message).toContain('case two-prs: system:power (shutdown.exe) is not stubbed')
		expect(status(', stubs: { commands: [shutdown] }')?.status).toBe('fail')
		for (const extra of [', effects: outside', ', effects: none']) expect(status(extra)?.status).toBe('pass')
	})

	it('hashes a case as before when it only says it reaches no effect', () => {
		expect(behavioralPart({ id: 'a', effects: 'none' })).toEqual({ id: 'a' })
		expect(behavioralPart({ id: 'a', effects: 'outside' })).toEqual({ id: 'a', effects: 'outside' })
	})
})

describe('a skill that declares a system effect and runs with no sandbox (#749)', () => {
	const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
	vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
	afterEach(() => void stderr.mockClear())

	it('is refused for a system effect alone, and only without a sandbox', () => {
		const skill = (effects: string) => ({ frontmatter: { metadata: { effects } } })
		const [contained, open] = [shippedSandbox('claude-code'), shippedSandbox('folder-only')]
		expect(unsandboxedEffectProblem(skill('system:power'), open)).toContain('declares system:power')
		expect(unsandboxedEffectProblem(skill('system:power'), contained)).toBeUndefined()
		expect(unsandboxedEffectProblem(skill('system:power'), contained, false)).toContain('run it on promptfoo')
		expect(unsandboxedEffectProblem(skill('net:github-write'), open)).toBeUndefined()
	})

	it.each([
		['--sandbox', 'folder-only'],
		['--backend', 'plugin-eval'],
	])('skill test stops before any run with %s %s', async (...flags) => {
		vi.stubEnv('HOME', mkdtempSync(join(tmpdir(), 'effects-home-')))
		const ran = vi.fn<PromptfooRun>(async () => ({ problem: 'no run may start' }))
		const skill = skillWith({ effects: 'system:power', script: adapter })
		await expect(
			cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' })
				.command(
					createSkillCommand({
						runPromptfoo: ran,
						runPluginEval: vi.fn(async () => ({ problem: 'no run may start' })),
						listPlugins: async () => ({ plugins: [] }),
						resolveModels: async () => ({ models: {} }),
						installedPlugins: async () => [],
					}),
				)
				.parse(['node', 'cyber-agentkit', 'skill', 'test', skill.folder, '--root', skill.folder, ...flags])
				.then((code) => (typeof code === 'number' && code !== 0 ? Promise.reject(code) : code)),
		).rejects.toBeDefined()
		expect(ran).not.toHaveBeenCalled()
		expect(stderr.mock.calls.map(([text]) => String(text)).join('')).toContain('error: effect-uncontained: ')
		vi.unstubAllEnvs()
	})
})
