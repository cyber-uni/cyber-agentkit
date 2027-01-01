import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { headlessInvocation } from '../headless/headless-invocation.js'
import {
	harnessLeaks,
	recordedHarness,
	renamedTierWarning,
	resolveModel,
	resolvePlanModels,
	type SkillTestHarness,
	sameFamilyJudge,
	skillTestHarness,
	skillTestHarnesses,
	subagentsWarning,
	subagentTool,
} from './skill-test-harness.js'
import type { TestPlan } from './test-plan.js'

describe('skillTestHarness', () => {
	it('drives Claude Code through the Agent SDK, with its isolation from the harness definition', () => {
		const claude = headlessInvocation('claude-code')
		expect(skillTestHarness('claude-code')).toEqual({
			id: 'claude-code',
			isolation: claude.supported === true ? claude.isolation : undefined,
			leaks: undefined,
			tiers: { low: 'haiku', small: 'haiku', mid: 'sonnet', top: 'opus', research: ['E-CC-H13'] },
		})
	})

	it('drives Codex through its CLI: one run writing only in its folder, no transcript, without the user config', () => {
		const codex = skillTestHarness('codex', 'gpt-5.6-luna')
		expect(codex).toMatchObject({
			id: 'codex',
			command: {
				executable: 'codex',
				args: [
					'exec',
					'--model',
					'gpt-5.6-luna',
					'--sandbox',
					'workspace-write',
					'--json',
					'--ephemeral',
					'--ignore-user-config',
					'--ignore-rules',
				],
				modelFlag: '--model',
			},
			isolation: { projectSkills: '.agents/skills', configDir: { env: 'CODEX_HOME', default: '~/.codex' } },
		})
	})

	it('answers a problem for a harness it has no driver for', () => {
		expect(skillTestHarness('opencode')).toEqual({
			problem: 'skill test cannot drive opencode; it drives claude-code, codex, copilot-cli, gemini-cli, qwen-code',
		})
		expect(skillTestHarness('vscode-copilot')).toHaveProperty('problem')
	})

	it('says what is missing to drive Cursor, whose run layout is not verified (#276)', () => {
		const cursor = skillTestHarness('cursor')
		expect('problem' in cursor && cursor.problem).toMatch(
			/^skill test cannot drive cursor: .*skill was used is not verified.*; it drives /,
		)
	})

	it.each([
		[
			'copilot-cli',
			['--model', 'm', '--output-format', 'json', '--allow-all-tools', '--disable-builtin-mcps'],
			'--plugin-dir',
		],
		['gemini-cli', ['--model', 'm', '--approval-mode', 'yolo', '--output-format', 'stream-json'], undefined],
		[
			'qwen-code',
			['--model', 'm', '--approval-mode', 'yolo', '--output-format', 'stream-json', '--auth-type', 'openai'],
			undefined,
		],
	] as const)(
		'drives %s with its prompt flag apart, so it can go last, and only on a login from a variable (#276)',
		(id, args, pluginFlag) => {
			const harness = skillTestHarness(id, 'm') as SkillTestHarness
			expect(harness.command).toMatchObject({ args, modelFlag: '--model', promptFlag: '-p' })
			expect(harness.command?.pluginFlag).toBe(pluginFlag)
			expect(harness.isolation.login.store).toBe('env')
			expect(harness.leaks).toBeUndefined()
		},
	)

	it('drives only harnesses whose definition declares where a run keeps its config, skills, plugins, and login', () => {
		for (const id of skillTestHarnesses) {
			const mode = headlessInvocation(id)
			expect(mode.supported === true && mode.isolation?.research.length).toBeTruthy()
		}
	})
})

describe('harnessLeaks (#278)', () => {
	const codex = (skillTestHarness('codex') as SkillTestHarness).isolation
	const home = (files: Record<string, string>) => {
		const folder = mkdtempSync(join(tmpdir(), 'codex-home-'))
		for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text)
		return { CODEX_HOME: folder }
	}

	it.each([['AGENTS.md'], ['AGENTS.override.md']])(
		'names the global instructions when the config folder holds %s',
		(name) => {
			expect(harnessLeaks(codex, home({ [name]: 'Answer in haiku.' }))).toMatch(/global AGENTS\.md/)
		},
	)

	it('names nothing when there is no global instructions file, or an empty one', () => {
		expect(harnessLeaks(codex, home({}))).toBeUndefined()
		expect(harnessLeaks(codex, home({ 'AGENTS.md': '\n' }))).toBeUndefined()
	})

	it.each([['CODEX_API_KEY'], ['CODEX_ACCESS_TOKEN']])(
		'names nothing when %s is the login, since the config folder is then empty',
		(name) => {
			expect(harnessLeaks(codex, { ...home({ 'AGENTS.md': 'Answer in haiku.' }), [name]: 'k' })).toBeUndefined()
		},
	)

	it('names nothing on Claude Code, whose runs always get an empty config folder', () => {
		expect(harnessLeaks((skillTestHarness('claude-code') as SkillTestHarness).isolation, {})).toBeUndefined()
	})
})

