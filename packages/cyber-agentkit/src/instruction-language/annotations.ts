import { declaresShortKey } from './declaration-keys.js'

/** A bare name, or exactly one `<tool>.<key>` (grammar `key`, instruction-model K14). */
const keyPattern = /^[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z][A-Za-z0-9-]*)?$/
/** One URL: no comma in it has whitespace after it. */
const oneUrlPattern = /^[a-z][a-z0-9+.-]*:\/\/(?!.*,\s)/is
const versionPattern = /^\d+(?:\.\d+)*$/

/** A version as the grammar writes it: dotted numbers, so `1.0.0` is `1`, `0`, and `0`. */
export type InstructionVersion = { segments: string[] }

/** Reads a version into its dotted numbers, or `undefined` when it is not one (`1.` and `1..0` are not). */
export function parseVersion(version: string): InstructionVersion | undefined {
	if (!versionPattern.test(version)) return undefined
	return { segments: version.split('.') }
}

/** The version text `parseVersion` read. */
export function formatVersion(version: InstructionVersion): string {
	return version.segments.join('.')
}
/** The tag that starts an annotation: the lowercase word `ail`, then whitespace. */
const tagPattern = /^ail(?=\s)/

/** One `key: value` part of an annotation, a key (instruction-model K16), its value split into items. */
export type AnnotationKey = { key: string; items: string[] }

/** One annotation item and where its trimmed text sits in the comment. */
export type AnnotationItemSpan = { text: string; start: number; end: number }

/**
 * What an annotation reads to: the version a file annotation carries, when it has one, and its keys. `malformed` holds
 * each part of the comment the reader could not read (a part with no `key:`, a bad key, or no item), so the keys
 * beside it still count and the file reports the part (instruction-model R7, D3).
 */
export type Annotation = { version?: string; keys: AnnotationKey[]; malformed?: string[] }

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
 * of items separated by `,`. The first part may be a bare version, such as `<!-- ail 0.1; depends: a.md -->`; the reader
 * of the file says where one counts. A comment without the tag, such as `<!-- toc: false -->`, or one with no readable
 * `key: value` key at all, such as `<!-- ail one -->`, answers `undefined`: it is skipped. A part that cannot be read,
 * such as the `b` in `<!-- ail id: a; b -->`, is left out and named in `malformed`, so the keys beside it still count.
 */
/**
 * The same read as `parseAnnotation`, with each item's start and end offsets into `comment`. Answers `undefined` when
 * the comment is not an annotation.
 */
export function annotationItemSpans(comment: string):
	| {
			key: string
			keySpan: AnnotationItemSpan
			colon: AnnotationItemSpan
			value: AnnotationItemSpan
			items: AnnotationItemSpan[]
			commas: AnnotationItemSpan[]
	  }[]
	| undefined {
	return locateAnnotation(comment)?.keys
}

/** The version token in an annotation comment, with its offsets into `comment`, or `undefined` when it has none. */
export function annotationVersionSpan(comment: string): AnnotationItemSpan | undefined {
	return locateAnnotation(comment)?.version
}

/** The `ail` tag of an annotation comment, with its offsets into `comment`, or `undefined` when it is not one. */
export function annotationTagSpan(comment: string): AnnotationItemSpan | undefined {
	return locateAnnotation(comment)?.tag
}

/** The `<!--`, `-->`, and `;` of an annotation comment, or `undefined` when it is not one. */
export function annotationFrameSpans(
	comment: string,
): { open: AnnotationItemSpan; close: AnnotationItemSpan; semicolons: AnnotationItemSpan[] } | undefined {
	const located = locateAnnotation(comment)
	if (located === undefined) return undefined
	return { open: located.open, close: located.close, semicolons: located.semicolons }
}

/**
 * The parts of a tagged comment that has no readable part, as written, such as `a.b.c: x` in `<!-- ail a.b.c: x -->`.
 * `undefined` when `parseAnnotation` reads the comment, when it has no tag, and when nothing follows the tag.
 */
export function unreadableParts(comment: string): string[] | undefined {
	const bodyAt = annotationBodyAt(comment)
	if (!bodyAt || locateAnnotation(comment)) return undefined
	const parts = splitAt(bodyAt.body, ';', bodyAt.offset)
		.map((part) => part.text.trim())
		.filter((part) => part !== '')
	return parts.length ? parts : undefined
}

