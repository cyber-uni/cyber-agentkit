import { describe, expect, it, vi } from 'vitest'
import type { DeclaredSection, DeclaredSections } from '../section-history/declared-sections.js'
import { entry } from '../section-history/section-fixture.js'
import { adoptSections } from './adopt-sections.js'

// A writer that puts the id before a blank line, as adopt once did, pushing the annotation after it out of the run.
vi.mock('../instruction-language/heading-annotation-run.js', async (original) => ({
	...(await original<typeof import('../instruction-language/heading-annotation-run.js')>()),
	withHeadingComment: (lines: readonly string[], from: number, comment: string) => [
		...lines.slice(0, from),
		'',
		comment,
		'',
		'Unread.',
		'',
		...lines.slice(from),
	],
}))

const OLD = 'Run the tests first. Keep commits small. Never push red.'
const NEW = 'Run the tests first. Keep commits tiny. Never push red.'
const plugins: DeclaredSections[] = [
	{
		plugin: 'plug',
		folder: 'refs',
		sections: new Map<string, DeclaredSection>([
			['s', { text: `# Commits\n${NEW}\n`, history: entry(`## Commits\n${OLD}`), meta: {} } as DeclaredSection],
		]),
		lostMarkers: [],
		malformed: [],
		invalidIds: [],
		invalidDestinations: [],
	},
]

describe('adopt sections', () => {
	it('E13: a write that would leave an annotation of the file unread is refused, and nothing is written', () => {
		const done = adoptSections({
			text: `# Project\n\n## Commits\n<!-- ail owner: me -->\n${OLD}\n`,
			path: 'AGENTS.md',
			plugins,
		})
		expect(done).toMatchObject({ status: 'refused', code: 'not-accepted' })
	})
})