describe('recordedHarness (#278)', () => {
	it('tells the runs that had an empty config folder from those that kept the folder', () => {
		const codex = skillTestHarness('codex') as SkillTestHarness
		vi.stubEnv('CODEX_ACCESS_TOKEN', '')
		vi.stubEnv('CODEX_API_KEY', '')
		expect(recordedHarness(codex)).toBe('codex')
		vi.stubEnv('CODEX_API_KEY', 'k')
		expect(recordedHarness(codex)).not.toBe('codex')
		expect(recordedHarness(skillTestHarness('claude-code') as SkillTestHarness)).toBe('claude-code')
		vi.unstubAllEnvs()
	})
})

describe('resolveModel (R161)', () => {
	const claude = { id: 'claude-code' as const, tiers: { low: 'haiku', mid: 'sonnet', top: 'opus', research: [] } }
	const codex = { id: 'codex' as const }

	it("takes the harness's mid tier when no model is named, or its own default when its tiers are not known", () => {
		expect(resolveModel(claude, undefined)).toEqual({ model: 'sonnet', recorded: 'mid' })
		expect(resolveModel(codex, undefined)).toEqual({ model: undefined, recorded: 'default' })
	})

	it('turns a tier into the harness model and passes a model ID as given', () => {
		expect(resolveModel(claude, 'low')).toEqual({ model: 'haiku', recorded: 'low' })
		expect(resolveModel(claude, 'top')).toEqual({ model: 'opus', recorded: 'top' })
		expect(resolveModel(claude, 'claude-sonnet-5-5')).toEqual({
			model: 'claude-sonnet-5-5',
			recorded: 'claude-sonnet-5-5',
		})
		expect(resolveModel(codex, 'gpt-5.6-luna')).toEqual({ model: 'gpt-5.6-luna', recorded: 'gpt-5.6-luna' })
	})

	it('records a family alias as the portable tier it stands for, not the alias (#646)', () => {
		expect(resolveModel(claude, 'sonnet')).toEqual({ model: 'sonnet', recorded: 'mid' })
		expect(resolveModel(claude, 'haiku')).toEqual({ model: 'haiku', recorded: 'low' })
		expect(resolveModel(claude, 'opus')).toEqual({ model: 'opus', recorded: 'top' })
	})

	it('answers a problem for a tier the harness does not map', () => {
		expect(resolveModel(codex, 'mid')).toEqual({
			problem: 'codex has no known mid-tier model; name a model ID instead of the tier',
		})
		expect(resolveModel(codex, 'small')).toEqual({
			problem: 'codex has no known low-tier model; name a model ID instead of the tier',
		})
	})

	it('still takes the old tier word small as low, and says it was renamed (civitas 0014)', () => {
		expect(resolveModel(claude, 'small')).toEqual({
			model: 'haiku',
			recorded: 'low',
			renamed: { from: 'small', to: 'low' },
		})
		expect(renamedTierWarning('--model', { from: 'small', to: 'low' })).toBe(
			'deprecated-tier: --model names the tier small, which is now low; small stops working in a later release, so name low',
		)
	})
})

