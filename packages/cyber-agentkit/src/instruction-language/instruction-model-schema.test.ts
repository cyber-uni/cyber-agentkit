import { Ajv2020 } from 'ajv/dist/2020.js'
import { expect, it } from 'vitest'
import { designExamples } from './design-examples.fixture.js'
import * as fixtures from './instruction-fixtures.js'
import type { InstructionEdgeReason, InstructionProblemCode } from './instruction-model.js'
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
	expect(validate({ path: 'a', version: '0.1', optIn: 'comment', edges: [], keys: [], problems: [] })).toBe(false)
	expect(validate(parseInstructionFile('<!-- ail 0.1 -->\n# T\n', 'A.md'))).toBe(true)
	expect(validate({ ...parseInstructionFile('<!-- ail 0.1 -->\n# T\n', 'A.md'), optIn: 'other' })).toBe(false)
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
	const model = { ...parseInstructionFile('<!-- ail 0.1 -->\n# T\n', 'A.md'), added: 1 }
	expect(validate(model)).toBe(true)
})

it('E4: validates the models the resolver returns', () => {
	const plain = parseInstructionFile('<!-- ail 0.1 -->\n# T\n', 'skills/s/references/plain.md')
	const text = '<!-- ail 0.1 -->\n# T\n\n## A\n<!-- ail depends: gone.md, plain.md#x, plain.md, #nope, ok.md -->\n'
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
		const text = /^---|<!-- ail \d/.test(example.text) ? example.text : `<!-- ail 0.1 -->\n${example.text}`
		expect(validate(parseInstructionFile(text, 'skills/s/SKILL.md')), JSON.stringify(validate.errors)).toBe(true)
	}
})

it('E6: validates a model with reference edges, resolved or not', () => {
	const model = parseInstructionFile('<!-- ail 0.1; depends: ref:a#x, ref:b, ref:c#123 -->\n# T\n', 'A.md')!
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
		'<!-- ail 0.1 -->\n## A\n<!-- c -->\n### R\n<!-- c -->\n## B\n<!-- ail depends: #r -->\n### R\n<!-- c -->\n',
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

it('E9: the schema describes an entry, its id and its edges as an addition, and a model without entries stays valid', () => {
	const properties = instructionModelSchema.properties as Record<string, unknown>
	expect(properties).toHaveProperty('entries')
	expect(instructionModelSchema.required).not.toContain('entries')
	const model = parseInstructionFile(fixtures.entriesFile, 'SKILL.md')!
	expect(model.entries?.map((entry) => entry.idPath)).toEqual(['title/use-cases/UC7.1', 'title/use-cases/UC7.2'])
	expect(model.edges.map((edge) => edge.entry)).toEqual([0, 0])
	expect(validate(model), JSON.stringify(validate.errors)).toBe(true)
	const resolved = resolveInstructionEdges(model)
	expect(resolved.edges.map((edge) => edge.status)).toEqual(['resolved', 'unresolved'])
	expect(validate(resolved), JSON.stringify(validate.errors)).toBe(true)
	const { entries: _entries, ...older } = model
	expect(validate(older), JSON.stringify(validate.errors)).toBe(true)
	expect(validate({ ...model, entries: [{ kind: 'paragraph' }] })).toBe(false)
})

it('E10: the schema describes the declarations of short keys and what a use stands for, and a model without them stays valid (instruction-model/imports R18)', () => {
	const properties = instructionModelSchema.properties
	expect(instructionModelSchema.required).not.toContain('declarations')
	const model = parseInstructionFile(
		'<!-- ail 0.1; imports.ctl: a.md; implements.rec: ref:a.b@1; imports.pic: asset:x.png; imports.web: https://x.example#y; depends: ctl#x, web#z, pic -->\n# T\n\nSee [web#z].\n',
		'SKILL.md',
	)!
	const resolved = resolveInstructionEdges(model, () => undefined)
	const described = (one: object, schema: { properties: object }) =>
		Object.keys(one).filter((key) => !(key in schema.properties))
	for (const declaration of resolved.declarations ?? [])
		expect(described(declaration, properties.declarations.items)).toEqual([])
	for (const one of resolved.edges) expect(described(one, properties.edges.items)).toEqual([])
	expect(resolved.mentions).toMatchObject([{ key: 'web', standsFor: 'https://x.example#y', address: 'z' }])
	for (const one of resolved.mentions ?? []) expect(described(one, properties.mentions.items)).toEqual([])
	// The types make each list whole: a new code or reason does not compile until it is here, and then the schema must name it.
	const codes: Record<InstructionProblemCode, true> = {
		'duplicate-id': true,
		'invalid-id': true,
		'extra-id': true,
		'unresolved-edge': true,
		'unresolved-mention': true,
		'hidden-mention': true,
		'reserved-syntax': true,
		'trailing-text': true,
		'unplaced-version': true,
		'unknown-version': true,
		'unplaced-annotation': true,
		'malformed-annotation': true,
		'unreadable-annotation': true,
		'duplicate-short-key': true,
		'invalid-short-key': true,
		'invalid-declaration': true,
		'import-version': true,
		'missing-declared-file': true,
		'repeated-declaration': true,
		'repeated-extends': true,
		'invalid-extends-call': true,
		'unusable-override': true,
		'misplaced-tool-key': true,
		'excluded-region': true,
		'removed-id-key': true,
		'multiple-comments': true,
		'conflicting-annotation': true,
		'state-without-id': true,
		'missing-state': true,
		'joined-state': true,
		'state-in-heading': true,
		'missing-source': true,
		'unrecorded-source': true,
		'broken-seal': true,
		'unsealed-section': true,
		'invalid-qualifiers': true,
		'undeclared-qualifier': true,
		'section-qualifier': true,
	}
	const reasons: Record<InstructionEdgeReason, true> = {
		'missing-section': true,
		ambiguous: true,
		'missing-file': true,
		'missing-reference': true,
		'not-opted-in': true,
		'repeated-declaration': true,
		'invalid-target': true,
		'unusable-short-key': true,
		'invalid-url-address': true,
	}
	const { code, reason } = properties.problems.items.properties
	for (const one of Object.keys(codes)) expect(code.description).toContain(one)
	for (const one of Object.keys(reasons)) expect(properties.edges.items.properties.reason.description).toContain(one)
	expect(reason).toMatchObject({ type: 'string' })
	expect(resolved.declarations).toHaveLength(4)
	for (const one of [model, resolved]) expect(validate(one), JSON.stringify(validate.errors)).toBe(true)
	const { declarations: _declarations, ...older } = model
	expect(validate(older), JSON.stringify(validate.errors)).toBe(true)
	expect(validate({ ...model, declarations: [{ key: 'a' }] })).toBe(false)
})
