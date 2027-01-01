import { describe, expect, it, vi } from 'vitest'
import {
	applyContribution,
	composedSections,
	emptyComposed,
	hasBody,
	headingPaths,
	type MergeOperation,
	parseDocument,
	parseSections,
	readHeading,
	readMergeOperation,
	renderComposed,
	stripMergeMarkers,
} from './reference-document.js'

function compose(...documents: [string, Exclude<MergeOperation, 'remove'>][]) {
	const warn = vi.fn()
	let composed = emptyComposed()
	for (const [index, [body, operation]] of documents.entries()) {
		composed = applyContribution(composed, body, operation, `doc${index}`, warn)
	}
	return { output: renderComposed(composed), composed, warn }
}

describe('parseDocument', () => {
	it('reads frontmatter that parses to nothing as no metadata', () => {
		const warn = vi.fn()

		expect(parseDocument('---\n\n---\nbody\n', warn)).toEqual({ metadata: {}, body: 'body\n' })
		expect(warn).not.toHaveBeenCalled()
	})

	it.each([
		['a list', '---\n- a\n- b\n---\nbody\n'],
		['invalid YAML', '---\nfoo: [unclosed\n---\nbody\n'],
	])('R105: drops frontmatter that is %s, with a warning', (_, raw) => {
		const warn = vi.fn()

		expect(parseDocument(raw, warn)).toEqual({ metadata: {}, body: 'body\n' })
		expect(warn).toHaveBeenCalledWith('frontmatter-invalid', 'frontmatter is not a YAML mapping; it is ignored')
	})

	it('reads a document with no frontmatter as all body', () => {
		expect(parseDocument('## A\n', vi.fn())).toEqual({ metadata: {}, body: '## A\n' })
	})
})

describe('readMergeOperation', () => {
	it('reads none when merge is not written, and an unknown value as patch with a warning', () => {
		const warn = vi.fn()

		expect(readMergeOperation({}, warn)).toBeUndefined()
		expect(readMergeOperation({ merge: 'combine' }, warn)).toBe('combine')
		expect(readMergeOperation({ merge: 'interleave' }, warn)).toBe('patch')
		expect(warn).toHaveBeenCalledWith('merge-unknown', 'unknown merge "interleave"; read as patch')
	})
})

describe('hasBody and stripMergeMarkers', () => {
	it('reads a body of blank lines and markers as no body', () => {
		expect(hasBody('\n<!-- merge: remove -->\n\n')).toBe(false)
		expect(hasBody('text\n')).toBe(true)
	})

	it('keeps a marker inside a code fence', () => {
		expect(stripMergeMarkers('```\n<!-- merge: patch -->\n```\n<!-- merge: patch -->\n')).toBe(
			'```\n<!-- merge: patch -->\n```\n',
		)
	})
})

