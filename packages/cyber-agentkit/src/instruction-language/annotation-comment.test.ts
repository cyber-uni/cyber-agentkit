import { describe, expect, it } from 'vitest'
import {
	normalizeInstructionText,
	parseInstructionFile,
	readAnnotationComment,
	settledStates,
	sourcedStates,
	writeAnnotationComment,
} from './index.js'

const read = (comment: string) => {
	const answer = readAnnotationComment(comment)
	if (answer === undefined) throw new Error('not an annotation')
	return answer
}
const write = (keys: { key: string; values: string[] }[], version?: string) =>
	writeAnnotationComment({ ...(version === undefined ? {} : { version }), keys })

describe('readAnnotationComment (cyber-agentkit#903)', () => {
	it('answers the version, each key and value, and where each is written', () => {
		const comment = '<!-- ail 1.0; depends: a.md, #R2; sdd.why: x, y -->'
		const answer = read(comment)
		const at = (range: { start: number; end: number }) => comment.slice(range.start, range.end)

		expect(answer.version).toBe('1.0')
		expect(at(answer.versionRange!)).toBe('1.0')
		expect(answer.keys.map((one) => [one.key, one.values])).toEqual([
			['depends', ['a.md', '#R2']],
			['sdd.why', ['x', 'y']],
		])
		expect(at(answer.keys[0]!.range)).toBe('depends: a.md, #R2')
		expect(at(answer.keys[1]!.valueRange)).toBe('x, y')
		expect(answer.keys[0]!.itemRanges.map(at)).toEqual(['a.md', '#R2'])
		expect(answer.unread).toEqual([])
	})

	it('counts lines from the start of the comment', () => {
		const comment = '<!-- ail from: a;\n  sdd.why: b -->'
		const [from, why] = read(comment).keys

		expect([from!.range.startLine, why!.range.startLine]).toEqual([1, 2])
		expect(comment.slice(why!.valueRange.start, why!.valueRange.end)).toBe('b')
	})

	it('answers the parts it could not read, beside the keys it could', () => {
		const comment = '<!-- ail from: a; b; c.d.e: f -->'
		const answer = read(comment)

		expect(answer.keys.map((one) => one.key)).toEqual(['from'])
		expect(answer.unread.map((one) => one.text)).toEqual(['b', 'c.d.e: f'])
		expect(answer.unread.map((one) => comment.slice(one.range.start, one.range.end))).toEqual(['b', 'c.d.e: f'])
	})

	it('answers a tagged comment with nothing readable', () => {
		expect(read('<!-- ail -->')).toEqual({ keys: [], unread: [] })
		expect(read('<!-- ail one -->').unread.map((one) => one.text)).toEqual(['one'])
	})

	it('answers nothing for what is not one annotation comment', () => {
		for (const text of ['<!-- toc: false -->', 'from: a', '<!-- ail a: b --> <!-- c -->', ''])
			expect(readAnnotationComment(text), text).toBeUndefined()
	})
})

describe('writeAnnotationComment (cyber-agentkit#903)', () => {
	it('writes the version and the keys in the order given', () => {
		expect(
			write(
				[
					{ key: 'sdd.from', values: ['#R1', '#{R2, R3}'] },
					{ key: 'from', values: ['Council'] },
				],
				'1.0',
			),
		).toEqual({ status: 'written', text: '<!-- ail 1.0; sdd.from: #R1, #{R2, R3}; from: Council -->' })
		expect(write([])).toEqual({ status: 'written', text: '<!-- ail -->' })
	})

	it.each([['x; y --> z'], ['a; b'], ['a --> b'], ['a --!> b'], ['a, b'], ['a\nb'], [' a'], ['a '], ['']])(
		'refuses the value %j',
		(value) => {
			expect(write([{ key: 'sdd.why', values: [value] }])).toEqual({ status: 'invalid-value', key: 'sdd.why' })
		},
	)

	it('refuses a key with no value, a key that is none, a version that is none, and unread parts', () => {
		expect(write([{ key: 'from', values: [] }])).toEqual({ status: 'invalid-value', key: 'from' })
		expect(write([{ key: 'a.b.c', values: ['x'] }])).toEqual({ status: 'invalid-key', key: 'a.b.c' })
		expect(write([], '1.')).toEqual({ status: 'invalid-version' })
		expect(writeAnnotationComment(read('<!-- ail from: a; b -->'))).toEqual({ status: 'unread' })
	})

	it('reads back the same whatever it writes, alone and in a file', () => {
		const pieces = [
			'a',
			'B',
			'1',
			' ',
			',',
			';',
			':',
			'-',
			'>',
			'<',
			'!',
			'{',
			'}',
			'#',
			'"',
			'`',
			'|',
			'*',
			'\n',
			'\r',
		]
		let seed = 7
		const next = (bound: number) => {
			seed = (seed * 48271) % 2147483647
			return seed % bound
		}
		const word = () => Array.from({ length: next(7) }, () => pieces[next(pieces.length)]).join('')
		let written = 0
		for (let round = 0; round < 3000; round++) {
			const keys = [
				{ key: 'sdd.why', values: [word()] },
				{ key: 'sdd.from', values: [word(), word()] },
			]
			const answer = write(keys)
			if (answer.status !== 'written') continue
			written++
			expect(read(answer.text).keys.map(({ key, values }) => ({ key, values }))).toEqual(keys)
			expect(read(answer.text).unread).toEqual([])
			const model = parseInstructionFile(`<!-- ail 1.0 -->\n\n- **R1** a\n  ${answer.text}\n`, 'spec.md')!
			expect(
				model.keys.map(({ key, values }) => ({ key, values })),
				answer.text,
			).toEqual(keys)
		}
		expect(written).toBeGreaterThan(100)
	})

	it('writes back what it read', () => {
		const comment = '<!-- ail 1.0; depends: a.md; sdd.why: x, y -->'

		expect(writeAnnotationComment(read(comment))).toEqual({ status: 'written', text: comment })
	})
})

describe('the other grammar exports (cyber-agentkit#903)', () => {
	it('names the settled and the sourced states', () => {
		expect(settledStates).toEqual(['approved', 'decided', 'accepted'])
		expect(sourcedStates).toEqual(['derived', 'borrowed'])
	})

	it('normalizes a file’s text to what positions count from', () => {
		const text = '\uFEFF<!-- ail 1.0 -->\r\n\r\n- **R1** a\r- **R2** b\r\n'
		const source = normalizeInstructionText(text)

		expect(source).toBe('<!-- ail 1.0 -->\n\n- **R1** a\n- **R2** b\n')
		const [, second] = parseInstructionFile(text, 'spec.md')!.entries!
		expect(source.slice(second!.range.start, second!.range.end)).toContain('**R2** b')
	})
})