/** Each part of an annotation the reader could not read, with its offsets into `comment`. */
export function annotationMalformedSpans(comment: string): AnnotationItemSpan[] | undefined {
	return locateAnnotation(comment)?.malformed
}

export function parseAnnotation(comment: string): Annotation | undefined {
	const located = locateAnnotation(comment)
	if (located === undefined) return undefined
	return {
		...(located.version === undefined ? {} : { version: located.version.text }),
		keys: located.keys.map((key) => ({ key: key.key, items: key.items.map((item) => item.text) })),
		...(located.malformed === undefined ? {} : { malformed: located.malformed.map((part) => part.text) }),
	}
}

type LocatedKey = {
	key: string
	keySpan: AnnotationItemSpan
	colon: AnnotationItemSpan
	/** The value as written, commas included, without the space around it. */
	value: AnnotationItemSpan
	items: AnnotationItemSpan[]
	commas: AnnotationItemSpan[]
}

type Located = {
	tag: AnnotationItemSpan
	open: AnnotationItemSpan
	close: AnnotationItemSpan
	semicolons: AnnotationItemSpan[]
	version?: AnnotationItemSpan
	keys: LocatedKey[]
	malformed?: AnnotationItemSpan[]
}

function locateAnnotation(comment: string): Located | undefined {
	const located = locateTagged(comment)
	if (located === undefined || (located.keys.length === 0 && located.version === undefined)) return undefined
	return located
}

/** The parts of a tagged comment, whether or not any can be read, or `undefined` when it is not tagged. */
export function locateTagged(comment: string): Located | undefined {
	const bodyAt = annotationBodyAt(comment)
	if (bodyAt === undefined) return undefined
	const keys: LocatedKey[] = []
	const malformed: AnnotationItemSpan[] = []
	let version: AnnotationItemSpan | undefined
	const parts = splitAt(bodyAt.body, ';', bodyAt.offset)
	const semicolons = marksAt(bodyAt.body, ';', bodyAt.offset)
	for (const [index, part] of parts.entries()) {
		if (part.text.trim() === '') continue
		const colon = part.text.indexOf(':')
		if (colon < 0) {
			if (index === 0 && version === undefined && versionPattern.test(part.text.trim())) {
				version = trimmedSpan(part)
				continue
			}
			malformed.push(trimmedSpan(part))
			continue
		}
		const rawKey = part.text.slice(0, colon)
		const keyLead = rawKey.length - rawKey.trimStart().length
		const key = rawKey.trim()
		const keySpan = { text: key, start: part.start + keyLead, end: part.start + keyLead + key.length }
		const value = part.text.slice(colon + 1)
		// A declaration of a short key names one target, so a comma in its URL is part of it, unless whitespace follows (instruction-
		// model/imports R6). Only the comment that carries the version declares one.
		const oneUrl = version !== undefined && declaresShortKey(key) && oneUrlPattern.test(value.trim())
		// A call in `extends` is written in brackets, whose commas are its own (design D17).
		const calls = key === 'extends'
		const commas = (oneUrl ? [] : commaOffsets(value, calls)).map((at) => {
			const start = part.start + colon + 1 + at
			return { text: ',', start, end: start + 1 }
		})
		const items = (oneUrl ? [{ text: value, start: 0 }] : splitCommas(value, calls))
			.map((item) => ({ text: item.text, start: part.start + colon + 1 + item.start }))
			.map((item) => {
				const lead = item.text.length - item.text.trimStart().length
				const text = item.text.trim()
				return { text, start: item.start + lead, end: item.start + lead + text.length }
			})
			.filter((item) => item.text !== '')
		if (!keyPattern.test(key) || items.length === 0) {
			malformed.push(trimmedSpan(part))
			continue
		}
		keys.push({
			key,
			keySpan,
			colon: { text: ':', start: part.start + colon, end: part.start + colon + 1 },
			value: trimmedSpan({ text: value, start: part.start + colon + 1 }),
			items,
			commas,
		})
	}
	const lead = comment.length - comment.trimStart().length
	const text = comment.trim()
	return {
		tag: { text: 'ail', start: bodyAt.offset - 3, end: bodyAt.offset },
		open: { text: '<!--', start: lead, end: lead + 4 },
		close: { text: '-->', start: lead + text.length - 3, end: lead + text.length },
		semicolons,
		...(version === undefined ? {} : { version }),
		keys,
		...(malformed.length === 0 ? {} : { malformed }),
	}
}

