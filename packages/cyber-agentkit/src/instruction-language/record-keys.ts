/**
 * The record keys (instruction-model K11): front matter keys the reference system writes or reads about a reference
 * file itself, not as the file's own front matter. Front matter that holds only these counts as none for the opt-in
 * (instruction-model R33), in `parseInstructionFile` and in the run's composed front matter alike.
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

const recorded = new Set<string>(instructionRecordKeys)

/** A copy of `front` without its record keys. */
export function withoutRecordKeys(front: Record<string, unknown>): Record<string, unknown> {
	return Object.fromEntries(Object.entries(front).filter(([key]) => !recorded.has(key)))
}

/**
 * Whether `front` holds no key but record keys: a map whose keys are all record keys, an empty map, or an empty block
 * (YAML null), which holds no key at all (instruction-model R33). Text that is not a map, such as invalid YAML, is not.
 */
export function isRecordOnly(front: unknown): boolean {
	if (front === null) return true
	if (typeof front !== 'object' || Array.isArray(front)) return false
	return Object.keys(front).every((key) => recorded.has(key))
}
