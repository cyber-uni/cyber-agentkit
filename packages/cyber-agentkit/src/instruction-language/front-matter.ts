import { parse } from 'yaml'
import { withoutRecordKeys } from './record-keys.js'

/**
 * A front matter block at the start of a text: `---`, then the YAML, then `---` or `...` (instruction-model R37), as
 * the reference parser closes one. The YAML may be empty, so `---` then `---` is a block too (R35).
 */
const blockPattern = /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/

/** A front matter block: its YAML as written, what it parses to (`undefined` when it is not valid YAML), and its lines. */
export type FrontMatterBlock = { raw: string; value: unknown; lines: number }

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
