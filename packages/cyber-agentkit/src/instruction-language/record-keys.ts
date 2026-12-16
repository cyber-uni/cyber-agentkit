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

/** Whether `front` is a map that holds at least one key and no key but record keys. */
export function isRecordOnly(front: unknown): boolean {
	if (front === null || typeof front !== 'object' || Array.isArray(front)) return false
	const keys = Object.keys(front)
	return keys.length > 0 && keys.every((key) => recorded.has(key))
}
