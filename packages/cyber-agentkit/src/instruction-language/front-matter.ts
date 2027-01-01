import { CST, Parser, parse, parseDocument } from 'yaml'
import { isPrefixedKey, splitCommas, splitItems } from './annotations.js'
import { metadataDeclarationOf } from './declaration-keys.js'
import { type LaidOverItem, parseLaidOverItem, parseLaidOverList } from './laid-over.js'
import { withoutRecordKeys } from './record-keys.js'

/**
 * A front matter block at the start of a text: `---`, then the YAML, then `---` or `...` (instruction-model R37), as
 * the reference parser closes one. The YAML may be empty, so `---` then `---` is a block too (R35).
 */
const blockPattern = /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/

/** A front matter block: its YAML as written, what it parses to (`undefined` when it is not valid YAML), and its lines. */
export type FrontMatterBlock = { raw: string; value: unknown; lines: number }

/** One front-matter token and where it sits in `text`. */
export type FrontMatterSpan = { text: string; start: number; end: number }

/** The `metadata.ail` and `ail.depends` tokens of a front-matter opt-in, or `undefined` when the block has none. */
export type FrontMatterAil = {
	versionKey?: FrontMatterSpan
	/** `plain` is the version without YAML quotes, as the grammar reads it. */
	version?: FrontMatterSpan & { plain: string }
	dependsKey?: FrontMatterSpan
	depends: FrontMatterSpan[]
	/** The `ail.imports.<name>` and `ail.implements.<name>` pairs, in the order of the file; absent when there is none. */
	declarations?: FrontMatterDeclaration[]
}

/** One `ail.imports.<name>` or `ail.implements.<name>` pair of the `metadata` map (instruction-model K18). */
export type FrontMatterDeclaration = {
	/** The key without YAML quotes, such as `ail.imports.ctl`. */
	key: string
	keySpan: FrontMatterSpan
	/** Its value when it is a scalar, without YAML quotes. */
	value?: FrontMatterSpan & { plain: string }
	/** The stretch of the text to cut so the pair is gone and what is left still reads. */
	whole: { start: number; end: number }
}

/** Whether a key of the `metadata` map declares a short key (instruction-model K18). */
export const isDeclarationKey = (key: string) => metadataDeclarationOf(key) !== undefined

/**
 * The file's front-matter opt-in, with source offsets into `text`. A string `ail.depends` is split on `,` the way the
 * model splits it. A list contributes each string item.
 */
export function frontMatterAil(text: string): FrontMatterAil | undefined {
	const match = blockPattern.exec(text)
	if (match === null || match[1] === undefined) return undefined
	const raw = match[1]
	const base = match[0].indexOf('\n') + 1
	const pairs = mapPairs(parseDocument(raw).value)
	const metadata = pairs?.find((pair) => scalarValue(pair.key) === 'metadata')?.value
	const meta = mapPairs(metadata)
	if (meta === undefined) return undefined
	const version = meta.find((pair) => scalarValue(pair.key) === 'ail')
	const depends = meta.find((pair) => scalarValue(pair.key) === 'ail.depends')
	const versionScalar = scalarOf(version?.value)
	const versionKey = spanOf(raw, base, scalarOf(version?.key))
	const dependsKey = spanOf(raw, base, scalarOf(depends?.key))
	const dependsItems = dependsSpans(raw, base, depends?.value)
	const lastKept = meta.map(({ key }) => isDeclarationKey(String(scalarValue(key)))).lastIndexOf(false)
	const inBraces = typeof metadata === 'object' && metadata !== null && 'flow' in metadata && metadata.flow === true
	const declarations = meta.flatMap(
		(pair, index) =>
			declarationOf(raw, base, pair, inBraces ? (index < lastKept ? 'comma-after' : 'comma-before') : 'lines') ?? [],
	)
	if (
		versionKey === undefined &&
		versionScalar === undefined &&
		dependsKey === undefined &&
		dependsItems.length === 0 &&
		declarations.length === 0
	)
		return undefined
	const versionSpan = versionScalar === undefined ? undefined : scalarSpan(raw, base, versionScalar)
	return {
		...(versionKey === undefined ? {} : { versionKey }),
		...(versionSpan === undefined ? {} : { version: versionSpan }),
		...(dependsKey === undefined ? {} : { dependsKey }),
		depends: dependsItems,
		...(declarations.length === 0 ? {} : { declarations }),
	}
}

