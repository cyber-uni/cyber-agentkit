import { describe, expect, it } from 'vitest'
import { modelsNamed, resolveModels } from './model-probe.js'
import { type SkillTestHarness, skillTestHarness } from './skill-test-harness.js'

describe('modelsNamed (#567)', () => {
	const listed = [
		{ value: 'default', resolvedModel: 'claude-opus-5-5' },
		{ value: 'sonnet', resolvedModel: 'claude-sonnet-5-5' },
		{ value: 'claude-opus-5-5', resolvedModel: 'claude-opus-5-5' },
	]

	it('maps an alias and `default` to the model ID the harness lists for them', () => {
		expect(modelsNamed(listed, ['sonnet', 'default'])).toEqual({
			sonnet: 'claude-sonnet-5-5',
			default: 'claude-opus-5-5',
		})
	})

	it('maps a model ID to itself, and leaves out a name the harness does not list', () => {
		expect(modelsNamed(listed, ['claude-opus-5-5', 'gpt-x'])).toEqual({ 'claude-opus-5-5': 'claude-opus-5-5' })
	})
})

describe('resolveModels (#567)', () => {
	it('asks a harness that reports no model nothing, so its runs key by the name passed', async () => {
		const codex = skillTestHarness('codex') as SkillTestHarness
		expect(await resolveModels(codex, ['gpt-x'])).toEqual({ models: {} })
	})
})
