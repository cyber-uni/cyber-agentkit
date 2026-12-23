/**
 * The record keys (instruction-model K11): front matter keys the reference system writes or reads about a reference
 * file itself, not as the file's own front matter. Front matter that holds only these counts as none for the opt-in
 * (instruction-model R33), in `parseInstructionFile` and in the run's composed front matter alike, both through
 * `effectiveFrontMatter`.
 */
export const instructionRecordKeys = [
	'merge',
	'extends',
	'notice',
	'sources',
	'request',
	'aliases',
	'declined',
] as const

/**
 * What a reference's front matter key `implements` holds: an interface's id and version, such as `scaffold.recipe@1`.
 * The instruction reader reads it as an implements declaration (instruction-model/imports R14).
 */
export const referenceImplementsPattern = /^([a-z0-9]+(?:[-.][a-z0-9]+)*)@(\d+)$/i

const recorded = new Set<string>(instructionRecordKeys)

/** A copy of `front` without its record keys. */
export function withoutRecordKeys(front: Record<string, unknown>): Record<string, unknown> {
	return Object.fromEntries(Object.entries(front).filter(([key]) => !recorded.has(key)))
}
