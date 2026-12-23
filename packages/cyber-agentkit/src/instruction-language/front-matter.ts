import { parse, parseDocument } from 'yaml'
import { splitCommas } from './annotations.js'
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

/** A `metadata` key that declares a short key, whatever its name is. */
const declarationKey = /^ail\.(?:imports|implements)\./

/** Whether a key of the `metadata` map declares a short key (instruction-model K18). */
export const isDeclarationKey = (key: string) => declarationKey.test(key)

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
	const declarations = meta.flatMap((pair) => declarationOf(raw, base, pair) ?? [])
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

function declarationOf(raw: string, base: number, pair: YamlPair): FrontMatterDeclaration | undefined {
	const key = scalarOf(pair.key)
	const keySpan = spanOf(raw, base, key)
	if (key === undefined || keySpan === undefined || typeof key.value !== 'string' || !isDeclarationKey(key.value))
		return undefined
	const scalar = scalarOf(pair.value)
	const value = scalar === undefined ? undefined : scalarSpan(raw, base, scalar)
	const whole = pairExtent(raw, key.range[0], rangeEndOf(pair.value) ?? key.range[1])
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

/**
 * What to cut of `raw` to take out the pair written from `start` to `end`: the lines it stands on, without their last
 * line break, or, in a map written in braces, the pair with one of the commas beside it.
 */
function pairExtent(raw: string, start: number, end: number): { start: number; end: number } {
	const last = Math.max(start, start + raw.slice(start, end).trimEnd().length)
	const lineStart = raw.lastIndexOf('\n', start - 1) + 1
	if (raw.slice(lineStart, start).trim() === '') {
		const close = raw.indexOf('\n', last)
		const lineEnd = close < 0 ? raw.length : close
		if (/^\s*:?\s*(?:#.*)?$/.test(raw.slice(last, lineEnd))) return { start: lineStart, end: lineEnd }
	}
	const before = /,\s*$/.exec(raw.slice(0, start))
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
	if (value !== undefined) return undefined
	const repeated = parseDocument(raw).errors.flatMap(({ code, pos }) => (code === 'DUPLICATE_KEY' ? [pos[0]] : []))
	if (repeated.length === 0) return undefined
	// The reader keeps one of two equal keys. A `metadata` written twice is read once from each place it starts at, as one
	// declaration may be in each map.
	const starts = [0, ...repeated.filter((at) => keyAt(raw, at) === 'metadata')]
	const found: { key: string; at: number }[] = []
	for (const [index, start] of starts.entries()) {
		const part = raw.slice(start, starts[index + 1])
		const metadata = mapPairs(parseDocument(part).value)?.find((pair) => scalarValue(pair.key) === 'metadata')?.value
		const [from, to] = [rangeOf(metadata)?.[0] ?? 0, rangeOf(metadata)?.[2] ?? 0]
		for (const pair of mapPairs(metadata) ?? []) {
			const key = scalarOf(pair.key)
			if (key !== undefined && typeof key.value === 'string') found.push({ key: key.value, at: start + key.range[0] })
		}
		for (const at of repeated) {
			const key = at >= start + from && at < start + to ? keyAt(raw, at) : undefined
			if (key !== undefined) found.push({ key, at })
		}
	}
	const seen = new Map<string, number>()
	for (const { key, at } of found.sort((a, b) => a.at - b.at)) {
		if (!isDeclarationKey(key)) continue
		// The kept key of an equal pair may be the one an error is at, so a place counts once.
		if (seen.has(key) && seen.get(key) !== at) return { key, line: raw.slice(0, at).split('\n').length + 1 }
		seen.set(key, at)
	}
	return undefined
}

/** The key of the pair written at an offset of front matter, in a block map or in one written in braces. */
function keyAt(raw: string, at: number): string | undefined {
	const text = raw.slice(at)
	const [first] = mapPairs(parseDocument(text).value) ?? mapPairs(parseDocument(`{${text}`).value) ?? []
	const key = scalarValue(first?.key)
	return typeof key === 'string' ? key : undefined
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
