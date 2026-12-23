import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mergeOptInDeclarations } from '../instruction-language/merge-declarations.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { resolveInstructionEdges } from '../instruction-language/resolve-edges.js'
import { givenFront } from '../skill-design/dependency-closure.js'
import { tempFolder } from '../skill-design/skill-design.fixtures.js'
import { resolveReference } from './resolve-reference.js'

/** The model of `guide` composed from an upper and a lower layer, as a run reads it: no path in it names a file. */
function composed(upper: string, lower: string) {
	const layers = ([['repo', upper] as const, ['plugin', lower] as const] as const).map(([tier, text]) => {
		const dir = tempFolder('reference-short-keys-')
		writeFileSync(join(dir, 'guide.md'), text)
		return { tier, dir, ...(tier === 'plugin' ? { plugin: 'a' } : {}) }
	})
	const resolved = resolveReference('guide', layers)
	const model = parseInstructionFile(resolved.content ?? '', 'ref:guide', givenFront(resolved.metadata))
	return { content: resolved.content ?? '', model: model && resolveInstructionEdges(model, () => undefined) }
}
const front = (lines: string, body: string, more = '') => `---\n${more}metadata:\n  ail: "1.0"\n${lines}---\n\n${body}`
const use = (heading: string, target: string) =>
	`## ${heading}\n\n<!-- ail id: ${heading.toLowerCase()}; depends: ${target} -->\n\nText.\n`
const declared = (model: ReturnType<typeof composed>['model']) =>
	Object.fromEntries((model?.declarations ?? []).map((one) => [one.key, `${one.kind} ${one.target}`]))
const stands = (model: ReturnType<typeof composed>['model']) => (model?.edges ?? []).map((edge) => edge.standsFor)
const codes = (model: ReturnType<typeof composed>['model']) => model?.problems.map(({ code }) => code)

