import { expect, it } from 'vitest'
import {
	annotationFrameSpans,
	annotationItemSpans,
	annotationMalformedSpans,
	annotationTagSpan,
	annotationVersionSpan,
	formatKey,
	formatVersion,
	isPrefixedKey,
	parseAnnotation,
	parseKey,
	parseVersion,
	renderAnnotation,
	reservedSyntax,
} from './annotations.js'

it('E1: reads keys split on ; and items split on , with each trimmed', () => {
	expect(parseAnnotation('<!-- ail id: impl-notes; depends: references/api.md, #setup ,src/client.ts -->')).toEqual({
		keys: [
			{ key: 'id', items: ['impl-notes'] },
			{ key: 'depends', items: ['references/api.md', '#setup', 'src/client.ts'] },
		],
	})
	expect(parseAnnotation('<!--\n  ail depends: a.md\n-->')).toEqual({ keys: [{ key: 'depends', items: ['a.md'] }] })
})

it('E1: reads a URL a comment that opts in declares as one item, commas included, and no other value so', () => {
	const url = 'https://example.com/a,b?c=1,2'
	const items = (comment: string) => parseAnnotation(comment)?.keys[0]?.items
	expect(items(`<!-- ail 1.0; imports.web: ${url} -->`)).toEqual([url])
	expect(items(`<!-- ail 1.0; imports.web: ${url}, x.md -->`)).toHaveLength(4)
	expect(items(`<!-- ail 1.0; depends: ${url} -->`)).toHaveLength(3)
	expect(items(`<!-- ail imports.web: ${url} -->`)).toHaveLength(3)
})

it('E1 spans: each item range is that item in the comment', () => {
	const comment = '<!-- ail id: impl-notes; depends: references/api.md, #setup ,src/client.ts -->'
	const spans = annotationItemSpans(comment)
	expect(spans).toBeDefined()
	for (const key of spans ?? []) {
		for (const item of key.items) expect(comment.slice(item.start, item.end)).toBe(item.text)
	}
	expect(spans?.[1]?.items.map((item) => item.text)).toEqual(['references/api.md', '#setup', 'src/client.ts'])
	expect(comment.slice(spans?.[0]?.keySpan.start, spans?.[0]?.keySpan.end)).toBe('id')
	expect(comment.slice(spans?.[1]?.keySpan.start, spans?.[1]?.keySpan.end)).toBe('depends')
	const broken = '<!-- ail id: a; oops -->'
	const brokenPart = annotationMalformedSpans(broken)?.[0]
	expect(broken.slice(brokenPart?.start, brokenPart?.end)).toBe('oops')
	const wrapped = '<!--\n  ail depends: a.md\n-->'
	const wrappedSpans = annotationItemSpans(wrapped)
	expect(wrapped.slice(wrappedSpans?.[0]?.items[0]?.start, wrappedSpans?.[0]?.items[0]?.end)).toBe('a.md')
	const versioned = '<!-- ail 1.0; depends: a.md -->'
	const version = annotationVersionSpan(versioned)
	expect(versioned.slice(version?.start, version?.end)).toBe('1.0')
	expect(annotationVersionSpan('<!-- ail id: a -->')).toBeUndefined()
	const padded = '<!--  ail id: a -->'
	const tag = annotationTagSpan(padded)
	expect(padded.slice(tag?.start, tag?.end)).toBe('ail')
	expect(annotationTagSpan('<!-- note -->')).toBeUndefined()
	const marked = '  <!-- ail 1.0; depends: a.md, b.md -->'
	const frame = annotationFrameSpans(marked)
	expect(marked.slice(frame?.open.start, frame?.open.end)).toBe('<!--')
	expect(marked.slice(frame?.close.start, frame?.close.end)).toBe('-->')
	expect(frame?.semicolons.map((mark) => marked.slice(mark.start, mark.end))).toEqual([';'])
	const markedKeys = annotationItemSpans(marked)
	expect(marked.slice(markedKeys?.[0]?.colon.start, markedKeys?.[0]?.colon.end)).toBe(':')
	expect(markedKeys?.[0]?.commas.map((mark) => marked.slice(mark.start, mark.end))).toEqual([','])
})

it('E2: a comment that is not an annotation reads to nothing', () => {
	for (const comment of [
		'<!-- note to self -->',
		'<!-- see also: this -->',
		'<!-- ail id: -->',
		'<!---->',
		'<!-- -->',
		'<!-- ail -->',
		'<!-- ail 1.0 1.1 -->',
		'not a comment',
	]) {
		expect(parseAnnotation(comment), comment).toBeUndefined()
	}
})

it('E3: reports a quoted item, and nothing else', () => {
	expect(reservedSyntax({ key: 'depends', items: ['"a, b.md"'] })).toHaveLength(1)
	expect(reservedSyntax({ key: 'vendor.key', items: ['1'] })).toEqual([])
	expect(reservedSyntax({ key: 'x-tool', items: ['on'] })).toEqual([])
	expect(reservedSyntax({ key: 'depends', items: ['a.md', '#b'] })).toEqual([])
})