/** `annotationBody`, plus the offset of that body in `comment`. */
function annotationBodyAt(comment: string): { body: string; offset: number } | undefined {
	const lead = comment.length - comment.trimStart().length
	const text = comment.trim()
	if (!text.startsWith('<!--') || !text.endsWith('-->') || text.length < 7) return undefined
	const innerRaw = text.slice(4, -3)
	const innerLead = innerRaw.length - innerRaw.trimStart().length
	const inner = innerRaw.trimStart()
	if (!tagPattern.test(inner)) return undefined
	return { body: inner.slice(3), offset: lead + 4 + innerLead + 3 }
}

function trimmedSpan(part: { text: string; start: number }): AnnotationItemSpan {
	const lead = part.text.length - part.text.trimStart().length
	const text = part.text.trim()
	return { text, start: part.start + lead, end: part.start + lead + text.length }
}

function marksAt(value: string, mark: string, offset: number): AnnotationItemSpan[] {
	const spans: AnnotationItemSpan[] = []
	let cursor = 0
	while (cursor < value.length) {
		const at = value.indexOf(mark, cursor)
		if (at < 0) break
		spans.push({ text: mark, start: offset + at, end: offset + at + mark.length })
		cursor = at + mark.length
	}
	return spans
}

function splitAt(value: string, mark: string, offset: number): { text: string; start: number }[] {
	const parts: { text: string; start: number }[] = []
	let cursor = 0
	while (cursor <= value.length) {
		const at = value.indexOf(mark, cursor)
		const end = at < 0 ? value.length : at
		parts.push({ text: value.slice(cursor, end), start: offset + cursor })
		if (at < 0) break
		cursor = end + mark.length
	}
	return parts
}

/**
 * Writes annotations as the one comment format writes for their element (instruction-format R1, R10, R20, R27): the
 * version, then the keys in canonical order, `id`, `depends`, then the rest as written. Used wherever a comment is
 * written: format, enhance, and composition.
 */
