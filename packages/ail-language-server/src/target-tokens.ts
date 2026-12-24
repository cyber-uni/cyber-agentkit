import type { TokenType } from './token-types.js'

/** A token by its offsets into the parsed text. */
export type Span = { start: number; end: number; type: TokenType; declaration?: true }

const url = /^[a-z][a-z0-9+.-]*:\/\//i

/**
 * The tokens of one target as written at `at`: a `depends` item, the target of a declaration, or what a mention names.
 * The parser gives where each of these sits; this splits it into its prefix, its name, and its address.
 */
export function targetTokens(written: string, at: number): Span[] {
	const spans: Span[] = []
	const add = (from: number, to: number, type: TokenType) => {
		if (to > from) spans.push({ start: at + from, end: at + to, type })
	}
	if (url.test(written)) {
		add(0, written.length, 'string')
		return spans
	}
	const prefix = /^(ref|asset):/.exec(written)?.[0].length ?? 0
	add(0, prefix, 'keyword')
	if (written.startsWith('asset:')) {
		add(prefix, written.length, 'string')
		return spans
	}
	const found = written.indexOf('#')
	const hash = found < 0 ? written.length : found
	// Only a reference takes a version, `ref:<name>@<n>`.
	const version = prefix > 0 ? /@\d+$/.exec(written.slice(prefix, hash)) : null
	const name = version ? prefix + version.index : hash
	add(prefix, name, 'string')
	if (version) {
		add(name, name + 1, 'operator')
		add(name + 1, hash, 'number')
	}
	if (found < 0) return spans
	add(hash, hash + 1, 'operator')
	const address = written.slice(hash + 1)
	if (!address.startsWith('{')) add(hash + 1, written.length, 'type')
	else
		for (const part of address.matchAll(/\.\.|[{},]|(?:(?!\.\.)[^{},\s])+/g))
			add(
				hash + 1 + part.index,
				hash + 1 + part.index + part[0].length,
				/^(\.\.|[{},])$/.test(part[0]) ? 'operator' : 'type',
			)
	return spans
}
