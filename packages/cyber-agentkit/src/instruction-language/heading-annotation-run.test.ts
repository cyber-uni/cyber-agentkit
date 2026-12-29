import { describe, expect, it } from 'vitest'
import { formatInstructionFile } from './format-instruction-file.js'
import { readHeadingRun, withHeadingComment } from './heading-annotation-run.js'
import { readInstructionLayout } from './parse-instruction-file.js'

const optIn = '<!-- ail 0.1 -->\n\n'

/** The start line of each comment the parser anchors to the heading on line `heading` of `body`, counted in `body`. */
function parserRun(body: string, heading: number): number[] {
	const read = readInstructionLayout(`${optIn}${body}`, 'AGENTS.md')
	if (!read) throw new Error('not opted in')
	return read.layout.comments
		.filter((comment) => comment.anchor?.kind === 'heading' && comment.anchor.line === heading + 2)
		.map((comment) => comment.start - 2)
}

const starts = (body: string) => readHeadingRun(body.split('\n'), 1).comments.map((comment) => comment.start)

describe('readHeadingRun', () => {
	it.each([
		['## A\n<!-- ail id: a -->\n<!-- ail depends: #b -->\n\nbody\n'],
		['## A\n\n<!-- ail id: a -->\n\nbody\n'],
		['## A\n\n\n<!-- toc -->\n<!-- ail id: a -->\n\nbody\n'],
		['## A\n\n<!-- toc -->\n\nbody\n'],
		['## A\n\n<!-- note\nover lines -->\n<!-- ail id: a -->\n\nbody\n'],
		['## A\n<!-- ail id: a -->\n\n<!-- toc -->\n'],
		['## A\n<!-- toc: false -->\n\n<!-- ail id: a -->\n'],
		['## A\n\n    <!-- ail id: a -->\n'],
		['## A\nbody\n<!-- ail id: a -->\n'],
		['## A\n\n<!-- open\n\nbody\n'],
	])('E1: reads the comments the parser anchors to the heading in %j', (body) => {
		expect(starts(body)).toEqual(parserRun(body, 0))
	})

	it('E1: a comment over several lines is one comment of the run, and a blank line between comments does not end it', () => {
		const run = readHeadingRun(
			'## A\n\n<!-- note\nmore -->\n<!-- ail id: a -->\n\n<!-- ail owner: me -->'.split('\n'),
			1,
		)
		expect(run).toMatchObject({ start: 2, end: 7, gap: true, annotated: true, belongs: true })
		expect(run.comments.map(({ start, end }) => [start, end])).toEqual([
			[2, 3],
			[4, 4],
			[6, 6],
		])
	})

	it('E2: a comment without the tag before the annotation is part of the run', () => {
		const run = readHeadingRun(['## A', '<!-- toc -->', '<!-- ail id: a -->', '', 'body'], 1)
		expect(run.annotated).toBe(true)
		expect(run.end).toBe(3)
	})

	it('E3: a comment without the tag after a blank line, with no annotation after it, is text', () => {
		const run = readHeadingRun(['## A', '', '<!-- toc -->', '', 'body'], 1)
		expect(run).toMatchObject({ gap: true, annotated: false, belongs: false })
	})

	it('E3: a comment without the tag on the line right after the heading stays with it', () => {
		expect(readHeadingRun(['## A', '<!-- toc -->', '', 'body'], 1).belongs).toBe(true)
	})

	it('E3: with no comment under the heading, nothing stays with it', () => {
		expect(readHeadingRun(['## A', 'body'], 1)).toMatchObject({ start: 1, end: 1, belongs: false })
	})

	it('E5: lines ending in \\r read as the same lines, a comment over several lines too', () => {
		const lf = readHeadingRun('## A\n\n<!-- note\nmore -->\n<!-- ail id: a -->\n\nbody'.split('\n'), 1)
		const crlf = readHeadingRun('## A\r\n\r\n<!-- note\r\nmore -->\r\n<!-- ail id: a -->\r\n\r\nbody'.split('\n'), 1)
		expect(crlf).toMatchObject({ start: lf.start, end: lf.end, gap: true, annotated: true, belongs: true })
		expect(crlf.comments.map((comment) => comment.annotation)).toEqual(lf.comments.map((comment) => comment.annotation))
	})
})

describe('withHeadingComment', () => {
	const write = (body: string) => withHeadingComment(body.split('\n'), 1, '<!-- ail plugin: p:a -->').join('\n')

	it('E4: merges the comment into the annotation of the run, in canonical order, as format writes it, so it is still read', () => {
		const next = write('## A\n<!-- ail depends: #b -->\n\nbody\n')
		expect(next).toBe('## A\n\n<!-- ail depends: #b; plugin: p:a -->\n\nbody\n')
		const read = readInstructionLayout(`${optIn}${next}`, 'AGENTS.md')
		expect(read?.layout.comments.filter((comment) => comment.annotation && !comment.target)).toEqual([])
		const file = `${optIn}${next}\n## B\n\nmore\n`
		expect(formatInstructionFile(file, 'AGENTS.md').status).toBe('canonical')
	})

	it('E4: keeps a run after a blank line, the merged annotation in the place of its first one and a tool comment and one without the tag where they stood', () => {
		expect(write('## A\n\n\n<!-- toc -->\n<!-- ail owner: me -->\n<!-- ail x.y:\n z -->\n\n\nbody\n')).toBe(
			'## A\n\n<!-- toc -->\n<!-- ail plugin: p:a; owner: me -->\n<!-- ail x.y:\n z -->\n\nbody\n',
		)
	})

	it('E4: an annotation with text after its `-->`, which format keeps as written, gets the comment as its own first line', () => {
		expect(write('## A\n<!-- ail owner: me --> note\n\nbody\n')).toBe(
			'## A\n\n<!-- ail plugin: p:a -->\n<!-- ail owner: me --> note\n\nbody\n',
		)
	})

	it('E4: a run with no annotation gets the comment as its first line', () => {
		expect(write('## A\n<!-- toc -->\n\nbody\n')).toBe('## A\n\n<!-- ail plugin: p:a -->\n<!-- toc -->\n\nbody\n')
	})

	it('E4: a comment without the tag after a blank line stays text after the new comment', () => {
		expect(write('## A\n\n<!-- toc -->\n\nbody\n')).toBe('## A\n\n<!-- ail plugin: p:a -->\n\n<!-- toc -->\n\nbody\n')
	})

	it('E4: writes the canonical form under a heading with no run, and keeps the blank lines that end the lines', () => {
		expect(write('## A\nbody\n')).toBe('## A\n\n<!-- ail plugin: p:a -->\n\nbody\n')
		expect(write('## A\n')).toBe('## A\n\n<!-- ail plugin: p:a -->\n')
		expect(write('## A')).toBe('## A\n\n<!-- ail plugin: p:a -->')
	})

	it('E4: a `depends` merges into the one the run has', () => {
		const next = withHeadingComment(['## A', '<!-- ail depends: b.md -->'], 1, '<!-- ail depends: c.md -->')
		expect(next).toEqual(['## A', '', '<!-- ail depends: c.md, b.md -->'])
	})
})
