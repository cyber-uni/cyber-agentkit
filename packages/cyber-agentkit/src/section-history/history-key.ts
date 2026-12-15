/**
 * The key a plugin section's history is kept under: the plugin's name and the section's id path, such as
 * `plugin:commits/refs`. A renamed id is another key, so it starts a new history.
 */
export function historyKey(plugin: string, idPath: string): string {
	return `${plugin}:${idPath}`
}
