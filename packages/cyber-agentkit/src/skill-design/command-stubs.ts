import type { Stub } from './stub-skill.js'

/**
 * A case's command stubs (#749): the names under `stubs.commands`, each replaced in every run by a stand-in, first on
 * `PATH`, that records the call and does nothing else. A skill whose job ends in a system effect, such as one that ends
 * a session or publishes, can then run to its last step with no effect outside the run.
 *
 * `stubCommandScript`, `stubCommandWrapper`, `decideCommandCalls`, and `placeCommandStubs` are embedded in the promptfoo
 * provider by their text, as `stub-skill.ts`'s are, so each stays self-contained.
 */

/** A case's `stubs`: each skill it replaces, by name, and under `commands` the commands it replaces. */
export type CaseStubs = Record<string, Stub | string[]>

/** The key of `stubs` that lists commands. A mapping or a path under it is still the stub of a skill of that name. */
export const commandsKey = 'commands'

/**
 * The version of what a command stub does to a run. It is part of the key of a case with command stubs only, so a change
 * to it leaves every other case's saved runs reusable.
 */
export const commandStubVersion = 1

/** The stubs that replace a skill. */
export function skillStubs(stubs: CaseStubs | undefined): Record<string, Stub> {
	return Object.fromEntries(
		Object.entries(stubs ?? {}).filter((entry): entry is [string, Stub] => !Array.isArray(entry[1])),
	)
}

/** The commands a case replaces, in order, each once. */
export function commandStubs(stubs: CaseStubs | undefined): string[] {
	const list = stubs?.[commandsKey]
	return Array.isArray(list) ? [...new Set(list)] : []
}

/** A command as it is found on `PATH`: a plain file name, so no entry can write a stand-in anywhere else. */
const commandName = /^[A-Za-z0-9_][A-Za-z0-9._+-]*$/

/** The problems with a `stubs.commands` list; `where` names the case. */
export function commandStubProblems(list: unknown[], where: string): string[] {
	if (!list.length) return [`${where}: \`stubs\` commands is an empty list`]
	return list
		.filter((name) => typeof name !== 'string' || !commandName.test(name))
		.map(
			(name) =>
				`${where}: \`stubs\` commands entry ${JSON.stringify(name)} is not a command name, such as \`gh\`; a stub replaces only a command found on \`PATH\`, never one called by its path`,
		)
}

/** One recorded call: the command, its arguments, and when it was made, in milliseconds. */
export type CommandCall = { command: string; args: string[]; at: number }

/** The stand-in every stubbed command runs, as a CommonJS script: it records the call in `log` and exits 0. */
export function stubCommandScript(log: string): string {
	return [
		"const fs = require('node:fs')",
		'const [command, ...args] = process.argv.slice(2)',
		`fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ command, args, at: Date.now() }) + '\\n')`,
		'',
	].join('\n')
}

/** The executable a stubbed command becomes: it hands its name and arguments to the stand-in. */
export function stubCommandWrapper(name: string, node: string, script: string): string {
	const quote = (text: string) => `'${text.split("'").join("'\\''")}'`
	return `#!/bin/sh\nexec ${quote(node)} ${quote(script)} ${quote(name)} "$@"\n`
}

/** What `placeCommandStubs` needs of `node:fs` and `node:path`, which the provider hands it. */
type Files = {
	writeFileSync(file: string, text: string, options?: { mode: number }): void
	rmSync(file: string, options: { recursive: boolean; force: boolean }): void
}

/**
 * Puts a stand-in for each command in `folders.bin` and starts an empty log, replacing what is there under the same name.
 * The provider calls it before the setup script, so a setup reaches no real effect, and again after it, so the setup's
 * own calls and files do not stand in the run's record.
 */
export function placeCommandStubs(
	commands: string[],
	folders: { bin: string; script: string; log: string; node: string },
	fs: Files,
): void {
	if (!commands.length) return
	fs.rmSync(folders.log, { recursive: true, force: true })
	fs.writeFileSync(folders.log, '')
	fs.rmSync(folders.script, { recursive: true, force: true })
	fs.writeFileSync(folders.script, stubCommandScript(folders.log))
	for (const name of commands) {
		const file = `${folders.bin}/${name}`
		fs.rmSync(file, { recursive: true, force: true })
		fs.writeFileSync(file, stubCommandWrapper(name, folders.node, folders.script), { mode: 0o755 })
	}
}

/**
 * Decides a `command-called` or `command-not-called` check from the run's recorded calls. The check is a command, a
 * list of commands, or `{ command, with, matches, count, min, after-file }`: `with` and `matches` read the arguments
 * joined with spaces, `count` asks for exactly that many calls and `min` for at least that many, and `after-file` takes
 * only a call made once that file of the run's folder was written for the last time. `changed` gives when that was, or
 * undefined for a file that is not there. Without a log the case stubs no command, so nothing can be decided.
 */
export function decideCommandCalls(
	kind: string,
	value: unknown,
	calls: CommandCall[] | undefined,
	changed: (file: string) => number | undefined,
	fits: (spec: { with?: unknown; matches?: unknown }, args: string) => boolean,
): { pass: boolean; detail: string } {
	if (!calls)
		return { pass: false, detail: `the case stubs no command, so ${kind} cannot be decided; list it in stubs.commands` }
	const spec = (value && typeof value === 'object' && !Array.isArray(value) ? value : { command: value }) as {
		command?: unknown
		with?: unknown
		matches?: unknown
		count?: number
		min?: number
		'after-file'?: string
	}
	const names = ([] as unknown[]).concat(spec.command ?? []).map(String)
	const file = spec['after-file']
	const written = file === undefined ? undefined : changed(file)
	const made = calls.filter((call) => names.includes(call.command) && fits(spec, call.args.join(' ')))
	const found = file === undefined ? made : made.filter((call) => written !== undefined && call.at >= written)
	const called = spec.count !== undefined ? found.length === spec.count : found.length >= (spec.min ?? 1)
	if (called === (kind === 'command-called')) return { pass: true, detail: '' }
	const wanted = spec.count !== undefined ? `exactly ${spec.count}` : `at least ${spec.min ?? 1}`
	const late =
		file !== undefined && made.length > found.length
			? `; ${made.length - found.length} came before ${file} was ${written === undefined ? 'there' : 'last written'}`
			: ''
	const seen = calls.map((call, index) => `${index + 1}. ${[call.command, ...call.args].join(' ')}`).join(', ')
	return {
		pass: false,
		detail: `${kind === 'command-called' ? 'missing' : 'unwanted'} call: ${names.join(' or ')} was called ${found.length} times as the check asks, and the check counts ${wanted}${late}. Command calls: ${seen.slice(0, 1000) || 'none'}`,
	}
}