/** Each key of the `metadata` map as YAML reads it, and where the text writes the key and, for a scalar, its value. */
export function frontMatterKeys(
	text: string,
): { key: string; keySpan: FrontMatterSpan; valueSpan?: FrontMatterSpan }[] {
	const match = blockPattern.exec(text)
	if (match === null || match[1] === undefined) return []
	const raw = match[1]
	const base = match[0].indexOf('\n') + 1
	const pairs = mapPairs(parseDocument(raw).value)
	const metadata = mapPairs(pairs?.find((pair) => scalarValue(pair.key) === 'metadata')?.value) ?? []
	return metadata.flatMap((pair) => {
		const key = scalarValue(pair.key)
		const keySpan = spanOf(raw, base, scalarOf(pair.key))
		if (typeof key !== 'string' || keySpan === undefined) return []
		const valueSpan = spanOf(raw, base, scalarOf(pair.value))
		return [{ key, keySpan, ...(valueSpan === undefined ? {} : { valueSpan }) }]
	})
}

/** A tool's own key of the `metadata` map, with its values as YAML reads them and where the text writes them. */
export type FrontMatterToolKey = {
	/** The key without YAML quotes, such as `sdd.from`. */
	key: string
	values: string[]
	/** Offsets into the text; absent when the block does not write the key. */
	keySpan?: { start: number; end: number }
	valueSpan?: { start: number; end: number }
	/** One for each of `values`; empty when the YAML writes the value differently from what it reads to. */
	itemSpans: { start: number; end: number }[]
}

/**
 * The `<tool>.<key>` keys of a front matter's `metadata` map, in its order: `metadata` is the map as read, and `text`,
 * which has `\n` line breaks, is where they are looked for. A key under the language's own name, `ail`, is the
 * language's. A string is split on `,` as an annotation's value is, a list is one item for each string it holds, and a
 * key with any other value, or with no item, is left out.
 */
export function frontMatterToolKeys(metadata: Record<string, unknown>, text: string): FrontMatterToolKey[] {
	const match = blockPattern.exec(text)
	const raw = match?.[1] ?? ''
	const base = (match?.[0].indexOf('\n') ?? 0) + 1
	const pairs = mapPairs(parseDocument(raw).value)
	const written = mapPairs(pairs?.find((pair) => scalarValue(pair.key) === 'metadata')?.value) ?? []
	return Object.entries(metadata).flatMap(([key, value]): FrontMatterToolKey[] => {
		if (!isPrefixedKey(key) || key.startsWith('ail.')) return []
		const values =
			typeof value === 'string'
				? splitItems(value)
				: Array.isArray(value)
					? value.flatMap((item) => (typeof item === 'string' && item.trim() !== '' ? [item.trim()] : []))
					: []
		if (values.length === 0) return []
		const pair = written.find((one) => scalarValue(one.key) === key)
		const name = spanOf(raw, base, scalarOf(pair?.key))
		if (pair === undefined || name === undefined) return [{ key, values, itemSpans: [] }]
		const items = dependsSpans(raw, base, pair.value)
		const inner = valueSpanOf(raw, base, pair.value)
		const same = items.length === values.length && items.every((item, at) => sameText(item.text, values[at] as string))
		return [
			{
				key,
				values,
				keySpan: { start: name.start, end: name.end },
				...(inner === undefined ? {} : { valueSpan: inner }),
				itemSpans: same ? items.map(({ start, end }) => ({ start, end })) : [],
			},
		]
	})
}

