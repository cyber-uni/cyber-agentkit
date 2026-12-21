import { describe, expect, it } from 'vitest'
import { boldIdentifierPattern, identifierGrammar, isIdentifier } from './identifier.js'

describe('an Identifier is the SDD label form (instruction-identifier R1, R2)', () => {
	it('R1: R5, UC3.2, E07, Q454, and C1 are Identifiers', () => {
		for (const token of ['R5', 'UC3.2', 'E07', 'Q454', 'C1']) expect(isIdentifier(token)).toBe(true)
		expect(identifierGrammar).toBe('[A-Z]{1,3}\\d+(?:\\.\\d+)*')
	})

	it('R2: impl-notes, note1, ABCD1, 7.1, and UC. are not Identifiers', () => {
		for (const token of ['impl-notes', 'note1', 'ABCD1', '7.1', 'UC.']) expect(isIdentifier(token)).toBe(false)
	})

	it('a bold leading Identifier is read only when a follower ends the label', () => {
		expect(boldIdentifierPattern.exec('**UC7.1** text')?.[1]).toBe('UC7.1')
		expect(boldIdentifierPattern.exec('**C1**. rest')?.[1]).toBe('C1')
		expect(boldIdentifierPattern.exec('**UC18**, cited here')).toBeNull()
		expect(boldIdentifierPattern.exec('**Note**')).toBeNull()
	})
})
