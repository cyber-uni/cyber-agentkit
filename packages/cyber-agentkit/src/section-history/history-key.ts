/**
 * The key a plugin section's history is kept under: the plugin's name and the section's id path, such as
 * `plugin:commits/refs`. A renamed id is another key, so it starts a new history.
 */
export function historyKey(plugin: string, idPath: string): string {
	return `${plugin}:${idPath}`
}

/**
 * Whether `idPath` is a section id path that `retire` accepts and `check` reads (instruction-enhance#R39): `/`-joined
 * segments, none empty, `.` or `..`, and none holding whitespace, `\` or `:`.
 */
export function isSectionIdPath(idPath: string): boolean {
	return /^[^\s\\:]+$/.test(idPath) && idPath.split('/').every((part) => part !== '' && part !== '.' && part !== '..')
}