describe('parseSections', () => {
	it('reads depth from the document’s own top heading level', () => {
		const tree = parseSections('## A\n\n### B\n', vi.fn())

		expect(tree.top).toBe(2)
		expect(tree.children[0]).toMatchObject({ title: 'A', depth: 0 })
		expect(tree.children[0]?.children[0]).toMatchObject({ title: 'B', depth: 1 })
	})

	it('treats a heading with no title text as an empty title', () => {
		expect(parseSections('##\n\nbody\n', vi.fn()).children[0]?.title).toBe('')
	})

	it('reads a patch marker, and an unknown one as patch with a warning', () => {
		const warn = vi.fn()

		const tree = parseSections('## A\n<!-- merge: patch -->\n\n## B\n<!-- merge: bogus -->\n', warn)

		expect(tree.children.map(({ marker }) => marker)).toEqual(['patch', 'patch'])
		expect(warn).toHaveBeenCalledWith('marker-unknown', 'unknown merge "bogus" on "B"; read as patch')
	})

	it('tracks a tilde fence the same as a backtick fence', () => {
		const tree = parseSections('~~~\n## not a heading\n~~~\n\n## Real\n\nbody\n', vi.fn())

		expect(tree.children.map(({ title }) => title)).toEqual(['Real'])
	})
	it("R181, R183: keeps another tool's comment after a blank line, with no annotation after it, as text with the lines as written", () => {
		const section = parseSections('## A\n\n<!-- toc: false -->\n\nbody\n', vi.fn()).children[0]

		expect(section).toMatchObject({ notes: 0, pre: [], text: ['', '<!-- toc: false -->', '', 'body', ''] })
	})

	it('R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it', () => {
		const section = parseSections(
			'## A\n<!-- ail id: a -->\n<!-- one\ntwo -->\n<!-- ail desc:\n  x -->\nbody\n',
			vi.fn(),
		).children[0]

		expect(section).toMatchObject({
			notes: 2,
			pre: [],
			post: ['<!-- one', 'two -->'],
			text: ['<!-- ail id: a -->', '<!-- ail desc:\n  x -->', 'body', ''],
		})
	})

	it('R171, R182: reads a comment with text after it in the run as the parser does, and the run after it', () => {
		const section = parseSections(
			'## A\n<!-- ail id: a --> note\n<!-- one --> tail\n<!-- ail desc: x -->\nbody\n',
			vi.fn(),
		).children[0]

		expect(section).toMatchObject({
			notes: 2,
			post: ['<!-- one --> tail'],
			text: ['<!-- ail id: a --> note', '<!-- ail desc: x -->', 'body', ''],
		})
	})

	it('R172, R186: reads the first merge marker as the marker; a second one applies to nothing and is dropped, the run after it text', () => {
		const section = parseSections(
			'## A\n<!-- merge: patch -->\n<!-- ail id: a -->\n<!-- merge: remove -->\n<!-- ail desc: x -->\nbody\n',
			vi.fn(),
		).children[0]

		expect(section).toMatchObject({
			marker: 'patch',
			notes: 1,
			text: ['<!-- ail id: a -->', '<!-- ail desc: x -->', 'body', ''],
		})
	})

	it('R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it', () => {
		const read = (body: string) => parseSections(body, vi.fn()).children[0]
		const tight = read('## A\n<!-- ail id: a -->\nBody.\n')
		const spaced = read('## A\n\n\n<!-- ail id: a -->\n\n\nBody.\n')

		expect(tight).toMatchObject({ notes: 1, gap: false })
		expect(spaced).toMatchObject({ notes: 1, gap: true })
		expect(spaced?.text.filter((line) => line.trim())).toEqual(tight?.text.filter((line) => line.trim()))
		expect(read('## A\n<!-- ail id: a -->\n<!-- merge: patch -->\nBody.\n')).toMatchObject({
			marker: 'patch',
			gap: false,
		})
		// a blank line between two comments does not end the run (#743), so only the one after its last comment counts
		expect(read('## A\n<!-- ail id: a -->\n\n<!-- merge: patch -->\nBody.\n')).toMatchObject({
			marker: 'patch',
			gap: false,
		})
		expect(read('## A\n<!-- ail id: a -->\n\n<!-- merge: patch -->\n\nBody.\n')).toMatchObject({
			marker: 'patch',
			gap: true,
		})
		// a run with no text after it, and a section with no run, record no spacing
		expect(read('## A\n<!-- ail id: a -->\n\n\n## B\n')?.gap).toBeUndefined()
		expect(read('## A\nBody.\n')?.gap).toBeUndefined()
	})

	it('R171: stops reading the run of a heading at its end, so a comment further down is read as text', () => {
		const section = parseSections('## A\n<!-- ail id: a -->\nbody\n<!-- ail desc: x -->\n', vi.fn()).children[0]

		expect(section).toMatchObject({ notes: 1, text: ['<!-- ail id: a -->', 'body', '<!-- ail desc: x -->', ''] })
	})
})

