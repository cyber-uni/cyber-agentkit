import type { HarnessId } from '../harness/harness-id.js'

/** What one line of a harness's JSON output says about its run; a line that says nothing of it reads as an empty object. */
export type CliEvent = {
	/** The reply so far: the last one read is the run's. */
	reply?: string
	/** A piece to add to the reply so far. */
	replyPart?: string
	/** Tokens to add to the run's count. */
	usage?: { prompt: number; completion: number }
	/** The skill the run started to use, with no plugin prefix added or removed. */
	skill?: string
	/** What made the run fail. */
	error?: string
	/** The harness ended the run as a success, whatever error it recovered from on the way. */
	ok?: true
}

/**
 * Reads one JSON line of a harness driven through its own CLI. Each harness prints events of its own:
 *
 * - Codex (E-CODEX-H7): a skill's use shows only as a command that reads `<projectSkills>/<skill>/SKILL.md`.
 * - Copilot CLI (E-COPILOT-H6, E-COPILOT-H7): the `skill` tool. No event counts the tokens a run read.
 * - Gemini CLI (E-GEM-H5, E-GEM-H6): the `activate_skill` tool. The reply comes in pieces.
 * - Qwen Code (E-QWEN-H4, E-QWEN-H5): the `skill` tool. A subagent's messages name the call they belong to.
 *
 * The provider `skill test` writes embeds this function's text, so it uses nothing from outside itself.
 */
export function readCliEvent(harness: HarnessId, event: any, projectSkills: string): CliEvent {
	const count = (value: unknown) => (typeof value === 'number' ? value : 0)
	if (!event || typeof event !== 'object') return {}
	if (harness === 'codex') {
		const item = event.item
		if (event.type === 'item.completed' && item?.type === 'agent_message') return { reply: String(item.text ?? '') }
		if (event.type === 'item.started' && item?.type === 'command_execution') {
			const read = new RegExp(`${projectSkills.split('.').join('\\.')}/([\\w.-]+)/SKILL\\.md`)
			const skill = read.exec(String(item.command ?? ''))?.[1]
			return skill ? { skill } : {}
		}
		if (event.type === 'turn.completed' && event.usage)
			return { usage: { prompt: count(event.usage.input_tokens), completion: count(event.usage.output_tokens) } }
		if (event.type === 'turn.failed') return { error: String(event.error?.message ?? 'the turn failed') }
		if (event.type === 'error') return { error: String(event.message ?? 'error') }
		return {}
	}
	if (harness === 'copilot-cli') {
		const data = event.data ?? {}
		if (event.type === 'assistant.message' && data.content) return { reply: String(data.content) }
		if (event.type === 'tool.execution_start' && data.toolName === 'skill')
			return { skill: String(data.arguments?.skill ?? '') }
		if (event.type === 'session.error') return { error: String(data.message ?? 'error') }
		if (event.type === 'result' && event.exitCode === 0) return { ok: true }
		return {}
	}
	if (harness === 'gemini-cli') {
		if (event.type === 'message' && event.role === 'assistant')
			return event.delta ? { replyPart: String(event.content ?? '') } : { reply: String(event.content ?? '') }
		// What the model said before a tool call is not its final reply.
		if (event.type === 'tool_use')
			return {
				reply: '',
				...(event.tool_name === 'activate_skill' ? { skill: String(event.parameters?.name ?? '') } : {}),
			}
		if (event.type === 'result') {
			const usage = { prompt: count(event.stats?.input_tokens), completion: count(event.stats?.output_tokens) }
			return event.status === 'success'
				? { usage, ok: true }
				: { usage, error: String(event.error?.message ?? event.status) }
		}
		return {}
	}
	if (harness === 'qwen-code') {
		if (event.type === 'assistant' && Array.isArray(event.message?.content)) {
			const call = event.message.content.find((part: any) => part?.type === 'tool_use' && part.name === 'skill')
			return call ? { skill: String(call.input?.skill ?? '') } : {}
		}
		if (event.type === 'result') {
			const usage = { prompt: count(event.usage?.input_tokens), completion: count(event.usage?.output_tokens) }
			return event.is_error
				? { usage, error: String(event.error?.message ?? event.subtype ?? 'error') }
				: { usage, reply: String(event.result ?? ''), ok: true }
		}
		return {}
	}
	return {}
}
