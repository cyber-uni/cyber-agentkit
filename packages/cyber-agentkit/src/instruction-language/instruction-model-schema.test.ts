import { Ajv2020 } from 'ajv/dist/2020.js'
import { expect, it } from 'vitest'
import { designExamples } from './design-examples.fixture.js'
import * as fixtures from './instruction-fixtures.js'
import { instructionModelSchema } from './instruction-model-schema.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { type InstructionFileLookup, resolveInstructionEdges } from './resolve-edges.js'

const validate = new Ajv2020({ strict: true }).compile(instructionModelSchema)

it('E1: validates the model of every fixture that opts in', () => {
	let read = 0
	for (const [name, text] of Object.entries(fixtures)) {
		const model = parseInstructionFile(text, 'skills/example/SKILL.md')
		if (!model) continue
		read++
		expect(validate(model), `${name}: ${JSON.stringify(validate.errors)}`).toBe(true)
	}
	expect(read).toBe(Object.keys(fixtures).length - 1)
})

it('E2: rejects a value that is not a model', () => {
	expect(validate({})).toBe(false)
	expect(validate({ path: 'a', version: '1.0', optIn: 'comment', edges: [], entries: [], problems: [] })).toBe(false)
	expect(validate(parseInstructionFile('<!-- instruction-lang: 1.0 -->\n# T\n', 'A.md'))).toBe(true)
	expect(validate({ ...parseInstructionFile('<!-- instruction-lang: 1.0 -->\n# T\n', 'A.md'), optIn: 'other' })).toBe(
		false,
	)
})

it('E3: leaves additionalProperties open on every object', () => {
	const open = (node: unknown): boolean[] => {
		if (!node || typeof node !== 'object') return []
		const object = node as Record<string, unknown>
		const own = object.type === 'object' ? [object.additionalProperties === true] : []
		return [...own, ...Object.values(object).flatMap(open)]
	}
	const flags = open(instructionModelSchema)
	expect(flags.length).toBeGreaterThan(5)
	expect(flags.every(Boolean)).toBe(true)
	const model = { ...parseInstructionFile('<!-- instruction-lang: 1.0 -->\n# T\n', 'A.md'), added: 1 }
	expect(validate(model)).toBe(true)
})

it('E4: validates the models the resolver returns', () => {
	const plain = parseInstructionFile('<!-- instruction-lang: 1.0 -->\n# T\n', 'skills/s/references/plain.md')
	const text =
		'<!-- instruction-lang: 1.0 -->\n# T\n\n## A\n<!-- id: a; depends: gone.md, plain.md#x, plain.md, #nope, ok.md -->\n'
	const model = parseInstructionFile(text, 'skills/s/references/api.md')!
	const lookup: InstructionFileLookup = (path) =>
		path.endsWith('gone.md')
			? undefined
			: path.endsWith('ok.md') || path.endsWith('plain.md')
				? { model: undefined }
				: { model: plain }
	const resolved = resolveInstructionEdges(model, lookup)
	expect(resolved.edges.map((edge) => edge.reason)).toEqual([
		'missing-file',
		'not-opted-in',
		undefined,
		'missing-section',
		undefined,
	])
	expect(validate(resolved), JSON.stringify(validate.errors)).toBe(true)
	expect(validate(resolveInstructionEdges(model)), JSON.stringify(validate.errors)).toBe(true)
})

it('E5: validates the model of each design example', () => {
	for (const example of designExamples()) {
		const text = /^---|instruction-lang/.test(example.text)
			? example.text
			: `<!-- instruction-lang: 1.0 -->\n${example.text}`
		expect(validate(parseInstructionFile(text, 'skills/s/SKILL.md')), JSON.stringify(validate.errors)).toBe(true)
	}
})

it('E6: validates a model with reference edges, resolved or not', () => {
	const model = parseInstructionFile(
		'<!-- instruction-lang: 1.0; depends: ref:a#x, ref:b, ref:c#Bad_Id -->\n# T\n',
		'A.md',
	)!
	expect(validate(model), JSON.stringify(validate.errors)).toBe(true)
	const resolved = resolveInstructionEdges(model, undefined, () => undefined)
	expect(resolved.edges.map((edge) => edge.reason)).toEqual([
		'missing-reference',
		'missing-reference',
		'invalid-target',
	])
	expect(validate(resolved), JSON.stringify(validate.errors)).toBe(true)
})

it('E7: validates the id path of a section and an ambiguous edge, and a model with no id path stays valid', () => {
	const model = parseInstructionFile(
		'<!-- instruction-lang: 1.0 -->\n## A\n<!-- id: a -->\n### R\n<!-- id: r -->\n## B\n<!-- id: b; depends: #r -->\n### R\n<!-- id: r -->\n',
		'A.md',
	)!
	expect(model.sections.map((section) => section.idPath)).toEqual(['a', 'a/r', 'b', 'b/r'])
	expect(validate(model), JSON.stringify(validate.errors)).toBe(true)
	const resolved = resolveInstructionEdges(model)
	expect(resolved.edges[0]?.reason).toBe('ambiguous')
	expect(validate(resolved), JSON.stringify(validate.errors)).toBe(true)
	const { idPath: _path, ...older } = model.sections[0]!
	expect(validate({ ...model, sections: [older] }), JSON.stringify(validate.errors)).toBe(true)
})

it('E8: the schema describes a section namespace, and validates a model with and without one', () => {
	const sections = instructionModelSchema.properties.sections.items.properties as Record<string, unknown>
	expect(sections).toHaveProperty('namespace')
	expect(validate(parseInstructionFile(fixtures.namespacedAgents, 'AGENTS.md'))).toBe(true)
	expect(validate(parseInstructionFile(fixtures.skillWithFrontmatter, 'SKILL.md'))).toBe(true)
})
