import { describe, expect, it } from 'vitest'
import { carryEntries, type ExpectedEntry, type ExpectedFile, mergeEntries } from './expected-result.js'
import { entriesForModel, modelEntry, sameModel } from './model-entries.js'
import type { TestResult } from './test-result.js'

const hashes = (version: string) => ({ case: 'sha256:case', scope: `sha256:${version}` })
const entry = (actualModel: string, version = 'v1', more: Partial<ExpectedEntry> = {}): ExpectedEntry => ({
	scope: 'root',
	status: 'pass',
	passed: 3,
	ran: 3,
	model: 'mid',
	actualModel,
	at: '2027-01-01T00:00:00.000Z',
	hashes: hashes(version),
	...more,
})
const file = (entries: Record<string, ExpectedEntry>, otherModels?: ExpectedFile['otherModels']): ExpectedFile => ({
	version: 2,
	skill: 'release-notes',
	at: '2027-01-01T00:00:00.000Z',
	model: 'mid',
	verification: 'run',
	runs: 3,
	threshold: 2,
	baseline: 'without the skill',
	criteria: [],
	entries,
	...(otherModels ? { otherModels } : {}),
})
const ran = (actualModel: string, version = 'v1', passed = 3): TestResult =>
	({
		skill: 'release-notes',
		at: '2027-01-02T00:00:00.000Z',
		model: 'mid',
		actualModel,
		verification: 'run',
		runs: 3,
		threshold: 2,
		baseline: 'without the skill',
		criteria: [],
		trigger: [],
		notRun: [],
		cases: [{ case: 'a', status: passed >= 2 ? 'pass' : 'fail', passed, ran: 3 }],
		inputs: { cases: { a: 'sha256:case' }, scopes: { root: `sha256:${version}` }, scopeOf: { a: 'root' } },
	}) as unknown as TestResult
const evalSet = { cases: [{ id: 'a', kind: 'outcome' as const, scope: 'root', criteria: [] }] }

describe('sameModel (#575)', () => {
	it.each([
		['the same ID under two names', { model: 'mid', actualModel: 's5' }, { model: 'sonnet', actualModel: 's5' }, true],
		['two IDs behind one alias', { model: 'mid', actualModel: 's5' }, { model: 'mid', actualModel: 's6' }, false],
		['one alias, with one ID known', { model: 'mid' }, { model: 'mid', actualModel: 's5' }, true],
		["a name that is the other's ID", { model: 's5' }, { model: 'mid', actualModel: 's5' }, true],
		['two names with no ID', { model: 'mid' }, { model: 'small' }, false],
		['a record that names no model', {}, { model: 'mid', actualModel: 's5' }, true],
		['one tier on two harnesses', { model: 'mid', harness: 'codex' }, { model: 'mid', harness: 'claude-code' }, false],
	])('%s', (_name, a, b, same) => {
		expect(sameModel(a, b)).toBe(same)
		expect(sameModel(b, a)).toBe(same)
	})
})

describe('mergeEntries over models', () => {
	const now = file({ a: entry('sonnet-5') })

	it('keeps a current entry and adds the one of another model beside it, changing nothing else said of the file', () => {
		const { file: merged, written, replaced } = mergeEntries(now, ran('haiku-5'), ['a'], evalSet, 'when-stale')
		expect(merged.entries['a']).toEqual(now.entries['a'])
		expect(merged.otherModels?.['a']).toMatchObject([{ actualModel: 'haiku-5' }])
		expect(merged).toMatchObject({ model: 'mid', at: '2027-01-02T00:00:00.000Z' })
		expect({ written, replaced }).toEqual({ written: ['a'], replaced: [] })
	})

	it('leads with the new entry when it was accepted, or when the one it displaces is stale', () => {
		for (const merged of [
			mergeEntries(now, ran('haiku-5'), ['a'], evalSet).file,
			mergeEntries(now, ran('haiku-5', 'v2'), ['a'], evalSet, 'when-stale').file,
		]) {
			expect(merged.entries['a']).toMatchObject({ actualModel: 'haiku-5' })
			expect(merged.otherModels?.['a']).toEqual([now.entries['a']])
		}
	})

	it("replaces only its own model's entry", () => {
		const both = file({ a: entry('sonnet-5') }, { a: [entry('haiku-5')] })
		const { file: merged, replaced } = mergeEntries(both, ran('haiku-5', 'v1', 2), ['a'], evalSet, 'when-stale')
		expect(merged.otherModels?.['a']).toMatchObject([{ actualModel: 'haiku-5', passed: 2 }])
		expect(merged.otherModels?.['a']).toHaveLength(1)
		expect(replaced).toEqual(['a'])
		expect(mergeEntries(both, ran('sonnet-5'), ['a'], evalSet).file.otherModels).toEqual(both.otherModels)
	})

	it('drops the entries of every model with a case the evals no longer hold', () => {
		const both = file({ a: entry('sonnet-5'), gone: entry('sonnet-5') }, { gone: [entry('haiku-5')] })
		expect(mergeEntries(both, ran('sonnet-5'), ['a'], evalSet).file).not.toHaveProperty('otherModels')
	})
})

describe('reading a file by model', () => {
	it('reads a file from before, which holds one entry per case, as the entry of the model it names', () => {
		const old = file({ a: entry('sonnet-5') })
		expect(entriesForModel(old, () => ({ model: 'small', actualModel: 'haiku-5' }))).toBe(old)
		expect(modelEntry(old, 'a', { model: 'mid', actualModel: 'sonnet-5' })).toBe(old.entries['a'])
		expect(modelEntry(old, 'a', { model: 'small', actualModel: 'haiku-5' })).toBeUndefined()
	})

	it("reads each case from its model's entry, and from the leading one when it has none", () => {
		const both = file({ a: entry('sonnet-5'), b: entry('sonnet-5') }, { a: [entry('haiku-5')] })
		const read = entriesForModel(both, () => ({ model: 'small', actualModel: 'haiku-5' }))
		expect(read.entries['a']).toMatchObject({ actualModel: 'haiku-5' })
		expect(read.entries['b']).toMatchObject({ actualModel: 'sonnet-5' })
	})
})

describe('carryEntries over models', () => {
	it('carries the entry of another model only when it was recorded against the same inputs', () => {
		const both = file({ a: entry('sonnet-5') }, { a: [entry('haiku-5'), entry('opus-5', 'v0')] })
		const inputs = { cases: { a: 'sha256:case' }, scopes: { root: 'sha256:v2' }, scopeOf: { a: 'root' } }
		const carried = carryEntries(both, ['a'], inputs as never, { reason: 'wording', at: '2027-01-03T00:00:00.000Z' })
		expect(carried.file.entries['a']?.hashes?.scope).toBe('sha256:v2')
		expect(carried.file.otherModels?.['a']?.map((item) => [item.actualModel, item.hashes?.scope])).toEqual([
			['haiku-5', 'sha256:v2'],
			['opus-5', 'sha256:v0'],
		])
	})
})
