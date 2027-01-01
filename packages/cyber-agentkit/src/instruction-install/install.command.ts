import { homedir } from 'node:os'
import { resolve } from 'node:path'
import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, result } from 'clibuilder/axi'
import { detectHarness } from '../detection/detect-harness.js'
import { type HarnessId, harnessIds } from '../harness/harness-id.js'
import { findRoot } from '../references/reference-layers.js'
import { injectInstruction } from './inject-instruction.js'
import { InstallError, type InstallReport, installInstruction } from './install-instruction.js'

export function refuse(code: string, message: string, exitCode: number = exitCodes.error): never {
	process.stderr.write(`error: ${code}: ${message}\n`)
	throw CliError.reported(exitCode)
}

export function oneOf<T extends string>(
	option: string,
	value: string | undefined,
	allowed: readonly T[],
): T | undefined {
	if (value === undefined || (allowed as readonly string[]).includes(value)) return value as T | undefined
	refuse('invalid-usage', `${option} is one of ${allowed.join(', ')}; got "${value}".`, exitCodes.usage)
}

export function installText(report: InstallReport): string {
	const options = (report.options ?? []).map(
		(one) =>
			`--as ${one.as}${one.default ? ' (default)' : ''}: ${one.unavailable ?? `writes ${one.writes.join(', ')}`}\n`,
	)
	return [
		`${report.name}: ${report.status}\n`,
		...report.written.map((path) => `written: ${path}\n`),
		...options,
		...report.notes.map((note) => `${note}\n`),
	].join('')
}

const nameOption = {
	description: 'The name of the install, lowercase with `-`. Defaults to the heading, or the source file’s name.',
	type: t.string().optional(),
}

export function installCommand({ version }: { version: string }): cli.Command {
	return command({
		name: 'install',
		description:
			'Install one always-on instruction, from a Markdown file or one of its sections, as a section of an instruction file (`--as section`, the default choice) or as a SessionStart hook (`--as hook`, on Claude Code, Codex, and Copilot CLI). Without `--as` it shows both and writes nothing, so the user picks first. A hook stays silent when a file the harness loads already carries the text, so installing both ways loads it once.',
		arguments: [{ name: 'source', description: 'The file that holds the instruction.', type: t.string() }],
		options: {
			heading: { description: 'Install only the section under this heading.', type: t.string().optional() },
			as: { description: '`section` or `hook`. Without it, nothing is written.', type: t.string().optional() },
			scope: {
				description: '`project` (default) or `user`, for every project of this user.',
				type: t.string().optional(),
			},
			harness: { description: 'The harness to install for. Defaults to the one running.', type: t.string().optional() },
			file: {
				description:
					'The instruction file for `--as section`. Defaults to the project’s `AGENTS.md`, or for `--scope user` the harness’s global file.',
				type: t.string().optional(),
			},
			name: nameOption,
			root: {
				description: 'The project folder. Defaults to the nearest folder at or above this one that holds `.git`.',
				type: t.string().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction install rules.md --heading "Commit Discipline"',
				description: 'Show both ways to install a section, writing nothing',
			},
			{
				command: 'cyber-agentkit instruction install rules.md --heading "Commit Discipline" --as hook',
				description: 'Install it as a SessionStart hook, once the user picked that',
			},
		],
		run(args: {
			source: string
			heading?: string | undefined
			as?: string | undefined
			scope?: string | undefined
			harness?: string | undefined
			file?: string | undefined
			name?: string | undefined
			root?: string | undefined
		}) {
			const as = oneOf('--as', args.as, ['section', 'hook'] as const)
			const scope = oneOf('--scope', args.scope, ['project', 'user'] as const) ?? 'project'
			const harness = oneOf<HarnessId>('--harness', args.harness, harnessIds) ?? detectHarness().harness
			const cwd = process.cwd()
			try {
				const report = installInstruction({
					source: args.source,
					heading: args.heading,
					as,
					scope,
					harness,
					file: args.file,
					name: args.name,
					root: args.root === undefined ? findRoot(cwd) : resolve(args.root),
					cwd,
					home: homedir(),
					env: process.env,
					version,
				})
				return result(report, { render: { text: () => installText(report) } })
			} catch (error) {
				if (!(error instanceof InstallError)) throw error
				refuse(error.code, error.message)
			}
		},
	})
}

export function injectCommand(): cli.Command {
	return command({
		name: 'inject',
		description:
			'Run by the hook `instruction install --as hook` writes, at session start: print the instruction for the harness to add to its context, or nothing when a file the harness loads already carries it.',
		options: {
			name: nameOption,
			harness: { description: 'The harness the hook was installed for.', type: t.string().optional() },
			scope: { description: '`project` or `user`, as installed.', type: t.string().optional() },
			source: { description: 'A source file in the project, read live.', type: t.string().optional() },
			heading: { description: 'The section of `--source` to print.', type: t.string().optional() },
		},
		run(args: {
			name?: string | undefined
			harness?: string | undefined
			scope?: string | undefined
			source?: string | undefined
			heading?: string | undefined
		}) {
			const harness = oneOf<HarnessId>('--harness', args.harness, harnessIds)
			const scope = oneOf('--scope', args.scope, ['project', 'user'] as const)
			const { name } = args
			if (name === undefined || harness === undefined || scope === undefined)
				refuse('invalid-usage', '`inject` needs --name, --harness, and --scope.', exitCodes.usage)
			try {
				const line = injectInstruction({
					name,
					harness,
					scope,
					source: args.source,
					heading: args.heading,
					cwd: process.cwd(),
					home: homedir(),
					env: process.env,
				})
				if (line !== undefined) process.stdout.write(`${line}\n`)
			} catch (error) {
				refuse('inject-failed', (error as Error).message)
			}
		},
	})
}
