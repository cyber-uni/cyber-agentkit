// The harnesses that have a command line: what to run, and how to read what each answers.
import { sameSource } from './marketplace-source.js'
import { type Marketplace, type Marketplaces, plugin, type Target } from './target.js'

export interface Run {
	/** Runs the harness to read from it, and resolves with its standard output. Rejects when it fails. */
	read(args: string[]): Promise<string>
	/** Runs the harness where the user can see it. Rejects when it fails. */
	show(args: string[]): Promise<void>
}

export type CliId = 'claude' | 'codex' | 'copilot'

interface Harness {
	label: string
	inspect(run: Run): Promise<Marketplaces>
	install: (marketplace: string) => string[]
}

const json = async <T>(run: Run, args: string[]): Promise<T> => JSON.parse(await run.read(args)) as T

interface Listed {
	marketplace?: string
	name?: string
	marketplaceName?: string
	id?: string
	pluginId?: string
	scope?: string
}

/** The marketplaces, out of `plugins`, that hold the plugin. */
const holding = (plugins: Listed[]): Set<string> =>
	new Set(
		plugins.flatMap((one) => {
			const [name, marketplace] = (one.pluginId ?? one.id ?? '').split('@')
			return name === plugin && marketplace ? [marketplace] : []
		}),
	)

const combine = (
	added: { name: string; source: string }[],
	listing: Set<string>,
	installed: Set<string>,
): Marketplace[] =>
	added.map(({ name, source }) => ({
		name,
		source,
		listsPlugin: listing.has(name) || installed.has(name),
		installed: installed.has(name),
	}))

export const harnesses: Record<CliId, Harness> = {
	claude: {
		label: 'Claude Code',
		install: (marketplace) => ['plugin', 'install', `${plugin}@${marketplace}`],
		async inspect(run) {
			const added = await json<{ name: string; source: string; repo?: string; url?: string; path?: string }[]>(run, [
				'plugin',
				'marketplace',
				'list',
				'--json',
			])
			const plugins = await json<{ installed: Listed[]; available: Listed[] }>(run, [
				'plugin',
				'list',
				'--available',
				'--json',
			])
			return {
				marketplaces: combine(
					added.map((one) => ({ name: one.name, source: one.repo ?? one.url ?? one.path ?? one.source })),
					holding([...plugins.installed, ...plugins.available]),
					// A `project` or `local` install belongs to one folder, so it does not count for the user.
					holding(plugins.installed.filter((one) => one.scope === 'user' || one.scope === 'managed')),
				),
				unreadable: [],
			}
		},
	},
	codex: {
		label: 'Codex',
		install: (marketplace) => ['plugin', 'add', `${plugin}@${marketplace}`],
		async inspect(run) {
			const { marketplaces } = await json<{
				marketplaces: { name: string; root: string; marketplaceSource?: { source: string } }[]
			}>(run, ['plugin', 'marketplace', 'list', '--json'])
			const plugins = await json<{ installed: Listed[]; available: Listed[] }>(run, [
				'plugin',
				'list',
				'--available',
				'--json',
			])
			return {
				marketplaces: combine(
					marketplaces.map((one) => ({ name: one.name, source: one.marketplaceSource?.source ?? one.root })),
					holding([...plugins.installed, ...plugins.available]),
					holding(plugins.installed),
				),
				unreadable: [],
			}
		},
	},
	copilot: {
		label: 'Copilot CLI',
		install: (marketplace) => ['plugin', 'install', `${plugin}@${marketplace}`],
		async inspect(run) {
			const added = await json<{ name: string; source: string }[]>(run, ['plugin', 'marketplace', 'list', '--json'])
			const installed = await json<Listed[]>(run, ['plugin', 'list', '--json'])
			const listing = new Set<string>()
			const unreadable: string[] = []
			for (const { name } of added) {
				try {
					const offered = await json<Listed[]>(run, ['plugin', 'marketplace', 'browse', name, '--json'])
					if (offered.some((one) => one.name === plugin)) listing.add(name)
				} catch {
					unreadable.push(name)
				}
			}
			return {
				marketplaces: combine(
					added.map(({ name, source }) => ({ name, source: source.replace(/^(GitHub|URL):\s*/, '') })),
					listing,
					new Set(installed.flatMap((one) => (one.name === plugin && one.marketplace ? [one.marketplace] : []))),
				),
				unreadable,
			}
		},
	},
}

export function cliTarget(id: CliId, run: Run): Target {
	const harness = harnesses[id]
	return {
		label: harness.label,
		inspect: () => harness.inspect(run),
		async add(source) {
			const before = (await harness.inspect(run)).marketplaces
			const known = before.find((one) => sameSource(one.source, source))
			if (known) return known
			// A harness refuses a second source under a name it already holds, so this never replaces a marketplace.
			await run.show(['plugin', 'marketplace', 'add', source])
			const after = (await harness.inspect(run)).marketplaces
			// The catalog names itself, so the name is read back.
			const added =
				after.find((one) => sameSource(one.source, source)) ??
				after.find((one) => !before.some(({ name }) => name === one.name))
			if (!added) throw new Error('It was added, but its name could not be read back.')
			return added
		},
		install: (marketplace) => run.show(harness.install(marketplace.name)),
	}
}
