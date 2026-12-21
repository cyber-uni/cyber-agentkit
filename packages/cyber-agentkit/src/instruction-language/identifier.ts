/**
 * An Identifier (instruction-identifier K1, R1): one to three capital ASCII letters, a number, and
 * optional dotted numbers. Same form as SDD `LABEL`.
 */
export const identifierGrammar = '[A-Z]{1,3}\\d+(?:\\.\\d+)*'

const identifierPattern = new RegExp(`^${identifierGrammar}$`)

/** Whether `token` is an Identifier (instruction-identifier R1, R2). */
export function isIdentifier(token: string): boolean {
	return identifierPattern.test(token)
}

/**
 * A bold leading Identifier: `**E65**`, `**UC3.2**`, then the end of the line, a space, `.`, `:`,
 * `)`, `|`, or an em dash. A comma or semicolon after it, or any other bold text, declares nothing.
 */
export const boldIdentifierPattern = new RegExp(`^\\*\\*(${identifierGrammar})\\*\\*(?=$| |[.:)|\\u2014])`)
