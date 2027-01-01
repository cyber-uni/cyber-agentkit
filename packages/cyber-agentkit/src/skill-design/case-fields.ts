/**
 * The fields an eval case holds, each classified (#628). A case goes stale when what it runs or checks changes, so only
 * a behavioral field is hashed. An annotation says something about the case, such as why it fails, and never stales
 * it. A field in neither list is unclassified: it is not hashed, so no field a later version adds stales cases by
 * accident, and `skill test` reports it until it is classified here.
 */

/** Fields that decide what a case runs or how it is checked; a change to one stales the case. */
export const behavioralFields = [
	'id',
	'prompt',
	'expect',
	'model',
	'files',
	'setup',
	'stubs',
	'beside',
	'criteria',
	'checks',
	'effects',
	'network',
	'subagents',
	'guard',
] as const

/**
 * Fields that bound a run's spend or length and change no result (#394, #600). They are not hashed, as annotations are
 * not, and a run cap is no note.
 */
export const boundFields = ['costCap', 'turnCap'] as const

/**
 * Fields that annotate a case: a known-failure mark and its reason, a note, a priority (#625), the cross-reference
 * labels, and the category a result is scored by (#637). Editing one never stales a case.
 */
export const annotationFields = ['fails', 'notes', 'comment', 'priority', 'edges', 'category'] as const

const behavioral: ReadonlySet<string> = new Set(behavioralFields)

/** Whether a field of a case is classified, as behavioral, a bound, or an annotation. */
export function isClassified(field: string): boolean {
	return (
		behavioral.has(field) ||
		(boundFields as readonly string[]).includes(field) ||
		(annotationFields as readonly string[]).includes(field)
	)
}

/**
 * A case's behavioral fields only, in the case's own order: what its staleness hashes. `effects: none` says something
 * about the case and changes no run (#749), so it is left out as an annotation is.
 */
export function behavioralPart(item: Record<string, unknown>): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(item).filter(
			([field, value]) => behavioral.has(field) && !(field === 'effects' && value === 'none'),
		),
	)
}

/** The fields of a case that are in no list, in the case's own order. */
export function unclassifiedFields(item: Record<string, unknown>): string[] {
	return Object.keys(item).filter((field) => !isClassified(field))
}
