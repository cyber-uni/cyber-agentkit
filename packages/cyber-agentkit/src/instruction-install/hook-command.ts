/**
 * The command an installed hook runs. Install writes it and uninstall reads it, here and nowhere else, so the two
 * cannot drift apart. Every released version, from 3.2.0, writes the one form below; a change to it must keep
 * reading that one.
 */
import type { InstallScope } from './hook-harnesses.js'

export type HookCommand = {
	version: string
	name: string
	harness: string
	scope: InstallScope
	/** A source in the project, read live; absent, the hook reads its own copy. */
	source?: string | undefined
	heading?: string | undefined
}

const shellQuote = (value: string) =>
	/^[A-Za-z0-9_./:@-]+$/.test(value) ? value : `'${value.replaceAll("'", `'\\''`)}'`

const unquote = (value: string) => (value.startsWith("'") ? value.slice(1, -1).replaceAll(`'\\''`, "'") : value)

export function buildHookCommand({ version, name, harness, scope, source, heading }: HookCommand): string {
	return [
		'npx -y',
		`cyber-agentkit@${version}`,
		'instruction inject',
		`--name ${name}`,
		`--harness ${harness}`,
		`--scope ${scope}`,
		...(source === undefined ? [] : [`--source ${shellQuote(source)}`]),
		...(source === undefined || heading === undefined ? [] : [`--heading ${shellQuote(heading)}`]),
	].join(' ')
}

const quoted = String.raw`[A-Za-z0-9_./:@-]+|'(?:[^']|'\\'')*'`
const generated = new RegExp(
	'^npx -y cyber-agentkit@([0-9A-Za-z.+-]+) instruction inject --name ([a-z0-9-]+) --harness ([a-z0-9-]+)' +
		` --scope (project|user)(?: --source (${quoted}))?(?: --heading (${quoted}))?$`,
)

/** The parts of a command exactly as install writes it; `undefined` for any other, such as one edited since. */
export function parseHookCommand(command: string): HookCommand | undefined {
	const match = generated.exec(command)
	if (!match) return undefined
	const [, version, name, harness, scope, source, heading] = match
	return {
		version: version!,
		name: name!,
		harness: harness!,
		scope: scope as InstallScope,
		...(source === undefined ? {} : { source: unquote(source) }),
		...(heading === undefined ? {} : { heading: unquote(heading) }),
	}
}

/** The name of the hook a command runs, also when the command was edited since. */
export function injectedName(command: unknown): string | undefined {
	if (typeof command !== 'string' || !command.includes('cyber-agentkit')) return undefined
	return / instruction inject --name ([a-z0-9-]+) /.exec(command)?.[1]
}
