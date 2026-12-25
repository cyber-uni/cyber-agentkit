/** The plugin these commands install. */
export const plugin = 'cyber-agentkit'

export interface Marketplace {
	/** The name the catalog gives itself, which is what a harness installs from. */
	name: string
	/** Where the harness got it, as the harness reports it. */
	source: string
	listsPlugin: boolean
	/** The harness reports the plugin already installed from here. */
	installed: boolean
}

export interface Marketplaces {
	marketplaces: Marketplace[]
	/** Marketplaces whose plugins could not be read, so whether they list the plugin is unknown. */
	unreadable: string[]
}

/** One harness to install into. */
export interface Target {
	label: string
	/** Reads the marketplaces already added. Adds and installs nothing. */
	inspect(): Promise<Marketplaces>
	/** Takes a source the user chose, adding it where the harness needs that before installing. */
	add(source: string): Promise<Marketplace>
	install(marketplace: Marketplace): Promise<void>
}
