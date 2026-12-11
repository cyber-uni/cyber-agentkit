import { describe, expect, it } from 'vitest'
import { promptfooConfig } from './promptfoo-config.js'
import { shippedSandbox } from './skill-design.fixtures.js'
import { type SkillTestHarness, skillTestHarness } from './skill-test-harness.js'
import type { PlannedCase, TestPlan } from './test-plan.js'

const planOf = (item: Partial<PlannedCase>): TestPlan =>
	({
		runs: 1,
		threshold: 1,
		timeout: 60,
		concurrency: 1,
		criteria: [],
		notTested: [],
		notRun: [],
		cases: [{ id: 'carry', kind: 'outcome', prompt: 'p', rubrics: {}, judged: {}, ...item }],
	}) as unknown as TestPlan

const config = (item: Partial<PlannedCase>, plugin?: Record<string, unknown>) =>
	promptfooConfig(planOf(item), {
		skillName: 'demo',
		skillFolder: '/skill',
		provider: 'provider.mjs',
		harness: skillTestHarness('claude-code') as SkillTestHarness,
		sandbox: shippedSandbox('claude-code'),
		...(plugin ? { plugin: plugin as never } : {}),
	}) as { tests: { vars: Record<string, string> }[]; providers: { config: Record<string, unknown> }[] }

describe('promptfooConfig stubs (#484)', () => {
	it('passes a case stubs to the provider as a JSON var of name to absolute path', () => {
		const { tests } = config({ stubs: { spec: '/e/stubs/spec.md', 'sdd2:implement': '/e/stubs/i.md' } })
		expect(JSON.parse(tests[0]?.vars['stubs'] ?? '')).toEqual({
			spec: '/e/stubs/spec.md',
			'sdd2:implement': '/e/stubs/i.md',
		})
	})

	it('passes no var for a case without stubs', () => {
		expect(config({}).tests[0]?.vars).not.toHaveProperty('stubs')
		expect(config({ stubs: {} }).tests[0]?.vars).not.toHaveProperty('stubs')
	})

	it("passes a case's own turn cap to the provider, and none when it sets none (#600)", () => {
		expect(config({ turnCap: 40 }).tests[0]?.vars['turnCap']).toBe('40')
		expect(config({}).tests[0]?.vars).not.toHaveProperty('turnCap')
	})

	it("names each dependency by its manifest name in both arms' provider config", () => {
		const { providers } = config(
			{},
			{ name: 'kit', withSkill: '/w', baseline: '/b', dependencies: ['/d/sdd2'], dependencyNames: ['sdd2'] },
		)
		for (const provider of providers) {
			expect(provider.config).toMatchObject({ dependencyDirs: ['/d/sdd2'], dependencyNames: ['sdd2'] })
		}
	})

	it("hands both arms the original plugin's eval folders, for their checks (#582)", () => {
		const evals = [{ at: 'skills/notes/evals', from: '/p/skills/notes/evals' }]
		const { providers } = config({}, { name: 'kit', withSkill: '/w', baseline: '/b', evals })
		for (const provider of providers) expect(provider.config).toMatchObject({ pluginEvals: evals })
	})
})
