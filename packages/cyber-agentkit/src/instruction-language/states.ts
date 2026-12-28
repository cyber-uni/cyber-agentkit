/** The states of a statement, heaviest first (design D14). */
export const statementStates = [
	'approved',
	'decided',
	'accepted',
	'tentative',
	'derived',
	'borrowed',
	'assumed',
] as const

/** How settled a section or a statement is: who or what it came from. */
export type StatementState = (typeof statementStates)[number]

/** The states only the owner changes. */
export const settledStates: readonly StatementState[] = ['approved', 'decided', 'accepted']

/** The states that name a source the check must find in `from`. */
export const sourcedStates: readonly StatementState[] = ['derived', 'borrowed']

const word = `\\((${statementStates.join('|')})\\)`

/** A line that holds a state and nothing else, as written under a heading. */
export const stateLinePattern = new RegExp(`^ {0,3}${word}[ \\t]*$`)

/** Text that starts with a state, as a paragraph or a list item that has no bold ID writes one by mistake. */
export const leadingStatePattern = new RegExp(`^${word}(?=$|[ \\t])`)

/** A bold ID at the start of a paragraph or list item, then its state. */
const markedPattern = new RegExp(`^(\\*\\*[A-Z]{1,3}\\d+(?:\\.\\d+)*\\*\\*[.:]?)[ \\t]+${word}(?=$|[ \\t.,:])`)

/** The state written right after the bold ID that `text` starts with. */
export function statementStateOf(text: string): StatementState | undefined {
	return markedPattern.exec(text)?.[2] as StatementState | undefined
}

/**
 * The fingerprint a `seal` holds: 32-bit FNV-1a of the text, as eight hex digits. It tells that text changed; it proves
 * nothing against someone who writes a new seal.
 */
export function fingerprint(text: string): string {
	let hash = 0x811c9dc5
	for (const byte of new TextEncoder().encode(text)) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0
	return hash.toString(16).padStart(8, '0')
}

/** A value `fingerprint` gives, as `seal` and `over` hold it. */
export const fingerprintPattern = /^[0-9a-f]{8}$/
