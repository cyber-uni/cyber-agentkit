// Copilot in VS Code has no command line. Its marketplaces are user settings, and it installs from a link that it asks
// the user to confirm.
import { sameSource } from './marketplace-source.js'
import { type Marketplace, plugin, type Target } from './target.js'

export interface VsCodeHost {
	/** The entries of the user's plugin marketplace settings. */
	configured(): { name?: string; source: string }[]
	/** The catalog at a marketplace source, or `undefined` when it cannot be read. */
	catalog(source: string): Promise<Catalog | undefined>
	/**
	 * The marketplaces VS Code holds an install of the plugin from. No API tells an extension, so this is what VS Code's
	 * own record says, and is empty when that cannot be read.
	 */
	installedFrom(): Promise<string[]>
	/** Opens `<scheme>://chat-plugin/install`. */
	open(query: { source: string; plugin: string; harness: 'vscode' }): Promise<void>
}

export interface Catalog {
	name?: string
	plugins?: { name?: string }[]
}

const read = async (
	host: VsCodeHost,
	installed: string[],
	source: string,
	name?: string,
): Promise<Marketplace | undefined> => {
	const catalog = await host.catalog(source)
	return (
		catalog && {
			name: catalog.name ?? name ?? source,
			source,
			listsPlugin: catalog.plugins?.some((one) => one.name === plugin) ?? false,
			installed: installed.some((one) => sameSource(one, source)),
		}
	)
}

export function vsCodeTarget(host: VsCodeHost): Target {
	return {
		label: 'Copilot in VS Code',
		async inspect() {
			const entries = host
				.configured()
				.filter((one, index, all) => all.findIndex((other) => sameSource(other.source, one.source)) === index)
			const installed = await host.installedFrom()
			const found = await Promise.all(entries.map(({ source, name }) => read(host, installed, source, name)))
			return {
				// A marketplace that cannot be read is still one the user added.
				marketplaces: entries.map(
					({ source, name }, index) =>
						found[index] ?? { name: name ?? source, source, listsPlugin: false, installed: false },
				),
				unreadable: entries.flatMap(({ source }, index) => (found[index] ? [] : [source])),
			}
		},
		async add(source) {
			// VS Code takes an SCP-style URL only when it ends in `.git`.
			if (/^[^/]+@[^/]+:/.test(source) && !source.endsWith('.git')) {
				throw new Error('VS Code needs an SSH Git URL to end in ".git".')
			}
			const marketplace = await read(host, await host.installedFrom(), source)
			if (!marketplace) throw new Error('Its catalog could not be read with git.')
			return marketplace
		},
		install: (marketplace) => host.open({ source: marketplace.source, plugin, harness: 'vscode' }),
	}
}
