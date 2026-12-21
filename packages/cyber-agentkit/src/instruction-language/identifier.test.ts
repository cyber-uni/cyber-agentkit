import { describe, expect, it } from 'vitest'
import {
	boldIdentifierPattern,
	formatIdentifier,
	identifierGrammar,
	isIdentifier,
	parseBoldIdentifier,
	parseIdentifier,
} from './identifier.js'

describe('an Identifier is the SDD label form (instruction-identifier R1, R2)', () => {
	it('R1: R5, UC3.2, E07, Q454, and C1 are Identifiers', () => {
		for (const token of ['R5', 'UC3.2', 'E07', 'Q454', 'C1']) expect(isIdentifier(token)).toBe(true)
		expect(identifierGrammar).toBe('[A-Z]{1,3}\\d+(?:\\.\\d+)*')
	})

	it('R2: impl-notes, note1, ABCD1, 7.1, and UC. are not Identifiers', () => {
		for (const token of ['impl-notes', 'note1', 'ABCD1', '7.1', 'UC.']) expect(isIdentifier(token)).toBe(false)
	})

	it('R1: parseIdentifier splits letters, the first number, and each dotted number', () => {
		expect(parseIdentifier('R5')).toEqual({ letters: 'R', number: '5', segments: [] })
		expect(parseIdentifier('UC3.2')).toEqual({ letters: 'UC', number: '3', segments: ['2'] })
		expect(parseIdentifier('E07')).toEqual({ letters: 'E', number: '07', segments: [] })
		expect(parseIdentifier('Q454')).toEqual({ letters: 'Q', number: '454', segments: [] })
		expect(parseIdentifier('C1')).toEqual({ letters: 'C', number: '1', segments: [] })
		expect(parseIdentifier('UC3.2.10')).toEqual({ letters: 'UC', number: '3', segments: ['2', '10'] })
		for (const token of ['R5', 'UC3.2', 'E07', 'Q454', 'C1', 'UC3.2.10']) {
			const parsed = parseIdentifier(token)
			expect(parsed).toBeDefined()
			if (parsed !== undefined) expect(formatIdentifier(parsed)).toBe(token)
		}
		for (const token of ['impl-notes', 'note1', 'ABCD1', '7.1', 'UC.']) expect(parseIdentifier(token)).toBeUndefined()
	})

	it('a bold leading Identifier is read only when a follower ends the label', () => {
		expect(boldIdentifierPattern.exec('**UC7.1** text')?.[1]).toBe('UC7.1')
		expect(boldIdentifierPattern.exec('**C1**. rest')?.[1]).toBe('C1')
		expect(boldIdentifierPattern.exec('**UC18**, cited here')).toBeNull()
		expect(boldIdentifierPattern.exec('**Note**')).toBeNull()
		expect(parseBoldIdentifier('**UC7.1** text')?.labelEnd).toEqual({ kind: 'space', text: ' ' })
		expect(parseBoldIdentifier('**C1**. rest')?.labelEnd).toEqual({ kind: 'period', text: '.' })
		expect(parseBoldIdentifier('**Q1**: open')?.labelEnd).toEqual({ kind: 'colon', text: ':' })
		expect(parseBoldIdentifier('**R1**) done')?.labelEnd).toEqual({ kind: 'paren', text: ')' })
		expect(parseBoldIdentifier('**E1**| next')?.labelEnd).toEqual({ kind: 'bar', text: '|' })
		expect(parseBoldIdentifier('**N1**— note')?.labelEnd).toEqual({ kind: 'em-dash', text: '—' })
		expect(parseBoldIdentifier('**E2**')?.labelEnd).toEqual({ kind: 'end' })
		expect(parseBoldIdentifier('**UC18**, cited here')).toBeUndefined()
	})
})
