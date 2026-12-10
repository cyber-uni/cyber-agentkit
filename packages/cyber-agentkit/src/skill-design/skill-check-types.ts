/** How an aspect's check is decided: by a script from the files, by an agent reading the skill, or only by running it. */
export type CheckHow = 'script' | 'read' | 'run'

/**
 * How much a failed check matters: a `critical` failure must be fixed before a commit, and a `warning` may wait.
 * A check that names none is critical, so a failure is never let through by default.
 */
export type CheckSeverity = 'critical' | 'warning'

export const checkSeverities: readonly CheckSeverity[] = ['critical', 'warning']

/** One check an aspect implementation lists under `## Criteria`. */
export type AspectCheck = { id: string; how: CheckHow; severity: CheckSeverity; statement: string }

/** `skipped`: the check does not apply to this kind of skill, such as TRG-1 on a name-only skill. */
export type CheckStatus = 'pass' | 'fail' | 'not-checked' | 'skipped'

/** What a check script reports for one check, and what `skill check` reports for every check. */
export type CheckOutcome = {
	id: string
	status: CheckStatus
	/**
	 * From the check's declaration. A check script sets it only to `warning`, to lower a critical check for this skill,
	 * such as a missing piece on someone else's skill (#559); it never raises one.
	 */
	severity?: CheckSeverity
	/** Why it failed, was not checked, or was skipped. */
	message?: string
	/** The file, relative to the skill folder, that breaks it. */
	file?: string
	/** For a check left undecided: the `/skill` command that decides it. */
	needs?: 'check' | 'test'
}