/** Whether a source text reads to `value` with nothing but its line breaks folded. */
const sameText = (source: string, value: string) => source.replace(/\s+/g, ' ') === value.replace(/\s+/g, ' ')

/** Where a value is written: a scalar without its quotes or its block header, a list from its first mark to its last. */
function valueSpanOf(raw: string, base: number, node: unknown): { start: number; end: number } | undefined {
	const scalar = scalarOf(node)
	const range = rangeOf(node)
	if (range === undefined) return undefined
	const inner =
		scalar === undefined ? { text: raw.slice(range[0], range[1]), start: range[0] } : scalarInner(raw, scalar)
	const start = base + inner.start + inner.text.length - inner.text.trimStart().length
	return { start, end: start + inner.text.trim().length }
}

function declarationOf(raw: string, base: number, pair: YamlPair, cut: Cut): FrontMatterDeclaration | undefined {
	const key = scalarOf(pair.key)
	const keySpan = spanOf(raw, base, key)
	if (key === undefined || keySpan === undefined || typeof key.value !== 'string' || !isDeclarationKey(key.value))
		return undefined
	const scalar = scalarOf(pair.value)
	const value = scalar === undefined ? undefined : scalarSpan(raw, base, scalar)
	const whole = pairExtent(raw, key.range[0], rangeEndOf(pair.value) ?? key.range[1], cut)
	return {
		key: key.value,
		keySpan,
		...(value === undefined ? {} : { value }),
		whole: { start: base + whole.start, end: base + whole.end },
	}
}

const rangeEndOf = (node: unknown): number | undefined => rangeOf(node)?.[1]

/** Where a YAML node starts, where its value ends, and where it ends with the space and the comment after it. */
function rangeOf(node: unknown): [number, number, number] | undefined {
	if (typeof node !== 'object' || node === null || !('range' in node) || !Array.isArray(node.range)) return undefined
	return node.range as [number, number, number]
}

/** What goes with a pair cut from a map: its lines, or, in a map written in braces, the comma on one side of it. */
type Cut = 'lines' | 'comma-after' | 'comma-before'

/**
 * What to cut of `raw` to take out the pair written from `start` to `end`: the lines it stands on, without their last
 * line break, or, in a map written in braces, the pair with one of the commas beside it. The comma after goes with a pair
 * another one that stays follows, and the comma before with any other, so no two cuts take the same comma.
 */
