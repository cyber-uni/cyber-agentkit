import { describe, expect, it } from 'vitest'
import { checkHistory } from './check-history.js'
import type { DeclaredSection, DeclaredSections } from './declared-sections.js'
import { entry } from './section-fixture.js'

const plugin = (sections: Record<string, DeclaredSection>): DeclaredSections => ({
	plugin: 'plug',
	folder: 'refs',
	sections: new Map(Object.entries(sections)),
})
const base = plugin({ a: { text: 'old\n', history: '' } })

describe('check history', () => {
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
})