describe('applyContribution', () => {
	it('renders a section with no text as its heading alone', () => {
		expect(compose(['## Empty\n', 'patch']).output).toBe('## Empty\n')
	})

	it('renders a section at the level of the document below, keeping skipped levels', () => {
		const { output } = compose(['## A\n\na\n', 'patch'], ['# A\n\n### Deep\n\ndeep\n', 'patch'])

		expect(output).toBe('## A\n\na\n\n#### Deep\n\ndeep\n')
	})

	it('replaces a matched subsection whole under patch, and keeps the ones it does not name', () => {
		const below = '## A\n\n### B\n\nold b\n\n#### C\n\nold c\n\n### D\n\nd\n'

		expect(compose([below, 'patch'], ['## A\n\n### B\n\nnew b\n', 'patch']).output).toBe(
			'## A\n\n### B\n\nnew b\n\n### D\n\nd\n',
		)
	})

	it('keeps the text of a section a patch only passes through to reach a deeper one, at any depth (R6)', () => {
		const below = '# Guide\n\nguide\n\n## Area\n\narea\n\n### Voice\n\nvoice\n\n#### Tone\n\ntone\n\n### Pace\n\npace\n'

		expect(compose([below, 'patch'], ['# Guide\n\n## Area\n\n### Voice\n\nmine\n', 'patch']).output).toBe(
			'# Guide\n\nguide\n\n## Area\n\narea\n\n### Voice\n\nmine\n\n### Pace\n\npace\n',
		)
		expect(compose([below, 'patch'], ['# Guide\n\n## Area\n\n### Voice\n\n#### Tone\n\nmine\n', 'patch']).output).toBe(
			'# Guide\n\nguide\n\n## Area\n\narea\n\n### Voice\n\nvoice\n\n#### Tone\n\nmine\n\n### Pace\n\npace\n',
		)
	})

	it('keeps the text and subsections of a nested section a patch repeats with nothing under it, at any depth (R6)', () => {
		const below = '# Guide\n\nguide\n\n## Area\n\narea\n\n### Voice\n\nvoice\n\n#### Tone\n\ntone\n'

		expect(compose([below, 'patch'], ['# Guide\n\n## Area\n', 'patch']).output).toBe(below)
		expect(compose([below, 'patch'], ['# Guide\n\n## Area\n\n### Voice\n', 'patch']).output).toBe(below)
	})

	it('applies a marker on a section a patch reaches through a parent, and warns only when nothing below matches it', () => {
		const below = '# Guide\n\n## Area\n\narea\n\n### Voice\n\nvoice\n\n#### Tone\n\ntone\n'
		const marked = (title: string, marker: string) =>
			`# Guide\n\n## Area\n\n### ${title}\n<!-- merge: ${marker} -->\n\nmine\n`

		const replaced = compose([below, 'patch'], [marked('Voice', 'replace'), 'patch'])
		const combined = compose([below, 'patch'], [marked('Voice', 'combine'), 'patch'])
		const added = compose([below, 'patch'], [marked('Other', 'replace'), 'patch'])

		expect(replaced.output).toBe('# Guide\n\n## Area\n\narea\n\n### Voice\n\nmine\n')
		expect(replaced.warn).not.toHaveBeenCalled()
		expect(combined.output).toContain('### Voice\n\nvoice\n\nmine\n\n#### Tone\n\ntone\n')
		expect(combined.warn).not.toHaveBeenCalled()
		expect(added.output).toBe(
			'# Guide\n\n## Area\n\narea\n\n### Voice\n\nvoice\n\n#### Tone\n\ntone\n\n### Other\n\nmine\n',
		)
		expect(added.warn).toHaveBeenCalledWith(
			'marker-unmatched',
			'"<!-- merge: replace -->" on "Guide > Area > Other" matches no section below',
		)
	})

	it('combines subsections recursively, lower text first', () => {
		const { output, composed } = compose(['## A\n\na\n\n### B\n\nb\n', 'patch'], ['## A\n\n### B\n\nmore\n', 'combine'])

		expect(output).toBe('## A\n\na\n\nWhere these sections conflict, the later text wins.\n\n### B\n\nb\n\nmore\n')
		expect(composed.joined).toBe(true)
	})

	it('says it once, on its own line before the first joined section’s heading (R5)', () => {
		const below = '## A\n\na\n\n## B\n\nb\n\n## C\n\nc\n'
		const { output } = compose([below, 'patch'], ['## A\n\n## B\n\nmore b\n\n## C\n\nmore c\n', 'combine'])

		expect(output).toBe(
			'## A\n\na\n\nWhere these sections conflict, the later text wins.\n\n## B\n\nb\n\nmore b\n\n## C\n\nc\n\nmore c\n',
		)
	})

	it('drops the notice once a later patch replaces the joined text', () => {
		const below = '## A\n\na\n'
		const { output } = compose([below, 'patch'], ['## A\n\nmore\n', 'combine'], ['## A\n\nmine\n', 'patch'])

		expect(output).toBe('## A\n\nmine\n')
	})

	it('does not say text was joined when one side is empty', () => {
		expect(compose(['## A\n', 'patch'], ['## A\n\nmore\n', 'combine']).output).toBe('## A\n\nmore\n')
	})

	it('replaces the preamble under patch, and joins it under combine', () => {
		expect(compose(['intro\n\n## A\n', 'patch'], ['mine\n', 'patch']).output).toBe('mine\n\n## A\n')
		expect(compose(['intro\n', 'patch'], ['mine\n', 'combine']).output).toBe(
			'Where these sections conflict, the later text wins.\n\nintro\n\nmine\n',
		)
	})

	it('drops a section marked remove and records which contribution dropped it', () => {
		const { output, composed } = compose(
			['## A\n\na\n\n## B\n\nb\n', 'patch'],
			['## B\n<!-- merge: remove -->\n', 'patch'],
		)

		expect(output).toBe('## A\n\na\n')
		expect(composed.removed).toEqual([{ path: 'B', by: 'doc1' }])
	})

	it('warns on an explicit marker that matches nothing, and adds its text at the end, or nothing for remove', () => {
		const { output, warn } = compose(
			['## A\n\na\n', 'patch'],
			[
				'## New\n<!-- merge: combine -->\n\nnew\n\n### Gone\n<!-- merge: remove -->\n\n## Other\n<!-- merge: remove -->\n',
				'patch',
			],
		)

		expect(output).toBe('## A\n\na\n\n## New\n\nnew\n')
		expect(warn.mock.calls.map(([code, message]) => `${code}: ${message}`)).toEqual([
			'marker-unmatched: "<!-- merge: combine -->" on "New" matches no section below',
			'marker-unmatched: "<!-- merge: remove -->" on "New > Gone" matches no section below',
			'marker-unmatched: "<!-- merge: remove -->" on "Other" matches no section below',
		])
	})

	it('warns on a repeated heading, matches the first, and adds the second at the end', () => {
		const { output, warn } = compose(['## A\n\na\n', 'patch'], ['## A\n\none\n\n## A\n\ntwo\n', 'patch'])

		expect(output).toBe('## A\n\none\n\n## A\n\ntwo\n')
		expect(warn).toHaveBeenCalledWith(
			'heading-repeated',
			'heading path "A" appears more than once; the first is matched',
		)
	})

	it('replaces everything below with replace', () => {
		expect(compose(['## A\n\na\n', 'patch'], ['## B\n\nb\n', 'replace']).output).toBe('## B\n\nb\n')
	})

	it('gives each section the contributions that supplied its text', () => {
		const { composed } = compose(['intro\n\n## A\n\na\n', 'patch'], ['## A\n\nmore\n', 'combine'])

		expect(composedSections(composed)).toEqual([
			{ path: '(before the first heading)', sources: [{ contribution: 'doc0', operation: 'patch' }] },
			{
				path: 'A',
				sources: [
					{ contribution: 'doc0', operation: 'patch' },
					{ contribution: 'doc1', operation: 'combine' },
				],
			},
		])
	})

	it('renders nothing for an empty composition', () => {
		expect(renderComposed(emptyComposed())).toBe('')
	})
})

