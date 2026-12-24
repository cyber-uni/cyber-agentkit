import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import { findInstructionSection } from './find-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { findStatementState } from './statement-records.js'
import { traceInstructionId } from './trace-instruction-id.js'

const head = '<!-- ail 1.0 -->\n\n# Repo\n\n'
const claim = (heading: string, name: string) => `## ${heading}\n\n<!-- ail plugin: ${name} -->\n\nTheirs.\n\n`
const own = '## Releases\n\n(approved)\n\nOurs.\n\n'
const uses = '## Uses\n\n<!-- ail depends: #releases -->\n\nSee [#releases] and [#plug:releases].\n'

const names = (text: string, address: string) => {
	const found = findInstructionSection(text, 'AGENTS.md', address)
	return found.status === 'found' ? found.idPath : found.status
}

describe.each([
	['under another heading', 'Shipping'],
	['under the same heading', 'Releases'],
])("the owner's section and a plugin's claim %s (D10 Q1 O3)", (_, heading) => {
	for (const [order, text] of [
		['the claim first', `${head}${claim(heading, 'plug:releases')}${own}${uses}`],
		['the claim last', `${head}${own}${claim(heading, 'plug:releases')}${uses}`],
	] as const) {
		it(`takes a bare name as the owner's section, ${order}`, () => {
			expect(names(text, 'releases')).toBe('repo/releases')
			expect(names(text, 'plug:releases')).toBe('plug:releases')
			expect(findStatementState(text, 'AGENTS.md', 'releases')).toMatchObject({ idPath: 'repo/releases' })
			expect(traceInstructionId(text, 'AGENTS.md', 'releases')).toMatchObject({ status: 'found' })
		})

		it(`resolves a depends and a mention, ${order}`, () => {
			expect(checkInstructionFile(text, 'AGENTS.md')).toMatchObject({ failing: [] })
		})

		it(`resolves an address, a group, and a short key from another file, ${order}`, () => {
			const from =
				'<!-- ail 1.0; imports.agents: AGENTS.md -->\n\n# Notes\n\n<!-- ail depends: AGENTS.md#releases, AGENTS.md#{releases, plug:releases}, agents#releases -->\n\nSee [AGENTS.md#releases] and [agents#releases].\n'
			const lookup = () => ({ model: parseInstructionFile(text, 'AGENTS.md') })
			expect(checkInstructionFile(from, 'notes.md', lookup)).toMatchObject({ failing: [] })
		})
	}
})

describe('a bare name that stays ambiguous (D9, D10)', () => {
	it('is claimed by two plugins and by no section of the owner', () => {
		const text = `${head}${claim('One', 'a:releases')}${claim('Two', 'b:releases')}`
		expect(names(text, 'releases')).toBe('ambiguous')
	})

	it("names two sections of the owner's own under different parents", () => {
		const text = `${head}## A\n\n### Releases\n\nx\n\n## B\n\n### Releases\n\ny\n`
		expect(names(text, 'releases')).toBe('ambiguous')
	})

	it("names the owner's top section and a nested one", () => {
		const text = `${head}${own}## A\n\n### Releases\n\ny\n`
		expect(names(text, 'releases')).toBe('ambiguous')
	})

	it("names a nested section of the owner's and a plugin's claim", () => {
		const text = `${head}## A\n\n### Releases\n\ny\n\n${claim('Shipping', 'plug:releases')}`
		expect(names(text, 'releases')).toBe('ambiguous')
	})

	it('has no title to leave out when the file has two level-1 headings', () => {
		const text = `${head}${own}${claim('Shipping', 'plug:releases')}# Other\n\nz\n`
		expect(names(text, 'releases')).toBe('ambiguous')
	})
})
