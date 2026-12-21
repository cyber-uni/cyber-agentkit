import { parse, parseDocument } from 'yaml'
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
}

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
	if (versionKey === undefined && versionScalar === undefined && dependsKey === undefined && dependsItems.length === 0)
		return undefined
	const versionSpan = versionScalar === undefined ? undefined : scalarSpan(raw, base, versionScalar)
	return {
		...(versionKey === undefined ? {} : { versionKey }),
		...(versionSpan === undefined ? {} : { version: versionSpan }),
		...(dependsKey === undefined ? {} : { dependsKey }),
		depends: dependsItems,
	}
}

type YamlScalar = { value: unknown; range: [number, number, number]; source?: string }
type YamlPair = { key: unknown; value: unknown }

function mapPairs(node: unknown): YamlPair[] | undefined {
	if (typeof node !== 'object' || node === null || !('pairs' in node) || typeof node.pairs !== 'function')
		return undefined
	return node.pairs() as YamlPair[]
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
	const spans: FrontMatterSpan[] = []
	let cursor = 0
	while (cursor <= inner.length) {
		const at = inner.indexOf(',', cursor)
		const end = at < 0 ? inner.length : at
		const chunk = inner.slice(cursor, end)
		const lead = chunk.length - chunk.trimStart().length
		const text = chunk.trim()
		if (text !== '') spans.push({ text, start: base + cursor + lead, end: base + cursor + lead + text.length })
		if (at < 0) break
		cursor = end + 1
	}
	return spans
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