describe('resolvePlanModels (R161)', () => {
	const plan = (models: (string | undefined)[]): TestPlan => ({
		runs: 3,
		threshold: 2,
		timeout: 300,
		concurrency: 1,
		criteria: [],
		notTested: [],
		notRun: [],
		cases: models.map((model, index) => ({
			id: `c${index + 1}`,
			kind: 'outcome',
			prompt: 'p',
			rubrics: {},
			judged: {},
			...(model ? { model } : {}),
		})),
	})
	const claude = skillTestHarness('claude-code') as Exclude<ReturnType<typeof skillTestHarness>, { problem: string }>

	it("resolves each case's own tier and records the test's model on the plan", () => {
		const resolved = resolvePlanModels(plan([undefined, 'top', 'm-1']), claude, 'low')
		expect(resolved).toMatchObject({ model: 'haiku', plan: { model: 'haiku', recorded: 'low' }, warnings: [] })
		expect('plan' in resolved && resolved.plan.cases.map((item) => item.model)).toEqual([undefined, 'opus', 'm-1'])
		expect('plan' in resolved && resolved.plan.cases.map((item) => item.recorded)).toEqual([undefined, 'top', 'm-1'])
	})

	it('records `default` when the harness picks the model, and names the case whose tier it does not map', () => {
		const codex = skillTestHarness('codex') as typeof claude
		expect(resolvePlanModels(plan([undefined]), codex, undefined)).toMatchObject({
			model: undefined,
			plan: { model: 'default', recorded: 'default' },
		})
		expect(resolvePlanModels(plan([undefined, 'mid']), codex, 'gpt-x')).toEqual({
			problem: 'case c2: codex has no known mid-tier model; name a model ID instead of the tier',
		})
	})

	it('warns for each case that names the old tier word small (civitas 0014)', () => {
		const resolved = resolvePlanModels(plan(['small', 'low']), claude, 'mid')
		expect('plan' in resolved && resolved.plan.cases.map((item) => item.model)).toEqual(['haiku', 'haiku'])
		expect('plan' in resolved && resolved.plan.cases.map((item) => item.recorded)).toEqual(['low', 'low'])
		expect(resolved).toMatchObject({
			warnings: [renamedTierWarning('case c1', { from: 'small', to: 'low' })],
		})
	})
})

describe('sameFamilyJudge (civitas 0013)', () => {
	it('warns when the judge and the runs are of one family, naming both models', () => {
		expect(sameFamilyJudge('sonnet', ['sonnet'], 'claude-code')).toMatch(
			/^same-family-judge: the judge \(sonnet\) is of the Claude family, as the runs \(sonnet\) are/,
		)
		expect(sameFamilyJudge('opus', ['haiku', 'claude-sonnet-5-5'], 'claude-code')).toContain(
			'as the runs (haiku, claude-sonnet-5-5) are',
		)
		expect(sameFamilyJudge('default', ['default'], 'codex')).toContain("of the codex's default family")
	})

	it('stays quiet for a judge of another family, or with no judge', () => {
		expect(sameFamilyJudge('gpt-5.6-luna', ['sonnet'], 'claude-code')).toBeUndefined()
		expect(sameFamilyJudge(undefined, ['sonnet'], 'claude-code')).toBeUndefined()
		expect(sameFamilyJudge('gemini-3-pro', ['default'], 'codex')).toBeUndefined()
	})
})

describe('subagentTool and subagentsWarning (#439)', () => {
	const claude = skillTestHarness('claude-code') as Exclude<ReturnType<typeof skillTestHarness>, { problem: string }>
	const codex = skillTestHarness('codex') as typeof claude
	const plan = (subagents: boolean): TestPlan => ({
		runs: 3,
		threshold: 2,
		timeout: 300,
		concurrency: 1,
		criteria: [],
		notTested: [],
		notRun: [],
		cases: [
			{
				id: 'review',
				kind: 'outcome',
				prompt: 'p',
				rubrics: {},
				judged: {},
				...(subagents ? { subagents: true } : {}),
			},
		],
	})

	it("names Claude Code's subagent tool for a case that asks for it, and none for one that does not (E-CC-H15)", () => {
		expect(subagentTool(claude, { subagents: true })).toBe('Agent')
		expect(subagentTool(claude, {})).toBeUndefined()
	})

	it('names no tool on Codex, whose runs all have it (E-CODEX-H8), and gives no warning there', () => {
		expect(subagentTool(codex, { subagents: true })).toBeUndefined()
		expect(subagentsWarning(codex, plan(true))).toBeUndefined()
	})

	it('warns, naming the cases, when the harness definition does not say how a run gets one', () => {
		const unknown = { ...claude, isolation: { ...claude.isolation, subagents: undefined } }
		expect(subagentsWarning(unknown, plan(true))).toBe(
			'subagents-unavailable: skill test does not know how a claude-code run gets a subagent tool, so these cases run without one, in both arms: review',
		)
		expect(subagentsWarning(unknown, plan(false))).toBeUndefined()
	})
})
