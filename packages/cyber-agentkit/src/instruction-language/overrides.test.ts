import { describe, expect, it } from 'vitest'
import { modeOf, readInstruction } from './overrides.js'

/** The operation of a section that holds only `body`. */
function modeWith(body: string) {
	const file = readInstruction('<!-- ail 0.1 -->\n\n## Steps\n\nText.\n', '.agents/references/guide.md')
	if (file === undefined) throw new Error('the file is not read')
	const steps = file.model.sections.length - 1
	return modeOf({ ...file, bodies: file.bodies.map((held, at) => (at === steps ? body : held)) }, steps)
}

describe('modeOf', () => {
	it('reads the marker of a section below its ail comments', () => {
		expect(modeWith('<!-- ail remove: #R1 -->\n<!-- ail\n over: 1 -->\n<!-- merge: combine -->\nText.')).toBe('combine')
	})

	it('reads no marker below text', () => {
		expect(modeWith('<!-- ail remove: #R1 -->\nText. <!-- note -->\n<!-- merge: combine -->')).toBe('patch')
	})

	it('answers at once for many comments in a row with no marker', () => {
		expect(modeWith('<!--ail -->'.repeat(5000))).toBe('patch')
	})
})
