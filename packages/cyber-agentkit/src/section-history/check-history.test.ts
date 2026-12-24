import { describe, expect, it } from 'vitest'
import { checkHistory, wordingOf } from './check-history.js'
import type { DeclaredSection, DeclaredSections } from './declared-sections.js'
import { entry } from './section-fixture.js'

const plugin = (sections: Record<string, DeclaredSection>): DeclaredSections => ({
	plugin: 'plug',
	folder: 'refs',
	sections: new Map(Object.entries(sections)),
	lostMarkers: [],
	malformed: [],
	invalidIds: [],
	invalidDestinations: [],
})
const base = plugin({ a: { text: 'old\n', history: '' } })

describe('check history', () => {
	it('E14: fails each malformed section of the current tree, apart from history failures; a malformed baseline section does not fail', () => {
		const now = {
			...plugin({ a: { text: 'x\n', history: '' }, b: { text: '# B\n<!-- ail plugin: plug:b -->\n', history: '' } }),
			malformed: [
				{ id: 'a', rule: 'no-heading' as const },
				{ id: 'b', rule: 'id-comment' as const },
			],
		}
		const failing = checkHistory(now, plugin({})).failing
		expect(failing).toMatchObject([
			{ key: 'plug:a', code: 'section-body-malformed', message: expect.stringMatching(/heading line/) },
			{ key: 'plug:b', code: 'section-body-malformed', message: expect.stringMatching(/own claim/) },
		])
		expect(checkHistory(plugin({ a: { text: 'x\n', history: '' } }), now).failing).toEqual([])
	})
	it('E1: passes a changed section whose newest entry is its wording at the baseline', () => {
		const now = plugin({ a: { text: 'new\n', history: entry('old') } })
		expect(checkHistory(now, base)).toEqual({ changed: ['plug:a'], failing: [] })
	})
	it('E2: fails a changed section with no new entry, naming its key', () => {
		const now = plugin({ a: { text: 'new\n', history: '' } })
		expect(checkHistory(now, base).failing).toMatchObject([{ key: 'plug:a', code: 'history-entry-missing' }])
		const kept = plugin({ a: { text: 'old\n', history: entry('older') } })
		const moved = plugin({ a: { text: 'new\n', history: entry('older') } })
		expect(checkHistory(moved, kept).failing).toMatchObject([{ code: 'history-entry-missing' }])
	})
	it('E3: fails a new entry holding other text', () => {
		const now = plugin({ a: { text: 'new\n', history: entry('something else') } })
		expect(checkHistory(now, base).failing).toMatchObject([{ key: 'plug:a', code: 'history-entry-differs' }])
	})
	it('E4: passes when nothing changed', () => {
		expect(checkHistory(base, base)).toEqual({ changed: [], failing: [] })
	})
	it('E5: requires nothing for a new section', () => {
		const now = plugin({ a: { text: 'old\n', history: '' }, fresh: { text: 'x', history: '' } })
		expect(checkHistory(now, base)).toEqual({ changed: [], failing: [] })
	})
	it('E6: requires nothing for a removed section', () => {
		expect(checkHistory(plugin({}), base)).toEqual({ changed: [], failing: [] })
	})
	it('E8: requires nothing for a renamed id', () => {
		const now = plugin({ renamed: { text: 'old\n', history: '' } })
		expect(checkHistory(now, base)).toEqual({ changed: [], failing: [] })
	})
	it('E7: ignores trailing whitespace', () => {
		expect(checkHistory(plugin({ a: { text: 'old\n\n\n', history: '' } }), base).changed).toEqual([])
	})
	it('E9: passes a changed section whose newest entry equals the baseline wording even when it predates the baseline', () => {
		const older = plugin({ a: { text: 'old\n', history: entry('older') } })
		const now = plugin({ a: { text: 'new\n', history: entry('older') } })
		expect(checkHistory(now, older).failing).toMatchObject([{ code: 'history-entry-missing' }])
		const predated = plugin({ a: { text: 'old\n', history: entry('old') } })
		expect(checkHistory(plugin({ a: { text: 'new\n', history: entry('old') } }), predated)).toEqual({
			changed: ['plug:a'],
			failing: [],
		})
	})
	it('E10: the wording drops leading blank lines and trailing whitespace', () => {
		expect(wordingOf('\n  \n## A\nold\n\n')).toBe('## A\nold')
		expect(checkHistory(plugin({ a: { text: '\n\nold', history: '' } }), base).changed).toEqual([])
	})
	it('E11: reports a history beside a file that lost its marker, apart from a missing entry', () => {
		const now = { ...plugin({}), lostMarkers: ['a'] }
		expect(checkHistory(now, base)).toEqual({
			changed: [],
			failing: [expect.objectContaining({ key: 'plug:a', code: 'section-marker-lost' })],
		})
	})
	it('E12: hints at an entry that does not parse', () => {
		const now = plugin({ a: { text: 'new\n', history: '## Superseded 2026-01-01 — why\n\nno fence\n' } })
		expect(checkHistory(now, base).failing[0]?.message).toMatch(/does not parse.*line 1/)
	})
	it('E13: the same inputs give the same verdicts and text', () => {
		const now = plugin({ a: { text: 'new\n', history: entry('something else') }, b: { text: 'x', history: '' } })
		expect(JSON.stringify(checkHistory(now, base))).toBe(JSON.stringify(checkHistory(now, base)))
	})
	it('E15: a marked file with an invalid id path fails section-id-invalid, told apart from history failures (R39)', () => {
		const now = { ...plugin({}), invalidIds: ['my notes'] }
		expect(checkHistory(now, base)).toEqual({
			changed: [],
			failing: [expect.objectContaining({ key: 'plug:my notes', code: 'section-id-invalid' })],
		})
	})
	it('E16: compares the wording of the newest entry, and says when an entry below it matches (R25, R26)', () => {
		const baseline = plugin({ a: { text: 'old\n', history: '' } })
		const spaced = plugin({ a: { text: 'new\n', history: entry('old   ') } })
		expect(checkHistory(spaced, baseline).failing).toEqual([])
		const below = plugin({ a: { text: 'new\n', history: `${entry('other')}\n${entry('old')}` } })
		const failing = checkHistory(below, baseline).failing
		expect(failing).toMatchObject([
			{ code: 'history-entry-differs', message: expect.stringMatching(/below the newest/) },
		])
	})
	it('E17: a section whose destination is neither global nor repository fails section-destination-invalid (R42)', () => {
		const now = { ...plugin({}), invalidDestinations: [{ id: 'a', value: 'elsewhere' }] }
		expect(checkHistory(now, base)).toEqual({
			changed: [],
			failing: [expect.objectContaining({ key: 'plug:a', code: 'section-destination-invalid' })],
		})
		expect(checkHistory(now, base).failing[0]?.message).toMatch(/"elsewhere"/)
		expect(checkHistory(plugin({}), { ...base, invalidDestinations: [{ id: 'a', value: 'x' }] }).failing).toEqual([])
	})
})
