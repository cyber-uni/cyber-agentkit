import { isMarketplaceSource, ourSource, sameSource } from './marketplace-source.js'
import { type Marketplace, plugin, type Target } from './target.js'

export interface Choice {
	label: string
	description?: string
	detail?: string
	/** Absent for "Use another marketplace…". */
	marketplace?: Marketplace
	source?: string
}

export interface Ui {
	/** Runs a read under a progress notice. */
	progress<T>(title: string, task: () => Promise<T>): Promise<T>
	/** Resolves to `undefined` when the user dismisses the list. */
	pick(title: string, choices: Choice[]): Promise<Choice | undefined>
	input(title: string, validate: (value: string) => string | undefined): Promise<string | undefined>
	info(message: string): void
}

export const anotherLabel = 'Use another marketplace…'

export const validateSource = (value: string): string | undefined =>
	isMarketplaceSource(value.trim())
		? undefined
		: 'Type a GitHub repository (org/repo), an HTTPS Git URL, or an SSH Git URL (git@host:path).'

/** Lets the user choose a marketplace for one harness, and installs the plugin from it. */
export async function installInto(target: Target, ui: Ui): Promise<void> {
	const title = `Install ${plugin} for ${target.label}`
	for (;;) {
		const { marketplaces, unreadable } = await ui.progress(`${target.label}: looking through marketplaces`, () =>
			target.inspect(),
		)
		const choices: Choice[] = marketplaces
			.filter((one) => one.listsPlugin)
			.map((marketplace) => ({
				label: marketplace.name,
				description: marketplace.source,
				detail: marketplace.installed ? `${plugin} is already installed` : 'Already added',
				marketplace,
			}))
		if (!marketplaces.some((one) => sameSource(one.source, ourSource))) {
			choices.push({ label: ourSource, detail: 'Not added yet', source: ourSource })
		}
		choices.push({
			label: anotherLabel,
			...(unreadable.length && { detail: `Could not read: ${unreadable.join(', ')}` }),
		})

		const chosen = await ui.pick(title, choices)
		if (!chosen) return
		let marketplace = chosen.marketplace
		if (!marketplace) {
			const source = chosen.source ?? (await ui.input(title, validateSource))?.trim()
			// Checked again here, so no caller of `input` can pass an unchecked source to a command.
			if (!source || !isMarketplaceSource(source)) return
			try {
				marketplace = await target.add(source)
			} catch (error) {
				ui.info(`${target.label}: could not use ${source}. ${(error as Error).message}`)
				continue
			}
			if (!marketplace.listsPlugin) {
				ui.info(
					`${target.label}: the marketplace ${marketplace.name} (${marketplace.source}) does not list ${plugin}. Choose another.`,
				)
				continue
			}
		}
		if (marketplace.installed) {
			ui.info(`${target.label}: ${plugin} is already installed from ${marketplace.name}.`)
			return
		}
		await target.install(marketplace)
		return
	}
}
