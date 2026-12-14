const keyPattern = /^[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z][A-Za-z0-9-]*)*$/

/** One `key: value` entry of an annotation, its value split into items. */
export type AnnotationEntry = { key: string; items: string[] }

/**
 * Reads an HTML comment as an annotation: `key: value` entries separated by `;`, each value a list of items
 * separated by `,`. A comment that is not one, such as `<!-- note to self -->`, answers `undefined`: it is skipped.
 */
export function parseAnnotation(comment: string): AnnotationEntry[] | undefined {
	const text = comment.trim()
	if (!text.startsWith('<!--') || !text.endsWith('-->') || text.length < 7) return undefined
	const inner = text.slice(4, -3)
	const entries: AnnotationEntry[] = []
	for (const part of inner.split(';')) {
		if (part.trim() === '') continue
		const colon = part.indexOf(':')
		if (colon < 0) return undefined
		const key = part.slice(0, colon).trim()
		if (!keyPattern.test(key)) return undefined
		const items = splitItems(part.slice(colon + 1))
		if (items.length === 0) return undefined
		entries.push({ key, items })
	}
	return entries.length > 0 ? entries : undefined
}

/** Splits a value into its trimmed, non-empty items. */
export function splitItems(value: string): string[] {
	return value
		.split(',')
		.map((item) => item.trim())
		.filter((item) => item !== '')
}

/** The reserved syntax an entry uses (quoted item, dotted key, `x-` key), which the reader keeps as plain text. */
export function reservedSyntax(entry: AnnotationEntry): string[] {
	const found: string[] = []
	if (entry.key.includes('.')) found.push(`the dotted key \`${entry.key}\``)
	else if (entry.key.startsWith('x-')) found.push(`the \`x-\` key \`${entry.key}\``)
	const quoted = entry.items.find((item) => item.startsWith('"') || item.startsWith("'"))
	if (quoted !== undefined) found.push(`the quoted item \`${quoted}\``)
	return found
}
