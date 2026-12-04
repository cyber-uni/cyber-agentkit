import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { harnessIds } from '../harness/harness-id.js'
import { subagentDefinitions, subagentDefinitionsVerified } from './subagent-definitions.js'

const evidence = readFileSync(
	new URL('../../../../.research/subagent-definitions/evidence.md', import.meta.url),
	'utf8',
)

describe('subagentDefinitions', () => {
	it('reads Markdown agents from .claude/agents in Claude Code, named by the name field', () => {
		expect(subagentDefinitions('claude-code')).toEqual({
			project: ['.claude/agents'],
			user: ['.claude/agents'],
			extensions: ['.md'],
			format: 'markdown',
			required: ['name', 'description'],
			name: 'name-field',
			research: ['E-SA-CC-1', 'E-SA-CC-2'],
		})
	})

	it('reads TOML agents in Codex, with the prompt in a required developer_instructions field', () => {
		const definitions = subagentDefinitions('codex')
		expect(definitions?.format).toBe('toml')
		expect(definitions?.extensions).toEqual(['.toml'])
		expect(definitions?.project).toEqual(['.codex/agents'])
		expect(definitions?.required).toContain('developer_instructions')
	})

	it('names a Copilot CLI agent by its file name and writes .agent.md first', () => {
		const definitions = subagentDefinitions('copilot-cli')
		expect(definitions?.name).toBe('file-name')
		expect(definitions?.extensions[0]).toBe('.agent.md')
		expect(definitions?.project).toEqual(['.github/agents'])
		expect(definitions?.user).toEqual(['.copilot/agents'])
	})

	it("lists Cursor's own folder before the Claude and Grok ones it also reads", () => {
		expect(subagentDefinitions('cursor')?.project).toEqual(['.cursor/agents', '.claude/agents', '.grok/agents'])
	})

	it('reads OpenHands .agents/agents before .openhands/agents', () => {
		expect(subagentDefinitions('openhands')?.project).toEqual(['.agents/agents', '.openhands/agents'])
	})

	it.each(['cline', 'crush'] as const)(
		'returns undefined for %s, whose agent definitions are not verified',
		(harness) => {
			expect(subagentDefinitions(harness)).toBeUndefined()
		},
	)

	it.each(harnessIds)('returns an entry for %s exactly when it is verified', (harness) => {
		expect(subagentDefinitions(harness) !== undefined).toBe(subagentDefinitionsVerified.includes(harness))
	})

	it.each(subagentDefinitionsVerified)('backs %s with evidence logged as verified', (harness) => {
		const definitions = subagentDefinitions(harness)
		expect(definitions?.research.length).toBeGreaterThan(0)
		for (const id of definitions?.research ?? []) {
			const row = evidence.split('\n').find((line) => line.startsWith(`| ${id} |`))
			expect(row, id).toMatch(/\| verified \|/)
		}
	})

	it.each(subagentDefinitionsVerified)('lists relative folders and dotted extensions for %s', (harness) => {
		const definitions = subagentDefinitions(harness)
		for (const folder of [...(definitions?.project ?? []), ...(definitions?.user ?? [])]) {
			expect(folder).toMatch(/^\.[^/]+(\/[^/]+)*$/)
		}
		for (const extension of definitions?.extensions ?? []) expect(extension).toMatch(/^\./)
	})
})