it('E4: a comment is an annotation only when it starts with the lowercase tag `ail` and a space', () => {
	for (const comment of [
		'<!-- id: a -->',
		'<!-- depends: #b -->',
		'<!-- toc: false -->',
		'<!-- instruction-lang: 1.0 -->',
		'<!-- AIL id: a -->',
		'<!-- Ail id: a -->',
		'<!-- ailing id: a -->',
		'<!-- ail-id: a -->',
		'<!-- @ail id: a -->',
		'<!-- note ail id: a -->',
	]) {
		expect(parseAnnotation(comment), comment).toBeUndefined()
	}
	expect(parseAnnotation('<!--ail id: a-->')).toEqual({ keys: [{ key: 'id', items: ['a'] }] })
	expect(parseAnnotation('<!--   ail   id: a   -->')).toEqual({ keys: [{ key: 'id', items: ['a'] }] })
})

it('E5: a bare version may come first, with entries after it', () => {
	expect(parseVersion('1')).toEqual({ segments: ['1'] })
	expect(parseVersion('1.0')).toEqual({ segments: ['1', '0'] })
	expect(parseVersion('1.0.0')).toEqual({ segments: ['1', '0', '0'] })
	expect(parseVersion('1.')).toBeUndefined()
	expect(parseVersion('1..0')).toBeUndefined()
	expect(formatVersion({ segments: ['1', '0'] })).toBe('1.0')
	expect(parseAnnotation('<!-- ail 1.0 -->')).toEqual({ version: '1.0', keys: [] })
	expect(parseAnnotation('<!-- ail 1 -->')).toEqual({ version: '1', keys: [] })
	expect(parseAnnotation('<!-- ail 1.0.0 -->')).toEqual({ version: '1.0.0', keys: [] })
	expect(parseAnnotation('<!-- ail 1. -->')).toBeUndefined()
	expect(parseAnnotation('<!-- ail 1..0 -->')).toBeUndefined()
	expect(parseAnnotation('<!-- ail 1.0; depends: references/api.md -->')).toEqual({
		version: '1.0',
		keys: [{ key: 'depends', items: ['references/api.md'] }],
	})
	expect(parseAnnotation('<!-- ail one -->')).toBeUndefined()
})

it('E8: a part that cannot be read is left out, the keys beside it are kept, and the part is named', () => {
	expect(parseAnnotation('<!-- ail id: a; oops -->')).toEqual({
		keys: [{ key: 'id', items: ['a'] }],
		malformed: ['oops'],
	})
	expect(parseAnnotation('<!-- ail id: a; 1.0 -->')).toEqual({
		keys: [{ key: 'id', items: ['a'] }],
		malformed: ['1.0'],
	})
	expect(parseAnnotation('<!-- ail id: E1; sdd.from: F1: a; b -->')).toEqual({
		keys: [
			{ key: 'id', items: ['E1'] },
			{ key: 'sdd.from', items: ['F1: a'] },
		],
		malformed: ['b'],
	})
	expect(parseAnnotation('<!-- ail depends: https://example.com/a;b, #c -->')).toEqual({
		keys: [{ key: 'depends', items: ['https://example.com/a'] }],
		malformed: ['b, #c'],
	})
})

it("E6: a dotted key is a prefixed key, another tool's, and a bare key belongs to the language", () => {
	expect(parseAnnotation('<!-- ail id: a; sdd.state: ready -->')?.keys).toEqual([
		{ key: 'id', items: ['a'] },
		{ key: 'sdd.state', items: ['ready'] },
	])
	expect(parseKey('id')).toEqual({ names: ['id'] })
	expect(parseKey('sdd.state')).toEqual({ names: ['sdd', 'state'] })
	expect(parseKey('sdd.from.extra')).toBeUndefined()
	expect(parseKey('a.b.c')).toBeUndefined()
	expect(parseKey('a.')).toBeUndefined()
	expect(formatKey({ names: ['sdd', 'state'] })).toBe('sdd.state')
	expect(isPrefixedKey('sdd.state')).toBe(true)
	expect(isPrefixedKey('x-tool')).toBe(false)
	expect(isPrefixedKey('id')).toBe(false)
	expect(isPrefixedKey('sdd.from.extra')).toBe(false)
	expect(isPrefixedKey('a.b.c')).toBe(false)
	expect(parseAnnotation('<!-- ail id: a; sdd.from.extra: x -->')).toEqual({
		keys: [{ key: 'id', items: ['a'] }],
		malformed: ['sdd.from.extra: x'],
	})
	expect(parseAnnotation('<!-- ail a.b.c: x; sdd.state: ready -->')).toEqual({
		keys: [{ key: 'sdd.state', items: ['ready'] }],
		malformed: ['a.b.c: x'],
	})
	expect(parseAnnotation('<!-- ail a.b.c: x -->')).toBeUndefined()
})

it('E7: writes annotations as one comment: the version, depends, plugin, seal, from, then the rest as written', () => {
	const read = (comment: string) => parseAnnotation(comment) as NonNullable<ReturnType<typeof parseAnnotation>>
	expect(
		renderAnnotation([
			read('<!-- ail owner: me; from: x; depends: #b -->'),
			read('<!-- ail x.tool: y; seal: 1; plugin: p:a; depends: #c; from: x -->'),
		]),
	).toBe('<!-- ail depends: #b, #c; plugin: p:a; seal: 1; from: x; owner: me; x.tool: y -->')
	expect(renderAnnotation([read('<!-- ail depends: a.md -->'), read('<!-- ail 1.0 -->')])).toBe(
		'<!-- ail 1.0; depends: a.md -->',
	)
})
