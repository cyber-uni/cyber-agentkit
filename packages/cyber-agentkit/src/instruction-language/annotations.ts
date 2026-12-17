const keyPattern = /^[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z][A-Za-z0-9-]*)*$/
const versionPattern = /^\d+(?:\.\d+)*$/
/** The tag that starts an annotation: the lowercase word `ail`, then whitespace. */
const tagPattern = /^ail(?=\s)/

/** One `key: value` part of an annotation, a key (instruction-model K16), its value split into items. */
export type AnnotationKey = { key: string; items: string[] }

/** What an annotation reads to: the version a file annotation carries, when it has one, and its keys. */
export type Annotation = { version?: string; keys: AnnotationKey[] }

/**
 * The text of an annotation comment after its tag, or `undefined` when the comment is not tagged: a comment is an
 * annotation only when its text starts with the lowercase word `ail` and a space (instruction-model K3, R41).
 */
export function annotationBody(comment: string): string | undefined {
	const text = comment.trim()
	if (!text.startsWith('<!--') || !text.endsWith('-->') || text.length < 7) return undefined
	const inner = text.slice(4, -3).trimStart()
	return tagPattern.test(inner) ? inner.slice(3) : undefined
}

/**
 * Reads an HTML comment as an annotation: the tag `ail`, then `key: value` keys separated by `;`, each value a list
 * of items separated by `,`. The first part may be a bare version, such as `<!-- ail 1.0; depends: a.md -->`; the reader
 * of the file says where one counts. A comment without the tag, such as `<!-- toc: false -->`, or one that is not
 * `key: value` keys, answers `undefined`: it is skipped.
 */
export function parseAnnotation(comment: string): Annotation | undefined {
	const body = annotationBody(comment)
	if (body === undefined) return undefined
	const keys: AnnotationKey[] = []
	let version: string | undefined
	const parts = body.split(';')
	for (const [index, part] of parts.entries()) {
		if (part.trim() === '') continue
		const colon = part.indexOf(':')
		if (colon < 0) {
			if (index === 0 && version === undefined && versionPattern.test(part.trim())) {
				version = part.trim()
				continue
			}
			return undefined
		}
		const key = part.slice(0, colon).trim()
		if (!keyPattern.test(key)) return undefined
		const items = splitItems(part.slice(colon + 1))
		if (items.length === 0) return undefined
		keys.push({ key, items })
	}
	if (keys.length === 0 && version === undefined) return undefined
	return { ...(version === undefined ? {} : { version }), keys }
}

/**
 * Writes annotations as the one comment format writes for their element (instruction-format R1, R10, R20, R27): the
 * version, then the keys in canonical order, `id`, `depends`, then the rest as written. Used wherever a comment is
 * written: format, enhance, and composition.
 */
export function renderAnnotation(annotations: readonly Annotation[]): string {
	const version = annotations.find((one) => one.version !== undefined)?.version
	const keys = annotations.flatMap((one) => one.keys)
	const rank = (key: string) => {
		const canonical = ['id', 'depends'].indexOf(key)
		return canonical === -1 ? 2 : canonical
	}
	const ordered = keys
		.map((key, index) => ({ key, index }))
		.sort((a, b) => rank(a.key.key) - rank(b.key.key) || a.index - b.index)
	const parts = [
		...(version === undefined ? [] : [version]),
		...ordered.map(({ key }) => `${key.key}: ${key.items.join(', ')}`),
	]
	return `<!-- ail ${parts.join('; ')} -->`
}

/** Splits a value into its trimmed, non-empty items. */
export function splitItems(value: string): string[] {
	return value
		.split(',')
		.map((item) => item.trim())
		.filter((item) => item !== '')
}

/** Whether a key is another tool's: `<tool>.<key>` (instruction-model K14). A bare key belongs to the language. */
export const isPrefixedKey = (key: string) => key.includes('.')

/** The reserved syntax a key uses (a quoted item), which the reader keeps as plain text. */
export function reservedSyntax(key: AnnotationKey): string[] {
	const quoted = key.items.find((item) => item.startsWith('"') || item.startsWith("'"))
	return quoted === undefined ? [] : [`the quoted item \`${quoted}\``]
}