function pairExtent(raw: string, start: number, end: number, cut: Cut): { start: number; end: number } {
	const last = Math.max(start, start + raw.slice(start, end).trimEnd().length)
	const lineStart = raw.lastIndexOf('\n', start - 1) + 1
	if (cut === 'lines' && raw.slice(lineStart, start).trim() === '') {
		const close = raw.indexOf('\n', last)
		const lineEnd = close < 0 ? raw.length : close
		if (/^\s*:?\s*(?:#.*)?$/.test(raw.slice(last, lineEnd))) return { start: lineStart, end: lineEnd }
	}
	const before = cut === 'comma-after' ? null : /,\s*$/.exec(raw.slice(0, start))
	if (before) return { start: before.index, end: last }
	const after = /^\s*,\s*/.exec(raw.slice(last))
	return { start, end: last + (after?.[0].length ?? 0) }
}

type YamlScalar = { value: unknown; range: [number, number, number]; source?: string }
type YamlPair = { key: unknown; value: unknown }

function mapPairs(node: unknown): YamlPair[] | undefined {
	if (typeof node !== 'object' || node === null || !('pairs' in node) || typeof node.pairs !== 'function')
		return undefined
	// An iterator, which a second `find` would go on from where the first stopped.
	return [...(node.pairs() as Iterable<YamlPair>)]
}

function scalarOf(node: unknown): YamlScalar | undefined {
	if (typeof node !== 'object' || node === null || !('range' in node) || !('value' in node)) return undefined
	if ('pairs' in node) return undefined
	const range = node.range
	if (!Array.isArray(range) || range.length < 2) return undefined
	return node as YamlScalar
}

function scalarValue(node: unknown): unknown {
	return scalarOf(node)?.value
}

function spanOf(raw: string, base: number, scalar: YamlScalar | undefined): FrontMatterSpan | undefined {
	if (scalar === undefined) return undefined
	const start = base + scalar.range[0]
	const end = base + scalar.range[1]
	return { text: raw.slice(scalar.range[0], scalar.range[1]), start, end }
}

function scalarSpan(raw: string, base: number, scalar: YamlScalar): (FrontMatterSpan & { plain: string }) | undefined {
	const span = spanOf(raw, base, scalar)
	if (span === undefined) return undefined
	const plain = scalar.source ?? (typeof scalar.value === 'string' ? scalar.value : span.text)
	return { ...span, plain }
}

/**
 * The items `metadata.<key>` holds, split as `ail.depends` is, each with its offsets into `text`, which has `\n` line
 * breaks. None when the block has no such key.
 */
export function metadataItems(text: string, key: string): FrontMatterSpan[] {
	const match = blockPattern.exec(text)
	if (match === null || match[1] === undefined) return []
	const raw = match[1]
	const metadata = mapPairs(parseDocument(raw).value)?.find((pair) => scalarValue(pair.key) === 'metadata')?.value
	const value = mapPairs(metadata)?.find((pair) => scalarValue(pair.key) === key)?.value
	return dependsSpans(raw, match[0].indexOf('\n') + 1, value)
}

/** The items of `metadata.ail.extends` as the text writes them, with their offsets into `text`, calls included. */
export function writtenLaidOver(text: string): LaidOverItem[] {
	const match = blockPattern.exec(text)
	if (match === null || match[1] === undefined) return []
	const raw = match[1]
	const base = match[0].indexOf('\n') + 1
	const metadata = mapPairs(parseDocument(raw).value)?.find((pair) => scalarValue(pair.key) === 'metadata')?.value
	const value = mapPairs(metadata)?.find((pair) => scalarValue(pair.key) === 'ail.extends')?.value
	const item = (node: unknown): LaidOverItem => {
		if (isSeq(node)) return [...node].map(item)
		const scalar = scalarOf(node)
		if (scalar === undefined) return { text: '' }
		const inner = scalarInner(raw, scalar)
		return parseLaidOverItem(inner.text, base + inner.start)
	}
	const scalar = scalarOf(value)
	if (scalar !== undefined) {
		const inner = scalarInner(raw, scalar)
		return parseLaidOverList(inner.text, base + inner.start)
	}
	return isSeq(value) ? [...value].map(item) : []
}

function dependsSpans(raw: string, base: number, node: unknown): FrontMatterSpan[] {
	const scalar = scalarOf(node)
	if (scalar !== undefined) {
		const inner = scalarInner(raw, scalar)
		return commaSpans(inner.text, base + inner.start)
	}
	if (!isSeq(node)) return []
	const items: FrontMatterSpan[] = []
	for (const element of node) {
		const one = scalarOf(element)
		if (one === undefined || typeof one.value !== 'string') continue
		const inner = scalarInner(raw, one)
		const lead = inner.text.length - inner.text.trimStart().length
		const text = inner.text.trim()
		if (text === '') continue
		items.push({ text, start: base + inner.start + lead, end: base + inner.start + lead + text.length })
	}
	return items
}

function isSeq(node: unknown): node is Iterable<unknown> {
	return typeof node === 'object' && node !== null && Symbol.iterator in node && !('pairs' in node)
}

function scalarInner(raw: string, scalar: YamlScalar): { text: string; start: number } {
	const token = raw.slice(scalar.range[0], scalar.range[1])
	// A block scalar's text starts on the line under its `|` or `>` header.
	if (/^[|>]/.test(token)) {
		const body = token.indexOf('\n') + 1 || token.length
		return { text: token.slice(body), start: scalar.range[0] + body }
	}
	const quoted = (token.startsWith('"') || token.startsWith("'")) && token.length >= 2
	return quoted ? { text: token.slice(1, -1), start: scalar.range[0] + 1 } : { text: token, start: scalar.range[0] }
}

function commaSpans(inner: string, base: number): FrontMatterSpan[] {
	return splitCommas(inner).flatMap((part) => {
		const text = part.text.trim()
		const start = base + part.start + part.text.length - part.text.trimStart().length
		return text === '' ? [] : [{ text, start, end: start + text.length }]
	})
}

/** The front matter block `text` opens with, or `undefined` when it opens with none. */
export function frontMatterBlock(text: string): FrontMatterBlock | undefined {
	const match = blockPattern.exec(text)
	if (!match) return undefined
	const raw = match[1] ?? ''
	let value: unknown
	try {
		value = parse(raw)
	} catch {
		value = undefined
	}
	const lines = match[0].split('\n').length - (match[0].endsWith('\n') ? 1 : 0)
	return { raw, value, lines }
}

/**
 * The declaration of a short key a front matter block writes twice in its `metadata` (instruction-model/imports R5): its
 * key, and the line of the file the second one is on. A YAML key written twice makes the whole block unreadable, so the
 * block has no value; `undefined` for a block that is unreadable for no such reason, or that reads.
 */
export function repeatedDeclaration({ raw, value }: FrontMatterBlock): { key: string; line: number } | undefined {
	if (value !== undefined || !parseDocument(raw).errors.some(({ code }) => code === 'DUPLICATE_KEY')) return undefined
	const seen = new Set<string>()
	for (const { key, start } of writtenDeclarations(raw)) {
		if (seen.has(key)) return { key, line: raw.slice(0, start).split('\n').length + 1 }
		seen.add(key)
	}
	return undefined
}

/**
 * Each declaration of a short key in the `metadata` of a front matter block, one written twice included: its key, and
 * where its key starts and its value ends. The document the YAML reader builds holds one of two equal keys, so this
 * reads the tokens it builds the document from.
 */
export function writtenDeclarations(raw: string): { key: string; start: number; end: number }[] {
	const document = [...new Parser().parse(raw)].find((token) => token.type === 'document')
	return writtenPairs(document?.value, raw.length)
		.filter(({ key }) => key === 'metadata')
		.flatMap(({ value, end }) => writtenPairs(value, end))
		.filter(({ key }) => isDeclarationKey(key))
}

/** The pairs a map token holds whose key is a scalar; none for any other token. `end` is where the token ends. */
function writtenPairs(token: CST.Token | null | undefined, end: number) {
	if (token?.type !== 'block-map' && (token?.type !== 'flow-collection' || token.start.source !== '{')) return []
	const startOf = (item: CST.CollectionItem | undefined) => item?.start[0]?.offset ?? item?.key?.offset
	return token.items.flatMap((item, index) => {
		const key = item.key && CST.isScalar(item.key) ? CST.resolveAsScalar(item.key)?.value : undefined
		if (!item.key || key === undefined) return []
		return [{ key, start: item.key.offset, value: item.value, end: startOf(token.items[index + 1]) ?? end }]
	})
}

const isMap = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * The front matter both readers of the opt-in read (instruction-model R36): `undefined` when it counts as none. Front
 * matter that is not a mapping (invalid YAML, a list, a bare value, an empty block) is none; a `metadata` that is not a
 * map contributes nothing; then the record keys are left out (K11, R33), and what holds no key is none (R35).
 */
export function effectiveFrontMatter(value: unknown): Record<string, unknown> | undefined {
	if (!isMap(value)) return undefined
	const kept = withoutRecordKeys(
		Object.fromEntries(Object.entries(value).filter(([key, inner]) => key !== 'metadata' || isMap(inner))),
	)
	return Object.keys(kept).length > 0 ? kept : undefined
}
