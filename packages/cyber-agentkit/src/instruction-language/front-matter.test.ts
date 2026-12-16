import { describe, expect, it } from 'vitest'
import { effectiveFrontMatter, frontMatterBlock } from './front-matter.js'

describe('frontMatterBlock', () => {
	it('E1: a block closes with --- or ..., with LF or CRLF line ends, and may be empty', () => {
		expect(frontMatterBlock('---\ndescription: d\n---\n# A\n')).toEqual({
			raw: 'description: d',
			value: { description: 'd' },
			lines: 3,
		})
		expect(frontMatterBlock('---\ndescription: d\n...\n# A\n')?.value).toEqual({ description: 'd' })
		expect(frontMatterBlock('---\r\ndescription: d\r\n---\r\n# A\r\n')?.value).toEqual({ description: 'd' })
		expect(frontMatterBlock('---\n---\n# A\n')).toEqual({ raw: '', value: null, lines: 2 })
		expect(frontMatterBlock('---\na: [unclosed\n---\n')).toMatchObject({ raw: 'a: [unclosed', value: undefined })
		expect(frontMatterBlock('# A\n---\nb: c\n---\n')).toBeUndefined()
	})
})

describe('effectiveFrontMatter', () => {
	it('E2: front matter that is not a mapping reads as none', () => {
		for (const value of [undefined, null, ['a'], 'hello', 3]) expect(effectiveFrontMatter(value)).toBeUndefined()
	})

	it('E3: a metadata that is not a map is left out, and a map is kept', () => {
		expect(effectiveFrontMatter({ metadata: null })).toBeUndefined()
		expect(effectiveFrontMatter({ metadata: 'x' })).toBeUndefined()
		expect(effectiveFrontMatter({ metadata: 'x', description: 'd' })).toEqual({ description: 'd' })
		expect(effectiveFrontMatter({ metadata: {} })).toEqual({ metadata: {} })
		expect(effectiveFrontMatter({ metadata: { 'instruction-lang': '1.0' } })).toEqual({
			metadata: { 'instruction-lang': '1.0' },
		})
	})

	it('E4: the record keys are left out, and what is left with no key reads as none', () => {
		expect(effectiveFrontMatter({})).toBeUndefined()
		for (const key of ['merge', 'extends', 'notice', 'sources', 'request', 'aliases', 'declined'])
			expect(effectiveFrontMatter({ [key]: 'x' }), key).toBeUndefined()
		expect(effectiveFrontMatter({ notice: 'n', description: 'd' })).toEqual({ description: 'd' })
	})
})
