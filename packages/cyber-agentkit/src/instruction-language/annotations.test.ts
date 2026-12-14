import { expect, it } from 'vitest'
import { parseAnnotation, reservedSyntax } from './annotations.js'

it('E1: reads entries split on ; and items split on , with each trimmed', () => {
	expect(parseAnnotation('<!-- id: impl-notes; depends: references/api.md, #setup ,src/client.ts -->')).toEqual([
		{ key: 'id', items: ['impl-notes'] },
		{ key: 'depends', items: ['references/api.md', '#setup', 'src/client.ts'] },
	])
	expect(parseAnnotation('<!--\n  instruction-lang: 1.0\n-->')).toEqual([{ key: 'instruction-lang', items: ['1.0'] }])
})

it('E2: a comment that is not an annotation reads to nothing', () => {
	for (const comment of [
		'<!-- note to self -->',
		'<!-- see also: this -->',
		'<!-- id: -->',
		'<!---->',
		'<!-- -->',
		'<!-- id: a; oops -->',
		'not a comment',
	]) {
		expect(parseAnnotation(comment), comment).toBeUndefined()
	}
})

it('E3: reports a quoted item, a dotted key, and an x- key, and nothing else', () => {
	expect(reservedSyntax({ key: 'depends', items: ['"a, b.md"'] })).toHaveLength(1)
	expect(reservedSyntax({ key: 'vendor.key', items: ['1'] })).toHaveLength(1)
	expect(reservedSyntax({ key: 'x-tool', items: ['on'] })).toHaveLength(1)
	expect(reservedSyntax({ key: 'depends', items: ['a.md', '#b'] })).toEqual([])
})