describe('short keys of a composed reference (instruction-model/imports R11, R23, R24)', () => {
	it('E16: takes the top declaration of a key two layers declare in front matter, for a use in either layer (R11)', () => {
		const { model } = composed(
			front('  ail.imports.docs: https://example.com/new\n  ail.imports.mine: ref:mine\n', use('Mine', 'docs#a')),
			front('  ail.imports.docs: https://example.com/old\n  ail.imports.theirs: ref:theirs\n', use('Base', 'docs#b')),
		)
		expect(declared(model)).toEqual({
			docs: 'import https://example.com/new',
			mine: 'import ref:mine',
			theirs: 'import ref:theirs',
		})
		expect(model?.edges.map(({ standsFor, address }) => [standsFor, address]).sort()).toEqual([
			['https://example.com/new', 'a'],
			['https://example.com/new', 'b'],
		])
		expect(codes(model)).toEqual([])
	})

	it('E16: does so when one layer imports the key and the other implements it (R11)', () => {
		for (const [upper, lower, wins] of [
			['implements', 'imports', 'implements ref:new'],
			['imports', 'implements', 'import ref:new'],
		] as const) {
			const { model } = composed(
				front(`  ail.${upper}.rec: ref:new\n`, use('Mine', 'rec')),
				front(`  ail.${lower}.rec: ref:old\n`, use('Base', 'rec')),
			)
			expect(declared(model)).toEqual({ rec: wins })
			expect(codes(model)).toEqual([])
		}
	})

	it('E16: leaves two declarations of one layer a second declaration (R4, R11)', () => {
		const { model } = composed(
			front('  ail.imports.rec: ref:one\n  ail.implements.rec: ref:two\n', use('Mine', 'rec')),
			front('  ail.imports.rec: ref:old\n', use('Base', 'rec')),
		)
		expect(codes(model)).toEqual(['duplicate-short-key'])
		expect(declared(model)).toEqual({ rec: 'import ref:one' })
	})

	it('E17: gives one set for the comment form, whether the upper text replaces the lower one or joins it (R11)', () => {
		const upper = `<!-- ail 1.0; implements.docs: ref:new; imports.mine: ref:mine -->\n\n${use('Mine', 'docs')}`
		const lower = `<!-- ail 1.0; imports.docs: ref:old; depends: docs; imports.theirs: ref:theirs -->\n\n${use('Base', 'theirs')}`
		for (const merge of ['', '---\nmerge: combine\n---\n\n']) {
			const { model } = composed(`${merge}${upper}`, lower)
			expect(declared(model), merge).toEqual({
				docs: 'implements ref:new',
				mine: 'import ref:mine',
				theirs: 'import ref:theirs',
			})
			expect(codes(model), merge).toEqual([])
			expect(stands(model)).toContain('ref:new')
			expect(stands(model)).not.toContain('ref:old')
		}
	})

	it('E29: takes the first of two declarations of a key one layer writes in its comment (R4, R11)', () => {
		const lower = `<!-- ail 1.0; imports.docs: ref:first; implements.docs: ref:second -->\n\n${use('Base', 'docs')}`
		const { model } = composed(front('  ail.imports.mine: ref:mine\n', use('Mine', 'mine')), lower)
		expect(declared(model)).toEqual({ docs: 'import ref:first', mine: 'import ref:mine' })
	})

	it('E30: keeps the declarations of a lower comment under a layer that patches it, and none under one that replaces it (R28)', () => {
		const lower = `<!-- ail 1.0; imports.docs: ref:old; imports.theirs: ref:theirs -->\n\n${use('Base', 'theirs')}`
		const upper = `<!-- ail 1.0; imports.docs: ref:new -->\n\n${use('Mine', 'docs')}`
		const merged = (merge: string) => declared(composed(`---\nmerge: ${merge}\n---\n\n${upper}`, lower).model)
		expect(merged('patch')).toEqual({ docs: 'import ref:new', theirs: 'import ref:theirs' })
		expect(merged('replace')).toEqual({ docs: 'import ref:new' })
	})

	it('E18: takes the declarations of a comment-form layer when another layer opts in by front matter (R11)', () => {
		const comment = (target: string) => `<!-- ail 1.0; imports.docs: ${target} -->\n\n${use('Own', 'docs')}`
		const opted = (target: string) => front(`  ail.imports.docs: ${target}\n`, use('Other', 'docs'))
		expect(declared(composed(comment('ref:new'), opted('ref:old')).model)).toEqual({ docs: 'import ref:new' })
		expect(declared(composed(opted('ref:new'), comment('ref:old')).model)).toEqual({ docs: 'import ref:new' })
	})

	it('E19: leaves a text whose layers declare nothing as it was (R11)', () => {
		const { content } = composed(
			'<!-- ail 1.0 -->\n\nMine.\n\n## A\n\nText.\n',
			'<!-- ail 1.0;  depends: a.md -->\n\nBase.\n',
		)
		expect(content).toBe('Mine.\n\n<!-- ail 1.0 -->\n\n## A\n\nText.\n')
		// Prose may hold the words; only a declaration changes the comment that opts in.
		const below = ['<!--ail 1.0;depends: a.md-->', 'We like ES imports. Yes.']
		const above = ['<!-- ail 1.0;', 'depends: b.md -->']
		for (const joined of [true, false]) expect(mergeOptInDeclarations(below, above, joined)).toEqual({ below, above })
	})

	it('E17: keeps the key of the layer below when the upper one has a space in its name, which is another, invalid name (R3, R11)', () => {
		const joined = (above: string) =>
			mergeOptInDeclarations(['<!-- ail 1.0; imports.x: ref:low -->'], [`<!-- ail 1.0; ${above} -->`], true).below
		expect(joined('imports. x: ref:up')).toEqual(['<!-- ail 1.0; imports.x: ref:low; imports. x: ref:up -->'])
		expect(joined('imports.x : ref:up')).toEqual(['<!-- ail 1.0; imports.x : ref:up -->'])
	})

	it('E20: gives a path no file, and lets an upper layer redirect the key to a reference (R23)', () => {
		const lower = front('  ail.imports.ctl: controller.md\n', use('Base', 'ctl#setup'))
		const path = composed(use('Mine', 'ref:x'), lower).model
		expect(path?.edges.find((edge) => edge.key === 'ctl')).toMatchObject({ status: 'unresolved' })
		const redirected = composed(front('  ail.imports.ctl: ref:controller\n', use('Mine', 'ref:x')), lower).model
		expect(redirected?.edges.find((edge) => edge.key === 'ctl')).toMatchObject({
			reference: 'controller',
			id: 'setup',
			standsFor: 'ref:controller#setup',
		})
	})

	it('E21: reads one layer by itself with only its own keys (R24)', () => {
		const text = front('  ail.imports.mine: ref:mine\n', use('Mine', 'theirs'))
		const model = parseInstructionFile(text, 'guide.md')
		expect(model && resolveInstructionEdges(model, () => undefined).edges[0]).toMatchObject({
			target: 'theirs',
			status: 'unresolved',
			reason: 'missing-file',
		})
	})
})
