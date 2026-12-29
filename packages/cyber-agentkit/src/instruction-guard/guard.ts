/**
 * The backstop for the `ail` skill: before an agent's first direct edit of a file that opts in to the instruction
 * language, refuse once with a reason that says to load the skill. The hook facts it rests on are in
 * `.research/agent-instruction-skill-trigger`.
 */

import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { detectHarness } from '../detection/detect-harness.js'

type Env = Readonly<Record<string, string | undefined>>

export interface GuardOptions {
	readonly env: Env
	/** Loads the opt-in test, only when a call names a file it could apply to. */
	readonly loadOptIn: () => Promise<(text: string, path: string) => boolean>
}

export interface GuardRefusal {
	readonly hookSpecificOutput: {
		readonly hookEventName: 'PreToolUse'
		readonly permissionDecision: 'deny'
		readonly permissionDecisionReason: string
	}
}

export const refusalReason =
	'This file opts in to the agent instruction language. Load the `cyber-agentkit:ail` skill (`ail`), then make the edit. This reminder is given once.'

const skillNames = new Set(['ail', 'cyber-agentkit:ail', 'instruction', 'cyber-agentkit:instruction'])
// Claude Code's names, and Copilot CLI's own names for the same tools (research: E-COP-4).
const skillTools = new Set(['Skill', 'skill'])
const editTools = new Set(['Edit', 'Write', 'MultiEdit', 'apply_patch', 'edit', 'create', 'str_replace_editor'])
// A typed command on a line of its own: an editor extension may put its context before it (research: E-CC-8).
const typedCommand = /(?:^|\n)[ \t]*\/(?:cyber-agentkit:)?(?:ail|instruction)(?=\s|$)/
const patchPath = /^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+?)[ \t\r]*$/gm
const instructionExtension = /\.(?:md|mdc|markdown)$/i
/** A file larger than this is no instruction file, and reading it would slow the edit. */
const largestFile = 2_000_000

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Only Claude Code and Copilot CLI are guarded. Copilot's plugin-hook variable is read first, because a Copilot
 * CLI started from a Claude Code shell inherits Claude Code's variables (research: E-COPILOT-D6, E-CC-D3).
 */
export function isGuardedHarness(env: Env): boolean {
	if (env.COPILOT_PLUGIN_ROOT) return true
	const { harness } = detectHarness({ env })
	return harness === 'claude-code' || harness === 'copilot-cli'
}

/** The files a tool call writes: its path argument, or the paths a patch names. */
export function editedPaths(toolName: string, input: unknown): string[] {
	if (!editTools.has(toolName)) return []
	if (typeof input === 'string') return patchPaths(input)
	if (!isRecord(input)) return []
	// `str_replace_editor` also reads.
	if (input.command === 'view') return []
	const named = [input.file_path, input.path].filter((path): path is string => typeof path === 'string')
	if (named.length > 0) return named
	return Object.values(input).flatMap((value) => (typeof value === 'string' ? patchPaths(value) : []))
}

function patchPaths(text: string): string[] {
	if (!text.includes('*** ')) return []
	return [...text.matchAll(patchPath)].map((match) => match[1] as string)
}

/** An id as a file name: itself when it is plainly safe, else its hash. */
function fileName(id: string): string {
	return /^[A-Za-z0-9_-]{1,100}$/.test(id) ? id : createHash('sha256').update(id).digest('hex')
}

/** The plugin's data folder when the harness gives one (research: E-COPILOT-D6), else the user's state folder. */
export function stateFolder(env: Env): string {
	const base =
		env.CLAUDE_PLUGIN_DATA ||
		join(
			env.XDG_STATE_HOME ||
				(process.platform === 'win32' && env.LOCALAPPDATA) ||
				join(env.HOME || homedir(), '.local', 'state'),
			'cyber-agentkit',
		)
	return join(base, 'instruction-guard')
}

/** One marker for each agent context: a subagent shares its parent's session id (research: E-CC-7, E-COP-6). */
function markerPath(event: Record<string, unknown>, env: Env): string | undefined {
	const { session_id: session, agent_id: agent } = event
	if (typeof session !== 'string' || session === '') return undefined
	const context = typeof agent === 'string' && agent !== '' ? `agent-${fileName(agent)}` : 'main'
	return join(stateFolder(env), fileName(session), context)
}

/** Writes the marker. False when it is already there, so of two calls at once only one refuses. */
function mark(path: string): boolean {
	mkdirSync(dirname(path), { recursive: true })
	try {
		writeFileSync(path, '', { flag: 'wx' })
		return true
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false
		throw error
	}
}

function exists(path: string): boolean {
	return statSync(path, { throwIfNoEntry: false }) !== undefined
}

async function namesOptedInFile(paths: string[], cwd: string, loadOptIn: GuardOptions['loadOptIn']) {
	let isOptedIn: ((text: string, path: string) => boolean) | undefined
	for (const path of paths) {
		const file = resolve(cwd, path)
		const stat = statSync(file, { throwIfNoEntry: false })
		if (!stat?.isFile() || stat.size > largestFile) continue
		const text = readFileSync(file, 'utf8')
		// Both ways to opt in write `ail`, so a file without it needs no reader.
		if (!text.includes('ail')) continue
		isOptedIn ??= await loadOptIn()
		if (isOptedIn(text, file)) return true
	}
	return false
}

/**
 * Answers one hook event. Records a load of the skill, forgets it on compaction, and returns a refusal for the
 * first edit of an opted-in file in an agent context that has neither. Throws when its own work fails; the caller
 * then allows the call.
 */
export async function runGuard(event: unknown, options: GuardOptions): Promise<GuardRefusal | undefined> {
	const { env } = options
	if (!isRecord(event) || !isGuardedHarness(env)) return undefined
	const marker = markerPath(event, env)
	if (marker === undefined) return undefined

	if (event.hook_event_name === 'PreCompact') {
		rmSync(marker, { force: true })
		return undefined
	}
	if (event.hook_event_name === 'UserPromptSubmit') {
		if (typeof event.prompt === 'string' && typedCommand.test(event.prompt)) mark(marker)
		return undefined
	}
	if (event.hook_event_name !== 'PreToolUse' || typeof event.tool_name !== 'string') return undefined

	const input = event.tool_input
	if (skillTools.has(event.tool_name)) {
		const name = isRecord(input) ? (input.skill ?? input.name) : undefined
		if (typeof name === 'string' && skillNames.has(name)) mark(marker)
		return undefined
	}

	const paths = editedPaths(event.tool_name, input).filter((path) => instructionExtension.test(path))
	if (paths.length === 0 || exists(marker)) return undefined
	const cwd = typeof event.cwd === 'string' ? event.cwd : process.cwd()
	if (!(await namesOptedInFile(paths, cwd, options.loadOptIn))) return undefined
	// The marker is written before the refusal is answered: with no record, the next call would be refused again.
	if (!mark(marker)) return undefined
	return {
		hookSpecificOutput: {
			hookEventName: 'PreToolUse',
			permissionDecision: 'deny',
			permissionDecisionReason: refusalReason,
		},
	}
}
