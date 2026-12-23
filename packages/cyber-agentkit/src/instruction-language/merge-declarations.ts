import { annotationFrameSpans } from './annotations.js'
import { optInComment } from './declaration-text.js'
import { readInstructionLayout } from './parse-instruction-file.js'
import { commentDeclarations, declaresShortKey } from './short-keys.js'

/** The short key a front matter key of `metadata` declares, whichever of the two words declares it. */
const shortKeyIn = (key: string) => /^ail\.(?:imports|implements)\.(.*)$/s.exec(key)?.[1]

/** The quick look: a text that holds none of these declares nothing. */
const mayDeclare = /(?:imports|implements)\./

/**
 * Lays the `metadata` of an upper layer over the one below it, key by key. A short key the upper layer declares takes
 * the place of the lower one's, whether either is an import or an implements (instruction-model/imports R11).
 */
export function layMetadata(below: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> {
	const declared = new Set(Object.keys(over).flatMap((key) => shortKeyIn(key) ?? []))
	const kept = Object.entries(below).filter(([key]) => {
		const name = shortKeyIn(key)
		return name === undefined || !declared.has(name)
	})
	return { ...Object.fromEntries(kept), ...over }
}

/** The opt-in comment of a text with no front matter, its first line and its last, 0-based, when the text has one. */
function optInOf(text: string) {
	return mayDeclare.test(text) || /<!--\s*ail\s/.test(text)
		? optInComment(readInstructionLayout(text, '', {})?.layout.comments ?? [])
		: undefined
}

/** The declarations the opt-in comment of a layer's body writes, as the front matter keys that would declare the same. */
export function commentMetadata(body: string): Record<string, unknown> {
	const comment = mayDeclare.test(body) ? optInOf(body) : undefined
	if (comment === undefined) return {}
	// Read last to first, so the first declaration of a key, the one that counts, is the one kept.
	return commentDeclarations(comment.text, 1)
		.reverse()
		.reduce((all, { written, value }) => layMetadata(all, { [`ail.${written}`]: value }), {})
}

/** The name after the first dot of a part that declares a short key, which a part with no value ends with. */
const declaredName = (part: string) =>
	part
		.slice(part.indexOf('.') + 1)
		.split(':')[0]
		?.trim() ?? ''

/** A part of an annotation comment as written, and the short key it declares. */
type Part = { text: string; key?: string }

function partsOf(comment: string): { open: string; parts: Part[]; close: string } | undefined {
	const frame = annotationFrameSpans(comment)
	if (frame === undefined) return undefined
	const inner = comment.slice(frame.open.end, frame.close.start)
	const parts = inner.split(';').map((text): Part => {
		const part = text.trim()
		return { text: part, ...(declaresShortKey(part) ? { key: declaredName(part) } : {}) }
	})
	return { open: comment.slice(0, frame.open.end), parts, close: comment.slice(frame.close.start) }
}

/**
 * The text before the first heading of two layers, so the opt-in comment the composed text is read with holds one set of
 * short keys (instruction-model/imports R11): each declaration of either layer, the upper layer's where both declare a
 * key. That comment is the upper layer's when its text replaces the lower one's (`joined` is false), and otherwise the
 * lower layer's, which stands first. Texts whose opt-in comments declare nothing are answered as they are given.
 */
export function mergeOptInDeclarations(
	below: readonly string[],
	above: readonly string[],
	joined: boolean,
): { below: string[]; above: string[] } {
	const same = { below: [...below], above: [...above] }
	const texts = [below.join('\n'), above.join('\n')] as const
	if (!texts.some((text) => mayDeclare.test(text))) return same
	const [lower, upper] = texts.map(optInOf)
	const [lowerParts, upperParts] = [lower && partsOf(lower.text), upper && partsOf(upper.text)]
	if (!lower || !upper || !lowerParts || !upperParts) return same
	if (![...lowerParts.parts, ...upperParts.parts].some(({ key }) => key !== undefined)) return same
	const over = upperParts.parts.filter(({ key }) => key !== undefined)
	const kept = lowerParts.parts.filter(({ key }) => key === undefined || !over.some((one) => one.key === key))
	const written = (lines: readonly string[], at: typeof lower, open: string, parts: readonly Part[], close: string) => {
		const comment = `${open} ${parts.map(({ text }) => text).join('; ')} ${close}`
		const text = lines.slice(at.start, at.end + 1).join('\n')
		return [
			...lines.slice(0, at.start),
			...text.replace(at.text, () => comment).split('\n'),
			...lines.slice(at.end + 1),
		]
	}
	if (!joined)
		return {
			below: same.below,
			above: written(
				above,
				upper,
				upperParts.open,
				[...upperParts.parts, ...kept.filter(({ key }) => key !== undefined)],
				upperParts.close,
			),
		}
	return {
		below: written(below, lower, lowerParts.open, [...kept, ...over], lowerParts.close),
		above: written(
			above,
			upper,
			upperParts.open,
			upperParts.parts.filter(({ key }) => key === undefined),
			upperParts.close,
		),
	}
}
