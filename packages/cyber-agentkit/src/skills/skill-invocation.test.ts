import { describe, expect, it } from 'vitest'

import { skillInvocation } from './skill-invocation.js'

describe('skillInvocation', () => {
	it('namespaces a Claude Code plugin skill by plugin', () => {
		expect(skillInvocation('claude-code', { plugin: 'my-plugin', skill: 'review' })).toEqual({
			text: '/my-plugin:review',
			namespaced: true,
			research: 'E-CC-S1',
		})
	})

	it('uses the bare skill name as a slash command in Cursor and Copilot CLI', () => {
		expect(skillInvocation('cursor', { plugin: 'p', skill: 'review' })?.text).toBe('/review')
		expect(skillInvocation('copilot-cli', { plugin: 'p', skill: 'review' })?.text).toBe('/review')
	})

	it('mentions a Codex plugin skill with $ and its plugin-qualified name', () => {
		expect(skillInvocation('codex', { plugin: 'my-plugin', skill: 'review' })).toEqual({
			text: '$my-plugin:review',
			namespaced: true,
			research: 'E-SR-CODEX-18',
		})
	})

	it('namespaces a plugin skill by plugin in Copilot in VS Code', () => {
		expect(skillInvocation('vscode-copilot', { plugin: 'my-plugin', skill: 'review' })).toEqual({
			text: '/my-plugin:review',
			namespaced: true,
			research: 'E-VSC-S1',
		})
	})

	it('uses the bare skill name as a slash command in Cline', () => {
		expect(skillInvocation('cline', { plugin: 'p', skill: 'review' })).toMatchObject({
			text: '/review',
			namespaced: false,
		})
	})

	it('uses the bare skill name as a slash command in Kilo Code', () => {
		expect(skillInvocation('kilo', { plugin: 'p', skill: 'review' })).toEqual({
			text: '/review',
			namespaced: false,
			research: 'E-KILO-S3',
		})
	})

	it('uses the bare skill name as a slash command in OpenCode', () => {
		expect(skillInvocation('opencode', { plugin: 'p', skill: 'deploy' })).toEqual({
			text: '/deploy',
			namespaced: false,
			research: 'E-OC-S3',
		})
	})

	it.each(['gemini-cli', 'qwen-code', 'crush', 'openhands', 'augment', 'grok'] as const)(
		'returns undefined for %s, where no typed form of a plugin skill is confirmed',
		(harness) => {
			expect(skillInvocation(harness, { plugin: 'p', skill: 'review' })).toBeUndefined()
		},
	)
})
