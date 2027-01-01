import { describe, expect, it } from 'vitest'
import type { HarnessId } from '../harness/harness-id.js'
import { readCliEvent } from './cli-events.js'

const read = (harness: HarnessId, event: unknown) => readCliEvent(harness, event, '.agents/skills')

// The events below are shortened from real output: E-CODEX-H7, E-COPILOT-H7, E-GEM-H6, and E-QWEN-H5.
describe('readCliEvent', () => {
	it.each<[HarnessId, unknown]>([
		[
			'codex',
			{
				type: 'item.started',
				item: { type: 'command_execution', command: "sed -n '1,200p' .agents/skills/demo/SKILL.md" },
			},
		],
		[
			'copilot-cli',
			{ type: 'tool.execution_start', data: { toolCallId: 'c1', toolName: 'skill', arguments: { skill: 'demo' } } },
		],
		['gemini-cli', { type: 'tool_use', tool_name: 'activate_skill', tool_id: 't', parameters: { name: 'demo' } }],
		[
			'qwen-code',
			{
				type: 'assistant',
				message: { content: [{ type: 'tool_use', id: 'c1', name: 'skill', input: { skill: 'demo' } }] },
			},
		],
	])('names the skill a %s run uses', (harness, event) => {
		expect(read(harness, event)).toMatchObject({ skill: 'demo' })
	})

	it.each<[HarnessId, unknown]>([
		['codex', { type: 'item.started', item: { type: 'command_execution', command: 'ls' } }],
		['copilot-cli', { type: 'tool.execution_start', data: { toolName: 'bash', arguments: { command: 'ls' } } }],
		['gemini-cli', { type: 'tool_use', tool_name: 'run_shell_command', parameters: { command: 'ls' } }],
		[
			'qwen-code',
			{ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'run_shell_command', input: {} }] } },
		],
	])('names no skill for another tool of %s', (harness, event) => {
		expect(read(harness, event)).not.toHaveProperty('skill')
	})

	it.each<[HarnessId, unknown, object]>([
		['codex', { type: 'item.completed', item: { type: 'agent_message', text: 'done' } }, { reply: 'done' }],
		[
			'copilot-cli',
			{ type: 'assistant.message', data: { model: 'm', content: 'done', outputTokens: 7 } },
			{ reply: 'done' },
		],
		['gemini-cli', { type: 'message', role: 'assistant', content: 'do', delta: true }, { replyPart: 'do' }],
		[
			'qwen-code',
			{
				type: 'result',
				subtype: 'success',
				is_error: false,
				result: 'done',
				usage: { input_tokens: 3, output_tokens: 2 },
			},
			{ reply: 'done', ok: true },
		],
	])('reads the reply of a %s run', (harness, event, said) => {
		expect(read(harness, event)).toMatchObject(said)
	})

	it('drops what Gemini CLI said before a tool call, and never takes the prompt for a reply', () => {
		expect(read('gemini-cli', { type: 'tool_use', tool_name: 'write_file', parameters: {} })).toEqual({ reply: '' })
		expect(read('gemini-cli', { type: 'message', role: 'user', content: 'hi' })).toEqual({})
	})

	it('keeps the reply when a Copilot CLI message holds only a tool call', () => {
		expect(read('copilot-cli', { type: 'assistant.message', data: { content: '', toolRequests: [{}] } })).toEqual({})
	})

	it.each<[HarnessId, unknown]>([
		['codex', { type: 'turn.completed', usage: { input_tokens: 200, output_tokens: 14 } }],
		['gemini-cli', { type: 'result', status: 'success', stats: { input_tokens: 200, output_tokens: 14 } }],
		['qwen-code', { type: 'result', is_error: false, result: '', usage: { input_tokens: 200, output_tokens: 14 } }],
	])('counts the tokens of a %s run', (harness, event) => {
		expect(read(harness, event).usage).toEqual({ prompt: 200, completion: 14 })
	})

	it.each<[HarnessId, unknown]>([
		['codex', { type: 'turn.failed', error: { message: 'refused' } }],
		['copilot-cli', { type: 'session.error', data: { errorType: 'authentication', message: 'refused' } }],
		['gemini-cli', { type: 'result', status: 'error', error: { type: 'unknown', message: 'refused' }, stats: {} }],
		['qwen-code', { type: 'result', subtype: 'error_during_execution', is_error: true, error: { message: 'refused' } }],
	])('reads why a %s run failed', (harness, event) => {
		expect(read(harness, event)).toMatchObject({ error: 'refused' })
	})

	it('takes a Copilot CLI run that exited zero as a success, and one that did not as no success', () => {
		expect(read('copilot-cli', { type: 'result', exitCode: 0 })).toEqual({ ok: true })
		expect(read('copilot-cli', { type: 'result', exitCode: 1 })).toEqual({})
	})
})
