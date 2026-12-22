/**
 * An Identifier (instruction-identifier K1, R1): one to three capital ASCII letters, a number, and
 * optional dotted numbers. Same form as SDD `LABEL`.
 */
export const identifierGrammar = '[A-Z]{1,3}\\d+(?:\\.\\d+)*'

const identifierPattern = new RegExp(`^(${identifierGrammar})$`)
const identifierParts = /^([A-Z]{1,3})(\d+)((?:\.\d+)*)$/

/**
 * An Identifier as the grammar writes it: one to three capital letters, the first number, and each dotted number.
 * Numbers stay as written, so `E07` keeps `07`.
 */
export type InstructionIdentifier = {
	letters: string
	number: string
	segments: string[]
}

/** Reads an Identifier into its grammar parts, or `undefined` when it is not one (instruction-identifier R1, R2). */
export function parseIdentifier(token: string): InstructionIdentifier | undefined {
	const match = identifierParts.exec(token)
	if (match === null || !identifierPattern.test(token)) return undefined
	const dotted = match[3] ?? ''
	return {
		letters: match[1] ?? '',
		number: match[2] ?? '',
		segments: dotted === '' ? [] : dotted.slice(1).split('.'),
	}
}

/** The Identifier text `parseIdentifier` read. */
export function formatIdentifier(identifier: InstructionIdentifier): string {
	const tail = identifier.segments.length === 0 ? '' : `.${identifier.segments.join('.')}`
	return `${identifier.letters}${identifier.number}${tail}`
}

/** Whether `token` is an Identifier (instruction-identifier R1, R2). */
export function isIdentifier(token: string): boolean {
	return parseIdentifier(token) !== undefined
}

/**
 * A bold leading Identifier: `**E65**`, `**UC3.2**`, then the end of the line, a space, `.`, `:`,
 * `)`, `|`, or an em dash. A comma or semicolon after it, or any other bold text, declares nothing.
 */
export const boldIdentifierPattern = new RegExp(`^\\*\\*(${identifierGrammar})\\*\\*(?=$| |[.:)|\\u2014])`)

/**
 * The label-end that closes a declaration: the end of the heading or line, or the one follower character
 * (instruction-identifier K2, Grammar `label-end`).
 */
export type InstructionLabelEnd = {
	kind: 'end' | 'space' | 'period' | 'colon' | 'paren' | 'bar' | 'em-dash'
	/** The follower character. Absent when the label ends the heading or line. */
	text?: string
}

const boldDeclaration = new RegExp(`^\\*\\*(${identifierGrammar})\\*\\*($| |[.:)|\\u2014])`)

const labelEndOf = (text: string): InstructionLabelEnd | undefined => {
	if (text === '') return { kind: 'end' }
	if (text === ' ') return { kind: 'space', text }
	if (text === '.') return { kind: 'period', text }
	if (text === ':') return { kind: 'colon', text }
	if (text === ')') return { kind: 'paren', text }
	if (text === '|') return { kind: 'bar', text }
	if (text === '\u2014') return { kind: 'em-dash', text }
	return undefined
}

/** A bold Identifier and the label-end that closed it, or `undefined` when the text does not declare one. */
export function parseBoldIdentifier(
	written: string,
): { id: string; parsed: InstructionIdentifier; labelEnd: InstructionLabelEnd } | undefined {
	const match = boldDeclaration.exec(written)
	const id = match?.[1]
	const parsed = id === undefined ? undefined : parseIdentifier(id)
	const labelEnd = match === null ? undefined : labelEndOf(match[2] ?? '')
	if (id === undefined || parsed === undefined || labelEnd === undefined) return undefined
	return { id, parsed, labelEnd }
}
