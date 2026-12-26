/** What an installed hook runs at session start: print the text, unless the session already has it. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'
import { findRoot } from '../references/reference-layers.js'
import { hasHook } from './hook-file.js'
import { hookHarnesses, type InstallScope } from './hook-harnesses.js'
import { snapshotPath } from './install-instruction.js'
import { carriesInstruction, instructionText, normalizeInstruction } from './instruction-text.js'
import { loadedInstructionFiles } from './loaded-instructions.js'

export type InjectRequest = {
	name: string
	harness: HarnessId
	scope: InstallScope
	/** A source in the project, read live; absent, the hook's own copy is read. */
	source?: string | undefined
	heading?: string | undefined
	cwd: string
	home: string
	env: Readonly<Record<string, string | undefined>>
}

/** The line the hook prints, or `undefined` when it adds nothing. Throws when the text cannot be read. */
export function injectInstruction(request: InjectRequest): string | undefined {
	const harness = hookHarnesses[request.harness]
	if (!harness) return undefined
	// Copilot CLI and Cursor also run the hooks in `.claude/settings.json` (E-COPILOT-H4, E-CUR-H2);
	// each gets the text from its own install, so this one speaks under Claude Code alone.
	if (request.harness === 'claude-code' && request.env['CLAUDECODE'] !== '1') return undefined

	const { home, env, name, scope } = request
	const root = (request.harness === 'claude-code' && env['CLAUDE_PROJECT_DIR']) || findRoot(request.cwd)
	const base = scope === 'user' ? home : root
	const path = request.source === undefined ? snapshotPath(base, name) : resolve(root, request.source)
	const text = instructionText(readFileSync(path, 'utf8'), request.heading)
	if (text === undefined) throw new Error(`${path} has no text to add.`)

	const place = { cwd: request.cwd, root, home, env }
	if (loadedInstructionFiles(request.harness, place).some(({ content }) => carriesInstruction(content, text)))
		return undefined
	// Installed at both scopes, the user's hook adds it.
	if (scope === 'project' && userHookAdds(request, root, text)) return undefined
	return JSON.stringify(harness.output(text.trim()))
}

function userHookAdds(request: InjectRequest, root: string, text: string): boolean {
	const harness = hookHarnesses[request.harness]!
	try {
		const place = { ...request, root }
		// In the home folder the two scopes are one file, which is this hook.
		const user = harness.hookFile('user', place)
		return (
			user !== harness.hookFile('project', place) &&
			hasHook(user, harness, request.name) &&
			normalizeInstruction(readFileSync(snapshotPath(request.home, request.name), 'utf8')) ===
				normalizeInstruction(text)
		)
	} catch {
		return false
	}
}
