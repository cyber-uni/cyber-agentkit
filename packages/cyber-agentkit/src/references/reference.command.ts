import type { cli } from 'clibuilder'
import { command } from 'clibuilder'
import { registerCommand } from '../interface-registry/register.command.js'
import { registryCommand } from '../registry/registry.command.js'
import { adviseCommand, auditCommand, usesCommand } from './reference-advise.command.js'
import { defaultsCommand } from './reference-bundle.command.js'
import { checkCommand } from './reference-check.command.js'
import { defaultReferencePath, layerSource } from './reference-command-support.js'
import { checkReportCommand, excerptCommand } from './reference-contract.command.js'
import { createCommand } from './reference-create.command.js'
import { customizeCommand } from './reference-customize.command.js'
import { deleteCommand } from './reference-delete.command.js'
import { docsCommand } from './reference-docs.command.js'
import { locateDocs } from './reference-docs.js'
import { implementationsCommand } from './reference-implementations.command.js'
import type { ReferencePlugin } from './reference-layers.js'
import { listCommand } from './reference-list.command.js'
import { loadCommand } from './reference-load.command.js'
import { migrateCommand } from './reference-migrate.command.js'
import { searchCommand } from './reference-search.command.js'
import { whereCommand } from './reference-where.command.js'

export type { ReferenceRegisterReport } from '../interface-registry/register.command.js'
export type {
	ReferenceAdviseReport,
	ReferenceAuditReport,
	ReferenceUsesReport,
} from './reference-advise.command.js'
export type { ReferenceCheckReport } from './reference-check.command.js'
export { traceText } from './reference-command-support.js'
export type { ReferenceCheckReportReport, ReferenceExcerptReport } from './reference-contract.command.js'
export type { ReferenceCreateReport } from './reference-create.command.js'
export type {
	ReferenceCustomizeBase,
	ReferenceCustomizeReport,
	ReferenceFamilyCustomizeReport,
} from './reference-customize.command.js'
export type { ReferenceDeleteReport } from './reference-delete.command.js'
export type { ReferenceDocsReport } from './reference-docs.command.js'
export type {
	ReferenceFamilyImplementationsReport,
	ReferenceImplementationsReport,
} from './reference-implementations.command.js'
export type { ReferenceListReport } from './reference-list.command.js'
export type { ReferenceLoadEntry } from './reference-load.command.js'
export type { ReferenceMigrateReport } from './reference-migrate.command.js'
export type { ReferenceSearchReport } from './reference-search.command.js'
export type { ReferenceWhereOutput } from './reference-where.command.js'

export type ReferenceCommandOptions = {
	/** The plugin running the command; see `ReferenceLayerOptions['plugin']`. */
	plugin?: ReferencePlugin | undefined
	/**
	 * The command line that reaches these commands where the host mounts them, such as
	 * `buddy-agent-harness reference`. Each command's `examples` start with it. Defaults to
	 * `cyber-agentkit reference`.
	 */
	path?: string | undefined
	/** The folder of bundled documentation pages `docs` reads, or `null` for none. Defaults to the package's own `docs/`. */
	docs?: string | null | undefined
}

export type ReferenceCommands = {
	load: cli.Command
	list: cli.Command
	search: cli.Command
	docs: cli.Command
	where: cli.Command
	create: cli.Command
	customize: cli.Command
	delete: cli.Command
	migrate: cli.Command
	check: cli.Command
	checkReport: cli.Command
	excerpt: cli.Command
	defaults: cli.Command
	implementations: cli.Command
	advise: cli.Command
	uses: cli.Command
	/** @deprecated Use `advise` and `uses`; removed in the next minor release. */
	audit: cli.Command
	/** Same as `registry add`; kept so existing callers work. */
	register: cli.Command
	registry: cli.Command
}

/** A factory, so each host CLI names itself as the plugin whose own references come first. */
export function createReferenceCommands({
	plugin,
	path = defaultReferencePath,
	docs = locateDocs(),
}: ReferenceCommandOptions = {}): ReferenceCommands {
	const layersFor = layerSource(plugin)
	return {
		load: loadCommand(layersFor, path),
		list: listCommand(layersFor, path),
		search: searchCommand(layersFor, path),
		docs: docsCommand(layersFor, path, docs),
		where: whereCommand(layersFor, path),
		create: createCommand(layersFor, path),
		customize: customizeCommand(layersFor, path),
		delete: deleteCommand(layersFor, path),
		migrate: migrateCommand(layersFor, path),
		check: checkCommand(layersFor, path),
		checkReport: checkReportCommand(layersFor, path),
		excerpt: excerptCommand(layersFor, path),
		defaults: defaultsCommand(path),
		implementations: implementationsCommand(layersFor, path),
		advise: adviseCommand(path),
		uses: usesCommand(layersFor, path),
		audit: auditCommand(layersFor, path),
		register: registerCommand(path),
		registry: registryCommand(path),
	}
}

export function createReferenceCommand(options: ReferenceCommandOptions = {}): cli.Command {
	const {
		load,
		list,
		search,
		docs,
		where,
		create,
		customize,
		delete: remove,
		migrate,
		check,
		checkReport,
		excerpt,
		defaults,
		implementations,
		advise,
		uses,
		audit,
		register,
		registry,
	} = createReferenceCommands(options)
	return command({
		name: 'reference',
		description:
			'Read reference documents by name, composed from the managed, repo, user, plugin, and default tiers, create, customize, or delete a contribution, quote a contract and check a report against it, migrate version 1 files, and look up, add, change, or remove entries of the public registry.',
		commands: [
			load,
			list,
			search,
			docs,
			where,
			create,
			customize,
			remove,
			migrate,
			implementations,
			advise,
			uses,
			audit,
			check,
			checkReport,
			excerpt,
			defaults,
			registry,
			register,
		],
	})
}