describe('headingPaths', () => {
	it('lists every heading path, top first', () => {
		expect(headingPaths('# A\n\n## B\n\n# C\n')).toEqual(['A', 'A > B', 'C'])
	})
})

describe('readHeading', () => {
	// The regular expression it replaced, kept here as the oracle for what a heading is.
	const old = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/
	const oracle = (line: string) => {
		const match = old.exec(line)
		return match ? { level: (match[1] as string).length, title: match[2] ?? '' } : undefined
	}

	it.each([
		'# Title',
		'## Title ##',
		'## Title##',
		'### A  ##  ',
		'## #',
		'## ##',
		'##',
		'##   ',
		'#5',
		'    # four spaces',
		'   # three spaces',
		'####### seven',
		'##\tTab\t#\t',
		'## Title\r',
		'## a # b',
		'## a #b ##',
		'text',
		'',
	])('reads %j as the old pattern did', (line) => {
		const read = readHeading(line)
		const expected = oracle(line)
		expect(read && { ...read, title: read.title.trim() }).toEqual(
			expected && { ...expected, title: expected.title.trim() },
		)
	})

	it('reads a long line of tabs in linear time', () => {
		const line = `#${'\t'.repeat(100_000)}x`
		const start = performance.now()
		expect(readHeading(line)).toEqual({ level: 1, title: 'x' })
		expect(performance.now() - start).toBeLessThan(200)
	})
})
