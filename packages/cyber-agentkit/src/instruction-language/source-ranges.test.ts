import { Ajv2020 } from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import type { InstructionKeyRanges, InstructionModel, InstructionRange } from './instruction-model.js'
import { instructionModelSchema } from './instruction-model-schema.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { normalizedText } from './source-text.js'

const read = (text: string, path = 'AGENTS.md', front?: Record<string, unknown>) =>
	parseInstructionFile(text, path, front) as InstructionModel

/** The text a range covers, after checking that its lines are the ones its offsets are on. */
function textAt(text: string, range: InstructionRange | undefined): string {
	const { start, end, startLine, endLine } = range as InstructionRange
	const lineOf = (offset: number) => text.slice(0, offset).split('\n').length
	expect([startLine, endLine]).toEqual([lineOf(start), lineOf(end - 1)])
	return text.slice(start, end)
}

/** The key with its value, the value, and each item, as the text at their ranges. */
const written = (text: string, ranges: Partial<InstructionKeyRanges> | undefined) => [
	textAt(text, ranges?.range),
	textAt(text, ranges?.valueRange),
	ranges?.itemRanges?.map((range) => textAt(text, range)),
]

const opted = (body: string) => `<!-- ail 0.1 -->\n\n${body}`

describe('where a key is written', () => {
	it('R1: a key has the range of the key with its value, of the whole value, and of each item', () => {
		const text = opted('## A\n<!-- ail sdd.why: one, two,  three ;  owner : me -->\n')
		const [why, owner] = read(text).keys
		expect(written(text, why)).toEqual(['sdd.why: one, two,  three', 'one, two,  three', ['one', 'two', 'three']])
		expect(why?.values).toEqual(['one', 'two', 'three'])
		expect(written(text, owner)).toEqual(['owner : me', 'me', ['me']])
	})

	it('R1: a value over several lines, on a list item whose comment is indented', () => {
		const text = opted('## A\n\n- **R1** rule\n  <!-- ail sdd.why: a first line\n  and a second, then more;\n  -->\n')
		const [why] = read(text).keys
		expect(written(text, why)).toEqual([
			'sdd.why: a first line\n  and a second, then more',
			'a first line\n  and a second, then more',
			['a first line\n  and a second', 'then more'],
		])
		expect(why?.range).toMatchObject({ startLine: 6, endLine: 7 })
	})

	it('R1: the value keeps a comma no item holds, and a key of the whole file is found too', () => {
		const text = '<!-- ail 0.1; toc: a, b, -->\n'
		const [toc] = read(text).keys
		expect(written(text, toc)).toEqual(['toc: a, b,', 'a, b,', ['a', 'b']])
	})

	it('R2: from, seal, and plugin of a section, and from of an entry', () => {
		const text = opted(
			[
				'## A',
				'<!-- ail plugin: p:a; from: interview, #R1; seal: abc -->',
				'',
				'- **R1** rule',
				'  <!-- ail from: here -->',
				'',
			].join('\n'),
		)
		const model = read(text)
		const [section] = model.sections
		expect(written(text, section?.fromRanges)).toEqual(['from: interview, #R1', 'interview, #R1', ['interview', '#R1']])
		expect(written(text, section?.sealRanges)).toEqual(['seal: abc', 'abc', ['abc']])
		expect(written(text, section?.pluginRanges)).toEqual(['plugin: p:a', 'p:a', ['p:a']])
		expect(written(text, model.entries?.[0]?.fromRanges)).toEqual(['from: here', 'here', ['here']])
	})

	it('R2: of two comments that give a key, the ranges are those of the value the model holds', () => {
		const text = opted('## A\n<!-- ail from: one -->\n<!-- ail from: two -->\n')
		const [section] = read(text).sections
		expect(section?.from).toBe('two')
		expect(written(text, section?.fromRanges)).toEqual(['from: two', 'two', ['two']])
	})
})

describe('edges and mentions', () => {
	it('R3: each depends edge has the range of its target', () => {
		const text =
			'<!-- ail 0.1; depends: a.md, b.md#R1 -->\n\n## A\n<!-- ail depends: c.md#{R1, R2}, d.md#{R1..R2} -->\n'
		expect(read(text).edges.map((edge) => [edge.target, textAt(text, edge.range)])).toEqual([
			['a.md', 'a.md'],
			['b.md#R1', 'b.md#R1'],
			['c.md#R1', 'R1'],
			['c.md#R2', 'R2'],
			['d.md#R1', 'R1..R2'],
			['d.md#R2', 'R1..R2'],
		])
	})

	it('R3: an edge written in front matter, as a string, a list, or a block', () => {
		for (const [depends, targets] of [
			['"a.md, b.md"', ['a.md', 'b.md']],
			['\n    - a.md\n    - "b.md#{R1}"', ['a.md', 'R1']],
			['>\n    a.md,\n    b.md', ['a.md', 'b.md']],
		] as const) {
			const text = `---\nmetadata:\n  ail: "0.1"\n  ail.depends: ${depends}\n---\n# T\n`
			expect(read(text).edges.map((edge) => textAt(text, edge.range))).toEqual(targets)
		}
	})

	it('R4: an edge and a mention each say which they are', () => {
		const model = read('<!-- ail 0.1; depends: a.md -->\n\n## A\n\n**R1** see [#R1].\n')
		expect(model.edges.map((edge) => edge.kind)).toEqual(['edge'])
		expect(model.mentions?.map((mention) => mention.kind)).toEqual(['mention'])
	})
})

