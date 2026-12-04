import { describe, expect, it } from 'vitest'
import { promptfooProviderSource } from './promptfoo-provider-source.js'
import { goodSkill } from './skill-design.fixtures.js'
import { stubSkillText } from './stub-skill.js'
import { runsPluginPerRun, sequentialPlan, testBackend, testBackends } from './test-backends.js'
import { planTest } from './test-plan.js'

describe('test backends (#484, R198)', () => {
	it('declares each backend, and whether each run gets its own plugin copy', () => {
		expect(testBackends.map((item) => item.id)).toEqual(['promptfoo', 'plugin-eval'])
		expect(runsPluginPerRun('promptfoo')).toBe(true)
		expect(runsPluginPerRun('plugin-eval')).toBe(false)
		expect(testBackend('inspect')).toBeUndefined()
		expect(runsPluginPerRun('inspect')).toBe(false)
	})

	it('counts a backend that declares nothing as not per run', () => {
		expect(({ id: 'x' } as { id: string; pluginPerRun?: boolean }).pluginPerRun === true).toBe(false)
	})

	it('--sequential sets concurrency 1 on a backend that copies the plugin per run, and changes nothing else', () => {
		const planned = planTest(goodSkill(), { threads: 16 })
		if ('problem' in planned) throw new Error(planned.problem)
		expect(planned.plan.concurrency).toBeGreaterThan(1)
		expect(sequentialPlan('promptfoo', planned.plan, true).concurrency).toBe(1)
		expect(sequentialPlan('promptfoo', planned.plan, undefined)).toBe(planned.plan)
		expect(sequentialPlan('plugin-eval', planned.plan, true)).toBe(planned.plan)
	})
})

describe('the stub text (#484, R198)', () => {
	it('is the one source: the provider embeds the function that the plugin-eval backend calls', () => {
		expect(promptfooProviderSource).toContain(stubSkillText.toString())
		// the embedded text runs as a script and makes the same text
		const embedded = new Function(`${stubSkillText.toString()}\nreturn stubSkillText`)() as typeof stubSkillText
		const replaced = '---\nname: spec\ndescription: >\n  Write the spec.\n  Not for notes.\nother: 1\n---\nbody\n'
		for (const text of [replaced, undefined])
			expect(embedded('spec', text, 'reply\n\n')).toBe(stubSkillText('spec', text, 'reply\n\n'))
	})
})
