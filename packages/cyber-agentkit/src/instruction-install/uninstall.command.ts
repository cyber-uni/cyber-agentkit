import { homedir } from 'node:os'
import { resolve } from 'node:path'
import type { cli } from 'clibuilder'
import { command, t } from 'clibuilder'
import { result } from 'clibuilder/axi'
import { detectHarness } from '../detection/detect-harness.js'
import { type HarnessId, harnessIds } from '../harness/harness-id.js'
import { findRoot } from '../references/reference-layers.js'
import { oneOf, refuse } from './install.command.js'
import { InstallError } from './install-instruction.js'
import {
	type Installed,
	type ListReport,
	listInstalled,
	type UninstallReport,
	uninstallInstruction,
} from './uninstall-instruction.js'

const harnessChoices = [...harnessIds, 'all'] as (HarnessId | 'all')[]

const describe = (one: Installed) =>
	[
		`${one.as}${one.harness ? ` for ${one.harness}` : ''}, ${one.scope} scope`,
		one.version === undefined ? 'unknown version' : `version ${one.version}${one.outdated ? ' (out of date)' : ''}`,
		...(one.state === 'present' ? [] : [one.state]),
		one.file,
	].join(', ')

export function uninstallText(report: UninstallReport): string {
	return [
		`${report.name}: ${report.status}\n`,
		...report.removed.map((path) => `removed from: ${path}\n`),
		...(report.status === 'planned' ? report.found.map((one) => `--as ${one.as}: removes ${describe(one)}\n`) : []),
		...report.notes.map((note) => `${note}\n`),
	].join('')
}

export function listText(report: ListReport): string {
	return [
		...(report.installed.length
			? report.installed.map((one) => `${one.name}: ${describe(one)}\n`)
			: ['No installed instructions found.\n']),
		...report.notes.map((note) => `${note}\n`),
	].join('')
}

const rootOption = {
	description: 'The project folder. Defaults to the nearest folder at or above this one that holds `.git`.',
	type: t.string().optional(),
}

const place = (root: string | undefined, version: string) => ({
	root: root === undefined ? findRoot(process.cwd()) : resolve(root),
	home: homedir(),
	env: process.env,
	version,
})

export function uninstallCommand({ version }: { version: string }): cli.Command {
	return command({
		name: 'uninstall',
		description:
			'Take out what `instruction install` put in under a name, and nothing else: its hooks, or its section of an instruction file, and the copy of the text once no hook uses it. Without `--as` it shows what is installed and writes nothing. A hook or section edited since it was installed is reported and left, unless `--force` is passed.',
		arguments: [{ name: 'name', description: 'The name of the install.', type: t.string() }],
		options: {
			as: { description: '`section` or `hook`. Without it, nothing is written.', type: t.string().optional() },
			scope: { description: '`project` (default) or `user`.', type: t.string().optional() },
			harness: {
				description: 'The harness to uninstall from, or `all`. Defaults to the one running.',
				type: t.string().optional(),
			},
			force: { description: 'Also remove what was edited since it was installed.', type: t.boolean().optional() },
			root: rootOption,
		},
		examples: [
			{
				command: 'cyber-agentkit instruction uninstall commit-discipline',
				description: 'Show what is installed under the name, writing nothing',
			},
			{
				command: 'cyber-agentkit instruction uninstall commit-discipline --as hook --harness all',
				description: 'Remove its hook from every harness',
			},
		],
		run(args: {
			name: string
			as?: string | undefined
			scope?: string | undefined
			harness?: string | undefined
			force?: boolean | undefined
			root?: string | undefined
		}) {
			const as = oneOf('--as', args.as, ['section', 'hook'] as const)
			const scope = oneOf('--scope', args.scope, ['project', 'user'] as const) ?? 'project'
			const harness = oneOf('--harness', args.harness, harnessChoices) ?? detectHarness().harness
			try {
				const report = uninstallInstruction({
					...place(args.root, version),
					name: args.name,
					as,
					scope,
					harness,
					force: args.force,
				})
				return result(report, { render: { text: () => uninstallText(report) } })
			} catch (error) {
				if (!(error instanceof InstallError)) throw error
				refuse(error.code, error.message)
			}
		},
	})
}

export function listCommand({ version }: { version: string }): cli.Command {
	return command({
		name: 'list',
		description:
			'List the instructions `instruction install` added: each name, as a hook or a section, for which harness, at which scope, and from which version, marking one older than this version. It writes nothing.',
		options: {
			scope: { description: '`project` or `user`. Without it, both.', type: t.string().optional() },
			harness: { description: 'One harness, or `all` (default).', type: t.string().optional() },
			root: rootOption,
		},
		run(args: { scope?: string | undefined; harness?: string | undefined; root?: string | undefined }) {
			const report = listInstalled({
				...place(args.root, version),
				scope: oneOf('--scope', args.scope, ['project', 'user'] as const),
				harness: oneOf('--harness', args.harness, harnessChoices),
			})
			return result(report, { render: { text: () => listText(report) } })
		},
	})
}