const front = (metadata: string) => `---\nname: x\nmetadata:\n  ail: "0.1"\n${metadata}---\n\n## A\n`

describe("a tool's front matter keys", () => {
	it('R5: metadata.<tool>.<key> is a key of the whole file, split into items', () => {
		const text = front('  sdd.why: "one, two"\n  sdd.from:\n    - UC1\n    - \'R2, R3\'\n  sdd.note: plain\n')
		const [why, from, note] = read(text).keys
		expect([why?.key, why?.values, why?.line, why?.section]).toEqual(['sdd.why', ['one', 'two'], 5, undefined])
		expect(written(text, why)).toEqual(['sdd.why: "one, two', 'one, two', ['one', 'two']])
		expect([from?.values, textAt(text, from?.range)]).toEqual([
			['UC1', 'R2, R3'],
			"sdd.from:\n    - UC1\n    - 'R2, R3'",
		])
		expect(from?.itemRanges?.map((range) => textAt(text, range))).toEqual(['UC1', 'R2, R3'])
		expect(written(text, note)).toEqual(['sdd.note: plain', 'plain', ['plain']])
	})

	it('R1: a front matter value over several lines', () => {
		const text = front('  sdd.why: a first line\n    and a second, then more\n')
		const [why] = read(text).keys
		expect(why?.values).toEqual(['a first line and a second', 'then more'])
		expect(written(text, why).slice(1)).toEqual([
			'a first line\n    and a second, then more',
			['a first line\n    and a second', 'then more'],
		])
	})

	it('R5: the language keys, bare keys, keys outside metadata, and values that are no text are not listed', () => {
		const text = front(
			'  ail.depends: a.md\n  ail.imports.x: y.md\n  version: "1"\n  sdd.count: 3\n  sdd.map: {a: b}\n  sdd.empty:\n',
		)
		expect(read(text.replace('name: x', 'sdd.top: y')).keys).toEqual([])
	})

	it('R6: a part the text does not write has no range, and the model holds it all the same', () => {
		const model = read('## A\n', 'ref.md', {
			metadata: { ail: '0.1', 'ail.depends': 'a.md', 'sdd.from': 'UC1' },
		})
		expect(model.keys).toEqual([{ key: 'sdd.from', values: ['UC1'], line: 1 }])
		expect(model.edges[0]).not.toHaveProperty('range')
		// YAML reads an escape into another character, so no stretch of the text is the item.
		const [escaped] = read(front('  sdd.why: "a \\x41 b"\n')).keys
		expect([escaped?.values, escaped?.itemRanges]).toEqual([['a A b'], []])
	})
})

it('R7: ranges count over the text with \\n line breaks and no byte order mark', () => {
	const text = opted('## A\n<!-- ail sdd.why: x; depends: a.md -->\n')
	expect(read(`\uFEFF${text.replace(/\n/g, '\r\n')}`)).toEqual(read(text))
	expect(textAt(text, read(text).keys[0]?.range)).toBe('sdd.why: x')
})

it('R7: ranges of a file with front matter and `\\r\\n` cut the normalized text exactly', () => {
	const text = `${front('  ail.depends: "a.md, b.md#R1"\n  sdd.from: UC1, R2\n')}<!-- ail from: me, #R1 -->\n\n**R1** [#R1]\n`
	const crlf = `\uFEFF${text.replace(/\n/g, '\r\n')}`
	const source = normalizedText(crlf)
	const { edges, keys, sections, mentions } = read(crlf)
	expect(edges.map((edge) => textAt(source, edge.range))).toEqual(['a.md', 'b.md#R1'])
	expect(keys[0]?.itemRanges?.map((range) => textAt(source, range))).toEqual(['UC1', 'R2'])
	expect(sections[0]?.fromRanges?.itemRanges.map((range) => textAt(source, range))).toEqual(['me', '#R1'])
	expect(mentions?.map((mention) => textAt(source, mention.range))).toEqual(['#R1'])
})

it('R8: the schema validates a model with ranges and one without them', () => {
	const validate = new Ajv2020({ strict: false }).compile(instructionModelSchema)
	const model = read(front('  sdd.why: x\n') + '<!-- ail from: me; depends: a.md -->\n\n**R1** [#R1]\n')
	expect(validate(model), JSON.stringify(validate.errors)).toBe(true)
	// A model of before: no `kind` on a use, no range on an edge or a key, and no ranges of an acted-on key.
	const older = JSON.parse(
		JSON.stringify(model, function (this: { kind?: string }, name, value) {
			if (name === 'kind' && (value === 'edge' || value === 'mention')) return undefined
			if (name === 'range' && (this.kind === 'edge' || 'values' in this)) return undefined
			return ['valueRange', 'itemRanges', 'fromRanges'].includes(name) ? undefined : value
		}),
	)
	expect(validate(older), JSON.stringify(validate.errors)).toBe(true)
	expect(validate({ ...model, keys: [{ key: 'a', values: [], line: 1, range: 'x' }] })).toBe(false)
})