export function renderAnnotation(annotations: readonly Annotation[]): string {
	const version = annotations.find((one) => one.version !== undefined)?.version
	const keys: AnnotationKey[] = []
	// One `depends` holds every list, and a record that two agree on is written once (design D16).
	for (const { key, items } of annotations.flatMap((one) => one.keys)) {
		const held = mergedKeys.includes(key) ? keys.find((one) => one.key === key) : undefined
		if (held && key === 'depends') held.items.push(...items)
		else if (held?.items.join(', ') !== items.join(', ')) keys.push({ key, items: [...items] })
	}
	const rank = (key: string) => {
		const canonical = ['depends', 'plugin', 'seal', 'from'].indexOf(key)
		return canonical === -1 ? 4 : canonical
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

/**
 * Where the commas that separate items sit in a value: every one but those inside braces, such as `#{R1, R2}`, and, with
 * `brackets`, those inside square brackets, such as `[combine, house]`.
 */
function commaOffsets(value: string, brackets = false): number[] {
	const offsets: number[] = []
	let depth = 0
	for (let at = 0; at < value.length; at++) {
		if (brackets && value[at] === '[') depth++
		else if (brackets && value[at] === ']') depth = Math.max(0, depth - 1)
		else if (value[at] === ',' && depth === 0) offsets.push(at)
		// A brace that is not closed is a plain character.
		else if (value[at] === '{') at = Math.max(at, value.indexOf('}', at))
	}
	return offsets
}

/** A value cut at the commas that separate its items, untrimmed, each part with its offset. */
export function splitCommas(value: string, brackets = false): { text: string; start: number }[] {
	const cuts = [-1, ...commaOffsets(value, brackets), value.length]
	return cuts.slice(1).map((end, index) => {
		const start = (cuts[index] as number) + 1
		return { text: value.slice(start, end), start }
	})
}

/** Splits a value into its trimmed, non-empty items. */
export function splitItems(value: string): string[] {
	return splitCommas(value)
		.map((item) => item.text.trim())
		.filter((item) => item !== '')
}

/** The keys a tagged comment writes, each with its items, whether or not the comment opts in or is placed. */
export const readAnnotationParts = (comment: string): { key: string; values: string[] }[] =>
	(locateTagged(comment)?.keys ?? []).map(({ key, items }) => ({ key, values: items.map(({ text }) => text) }))

/** A key as the grammar writes it: one `name`, or a tool name and a key name. */
export type InstructionKeyForm = { names: string[] }

/** Reads a key into its one or two names, or `undefined` when it is not one. */
export function parseKey(key: string): InstructionKeyForm | undefined {
	if (!keyPattern.test(key)) return undefined
	return { names: key.split('.') }
}

/** The key text `parseKey` read. */
export function formatKey(key: InstructionKeyForm): string {
	return key.names.join('.')
}

/** Whether a key is another tool's: exactly `<tool>.<key>` (instruction-model K14). A bare key belongs to the language. */
export const isPrefixedKey = (key: string) => parseKey(key)?.names.length === 2

/** Whether an annotation holds only tools' keys, so it is a tool's comment and none of the language (design D16). */
export const isToolOnly = ({ version, keys }: Annotation) =>
	version === undefined && keys.every(({ key }) => isPrefixedKey(key))

/**
 * Whether a key may be added to a comment (design D16): a bare key to the language's comment, and a tool's key to a
 * comment that holds only that tool's keys.
 */
export function takesKey(annotation: Annotation, key: string): boolean {
	if (!isPrefixedKey(key)) return !isToolOnly(annotation)
	const tool = key.slice(0, key.indexOf('.') + 1)
	return isToolOnly(annotation) && annotation.keys.every((one) => one.key.startsWith(tool))
}

/** The reserved syntax a key uses (a quoted item), which the reader keeps as plain text. */
export function reservedSyntax(key: AnnotationKey): string[] {
	const quoted = key.items.find((item) => item.startsWith('"') || item.startsWith("'"))
	return quoted === undefined ? [] : [`the quoted item \`${quoted}\``]
}

/** The keys two comments of one block may both write: lists that add up, and records that must agree. */
export const mergedKeys: readonly string[] = ['depends', 'from', 'seal', 'plugin']

/** What a comment can describe: the file, a section, or an entry. */
export type AnnotationPlace = 'file' | 'section' | 'entry'

/** The keys the language defines, each with what a comment that holds it may describe. Completion suggests from this list. */
export const languageKeys = {
	depends: ['file', 'section', 'entry'],
	plugin: ['section'],
	seal: ['section', 'entry'],
	from: ['section', 'entry'],
	extends: ['file'],
	remove: ['section'],
	over: ['section', 'entry'],
} as const satisfies Record<string, readonly AnnotationPlace[]>

export type LanguageKey = keyof typeof languageKeys

/** The keys that only say how one file is written over another: the reader takes them wherever they are written. */
const overrideKeys: readonly string[] = ['remove', 'over']

/** The keys the language defines, which the reader acts on: one kept as a key is misplaced. A bare key of any other name is reserved for it (D4). */
export const coreKeys: readonly string[] = Object.keys(languageKeys).filter((key) => !overrideKeys.includes(key))

/** The comment without a key, the one that holds `item` when given, or nothing when it holds no other part. */
export function withoutKey(comment: string, key: string, item?: string): string {
	const parsed = parseAnnotation(comment)
	const frame = annotationFrameSpans(comment)
	const span =
		annotationItemSpans(comment)?.[
			parsed?.keys.findIndex((one) => one.key === key && (item === undefined || one.items.includes(item))) ?? -1
		]
	if (!parsed || !frame || !span) return comment
	if (parsed.keys.length === 1 && parsed.version === undefined && !parsed.malformed?.length) return ''
	const start = span.keySpan.start
	const end = span.items.at(-1)?.end ?? span.keySpan.end
	const after = frame.semicolons.find((mark) => mark.start >= end)
	if (after) return `${comment.slice(0, start)}${comment.slice(after.end).trimStart()}`
	const before = frame.semicolons.filter((mark) => mark.end <= start).at(-1)
	return `${comment.slice(0, before?.start ?? start)}${comment.slice(end)}`
}

/** The comment with the key set: its value replaced where it stands, or the key added as the last one. */
export function withKey(comment: string, key: string, value: string): string {
	const at = parseAnnotation(comment)?.keys.findIndex((one) => one.key === key) ?? -1
	const items = annotationItemSpans(comment)?.[at]?.items ?? []
	const first = items[0]
	const last = items.at(-1)
	if (first && last) return `${comment.slice(0, first.start)}${value}${comment.slice(last.end)}`
	const close = annotationFrameSpans(comment)?.close.start ?? comment.length
	const body = comment.slice(0, close).trimEnd()
	return `${body}${body.endsWith(';') ? '' : ';'} ${key}: ${value}${comment.slice(body.length)}`
}
