/**
 * The harnesses a SessionStart hook is installed for, and what each one reads. Every fact is in
 * `.research/session-start-hooks`, by the evidence ID beside it.
 */
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'

export type InstallScope = 'project' | 'user'

export type HookPlace = {
	/** The project folder, for the project scope. */
	root: string
	home: string
	env: Readonly<Record<string, string | undefined>>
	/** The hook's name, which names Copilot's file. */
	name: string
}

export type HookHarness = {
	/** Where the hook is declared. */
	hookFile(scope: InstallScope, place: HookPlace): string
	/** The hook file holds one install and is named for it, so it goes with the install. */
	ownFile?: boolean
	/** The hook files that may hold an installed hook, whatever its name. */
	hookFiles(scope: InstallScope, place: Omit<HookPlace, 'name'>): string[]
	/** The global instruction file the harness loads in every session. */
	globalFile(place: Pick<HookPlace, 'home' | 'env'>): string
	/** The event's key in the hook file. */
	event: 'SessionStart' | 'sessionStart'
	/** One entry of that event's list. */
	entry(command: string): unknown
	/** A new hook file's content, before the entry is added. */
	emptyFile: Record<string, unknown>
	/** What the hook command prints to add `text` to the model's context. */
	output(text: string): unknown
	/** What the user has to do, or know, before the hook runs. */
	notes: readonly string[]
	research: readonly string[]
}

const nestedOutput = (text: string) => ({
	hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text },
})
const nestedEntry = (command: string) => ({ hooks: [{ type: 'command', command }] })

const claudeHome = ({ home, env }: Pick<HookPlace, 'home' | 'env'>) => env['CLAUDE_CONFIG_DIR'] || join(home, '.claude')
const codexHome = ({ home, env }: Pick<HookPlace, 'home' | 'env'>) => env['CODEX_HOME'] || join(home, '.codex')
const copilotHome = ({ home, env }: Pick<HookPlace, 'home' | 'env'>) => env['COPILOT_HOME'] || join(home, '.copilot')

const filesIn = (folder: string, pattern: RegExp) => {
	try {
		return readdirSync(folder)
			.filter((file) => pattern.test(file))
			.sort()
			.map((file) => join(folder, file))
	} catch {
		return []
	}
}

const claudeFile = (scope: InstallScope, place: Omit<HookPlace, 'name'>) =>
	join(scope === 'user' ? claudeHome(place) : join(place.root, '.claude'), 'settings.json')
const codexFile = (scope: InstallScope, place: Omit<HookPlace, 'name'>) =>
	join(scope === 'user' ? codexHome(place) : join(place.root, '.codex'), 'hooks.json')
const copilotFile = (scope: InstallScope, place: HookPlace) =>
	join(scope === 'user' ? copilotHome(place) : join(place.root, '.github'), 'hooks', `agentkit-${place.name}.json`)

export const hookHarnesses: Partial<Record<HarnessId, HookHarness>> = {
	'claude-code': {
		hookFile: claudeFile,
		hookFiles: (scope, place) => [claudeFile(scope, place)],
		globalFile: (place) => join(claudeHome(place), 'CLAUDE.md'),
		event: 'SessionStart',
		entry: nestedEntry,
		emptyFile: {},
		output: nestedOutput,
		notes: [
			'An interactive Claude Code session runs the hook only after you trust the folder (`claude -p` runs it without), and not while `disableAllHooks` or a managed hooks-only policy is on.',
		],
		research: ['E-CC-H1', 'E-CC-H2', 'E-CC-H3', 'E-CC-L4'],
	},
	codex: {
		hookFile: codexFile,
		hookFiles: (scope, place) => [codexFile(scope, place)],
		globalFile: (place) => join(codexHome(place), 'AGENTS.md'),
		event: 'SessionStart',
		entry: nestedEntry,
		emptyFile: {},
		output: nestedOutput,
		notes: [
			'Codex skips a new or changed hook until you trust it: run `/hooks` in Codex. A project hook also needs a trusted project. `codex exec` runs without an untrusted hook and says nothing about it.',
		],
		research: ['E-CODEX-H1', 'E-CODEX-H2', 'E-CODEX-H3', 'E-CODEX-L2'],
	},
	'copilot-cli': {
		hookFile: copilotFile,
		hookFiles: (scope, place) =>
			filesIn(dirname(copilotFile(scope, { ...place, name: 'any' })), /^agentkit-[a-z0-9-]+\.json$/),
		ownFile: true,
		globalFile: (place) => join(copilotHome(place), 'copilot-instructions.md'),
		event: 'sessionStart',
		entry: (command) => ({ type: 'command', bash: command, powershell: command, timeoutSec: 60 }),
		emptyFile: { version: 1 },
		output: (text) => ({ additionalContext: text }),
		notes: [
			'Copilot CLI runs a repository hook only after you trust the folder.',
			'After `/compact`, Copilot CLI does not run the hook again, so the text lasts only as far as the compaction summary keeps it.',
		],
		research: ['E-COPILOT-H1', 'E-COPILOT-H2', 'E-COPILOT-L2', 'E-COPILOT-L4'],
	},
}

export const hookHarnessIds = Object.keys(hookHarnesses) as HarnessId[]

/** Why a harness gets no hook: what a user of it is told. */
export function unsupportedHookMessage(harness: HarnessId | 'unknown'): string {
	const why =
		harness === 'unknown'
			? 'No harness was detected; name one with `--harness`.'
			: harness === 'cursor'
				? 'Cursor has an open bug that drops the context a session-start hook returns (E-CUR-H1).'
				: `No SessionStart hook has been verified for ${harness}.`
	return `${why} A hook is installed for ${hookHarnessIds.join(', ')} only. Nothing is written. Install it as an instruction file section instead: \`--as section\`.`
}
