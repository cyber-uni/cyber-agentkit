import { homedir } from 'node:os'
import type { cli } from 'clibuilder'
import { command, t } from 'clibuilder'
import { result } from 'clibuilder/axi'
import { collapseHome } from '../command-output/collapse-home.js'
import { checkReferences } from './reference-check.js'
import type { ReferenceWarning } from './reference-codes.js'
import {
	asCliError,
	type CommonArgs,
	compact,
	defaultReferencePath,
	type LayersFor,
	rootOption,
	traceOption,
} from './reference-command-support.js'
import { gitBaseline } from './reference-contract.command.js'
import { checkPluginSource } from './reference-plugin-check.js'
import { sourceFolder } from './reference-write-target.js'

export type ReferenceCheckReport = {
	failed?: {
		name: string
		loadedBy?: string
		failures: { check: string; message: string }[]
		warnings?: ReferenceWarning[]
	}[]
	/** The entries that pass with a warning, which never fails a check. */
	warned?: { name: string; loadedBy?: string; warnings: ReferenceWarning[] }[]
	passed: number
	references?: {
		name: string
		loadedBy?: string
		kind: string
		status: string
		failures?: { check: string; message: string }[]
		unsupported?: string[]
		partial?: string[]
		warnings?: ReferenceWarning[]
	}[]
}

export function checkCommand(layersFor: LayersFor, path = defaultReferencePath): cli.Command {
	return command({
		name: 'check',
		description:
			'Check references, each composed as `load` composes it: an interface document against its shape, an implementation against its interface, a capability reference (`<system>.capabilities`) against its System, Detect, and Verified opening, a blueprint interface (an id ending `.blueprints`) for cardinality many, a blueprint against its `<system>.capabilities` and the features its `Needs:` lines name, a contract (a `contract:` block, named `<id>.contract`) for its parties in order, no version line in its body, and its own id or version once customized, every `**Partial.**` or `**Unsupported.**` mark for the sentence after it, and every document for the defects composing it raises. With no names, checks every name found. Every warning `load` raises is reported. A failure is an entry in `failed`, not an error; a warning never fails a check.',
		arguments: [
			{
				name: 'names',
				description: 'Reference names, without the `.md` extension; `<plugin>/<name>` builds that plugin’s own stack.',
				type: t.array(t.string()).optional(),
			},
		],
		options: {
			root: rootOption,
			plugin: {
				description:
					"A plugin's source folder in this repository: check the references its `references/` ships, each as `<plugin>/<name>` through the plugin's own stack (its `extends`, aliases, and its skills' defaults), in place of an installed copy, with no repo, user, or project tier. With names, only those.",
				type: t.string().optional(),
			},
			since: {
				description:
					'The version guard: compare each contract file in the repository with its copy at this git ref, and fail one whose text changed while its version did not go up.',
				type: t.string().optional(),
			},
			trace: {
				...traceOption,
				description: 'Add every entry checked, with its kind and unsupported and partial sections.',
			},
		},
		examples: [
			{ command: `${path} check`, description: 'Check every reference against its interface' },
			{
				command: `${path} check --plugin packages/my-plugin`,
				description: 'Check every reference a plugin source folder ships, as the plugin composes it',
			},
			{
				command: `${path} check delegation.contract --since origin/main`,
				description: 'Fail a contract whose text changed since main without a version bump',
			},
		],
		async run(
			args: CommonArgs & {
				names?: string[] | undefined
				plugin?: string | undefined
				since?: string | undefined
				trace: boolean | undefined
			},
		) {
			try {
				const home = homedir()
				const layers = await layersFor(args, home)
				const root = layers.root ?? process.cwd()
				const options = {
					names: args.names ?? [],
					display: (path: string) => collapseHome(home, path),
					since: args.since === undefined ? undefined : { label: args.since, baseline: gitBaseline(args.since, root) },
				}
				const entries =
					args.plugin === undefined
						? checkReferences(layers, options)
						: checkPluginSource(layers, sourceFolder(args.plugin, root, 'plugin'), options)
				const failing = entries.filter((entry) => entry.failures.length)
				const strip = (failures: { check: string; message: string }[]) =>
					failures.map(({ check, message }) => ({ check, message }))
				const report: ReferenceCheckReport = compact({
					failed: failing.map(({ name, loadedBy, failures, warnings }) =>
						compact({ name, loadedBy, failures: strip(failures), warnings }),
					),
					warned: entries
						.filter((entry) => !entry.failures.length && entry.warnings.length)
						.map(({ name, loadedBy, warnings }) => compact({ name, loadedBy, warnings })),
					passed: entries.length - failing.length,
					references: args.trace
						? entries.map(({ name, loadedBy, kind, status, failures, unsupported, partial, warnings }) =>
								compact({ name, loadedBy, kind, status, failures: strip(failures), unsupported, partial, warnings }),
							)
						: undefined,
				})
				return result(report)
			} catch (error) {
				return asCliError(error, 'Reference check failed.')
			}
		},
	})
}
