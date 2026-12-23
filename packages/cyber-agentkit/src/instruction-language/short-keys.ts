import { type Annotation, annotationItemSpans, annotationMalformedSpans, splitItems } from './annotations.js'
import type { FrontMatterDeclaration } from './front-matter.js'
import type { InstructionDeclaration, InstructionEdge, InstructionProblem } from './instruction-model.js'
import { type InstructionTarget, parseTarget } from './parse-target.js'
import { referenceImplementsPattern } from './record-keys.js'
import { isUrl, pathFrom } from './resolve-edges.js'
import { formatAddress } from './section-address.js'

/** A short key: letters, digits, and `-`, starting with a letter, so a name with a `.` or a `/` is always a path. */
const shortKeyPattern = /^[A-Za-z][A-Za-z0-9-]*$/
const assetPrefix = 'asset:'

/** A declaration as the file writes it, before anything is made of its target (instruction-model K18). */
export type WrittenDeclaration = {
	/** Absent for the reference system's own line, which gives the target no short key (instruction-model/imports R14). */
	key?: string
	kind: InstructionDeclaration['kind']
	/** The key as written, such as `ail.imports.ctl`, for a message. */
	written: string
	/** Its value; anything but a string names no target. */
	value: unknown
	line: number
}

/** What a file's short keys stand for: each usable declaration by its key, and nothing for one that cannot be used. */
export type ShortKeys = ReadonlyMap<string, InstructionDeclaration | undefined>

/** The declaration a key writes, `imports.<key>` or `implements.<key>`, or `undefined` when it is another key. */
function declarationOf(key: string): (Pick<WrittenDeclaration, 'kind'> & { key: string }) | undefined {
	const match = /^(imports|implements)\.(.*)$/s.exec(key)
	if (match === null) return undefined
	return { kind: match[1] === 'imports' ? 'import' : 'implements', key: match[2] as string }
}

/**
 * The declarations in the `metadata` map of front matter, in its order. `spans` are where the text writes them, for
 * their lines: `lineAt` answers the line of an offset. One the text does not write, as in front matter given from outside
 * it, is on line 1.
 */
export function frontMatterDeclarations(
	metadata: Record<string, unknown>,
	spans: readonly FrontMatterDeclaration[],
	lineAt: (offset: number) => number,
): WrittenDeclaration[] {
	return Object.entries(metadata).flatMap(([written, value]) => {
		const found = written.startsWith('ail.') ? declarationOf(written.slice('ail.'.length)) : undefined
		if (found === undefined) return []
		const span = spans.find(({ key }) => key === written)
		return [{ ...found, written, value, line: span === undefined ? 1 : lineAt(span.keySpan.start) }]
	})
}

/** Whether a part of an opt-in comment declares a short key: `imports.` or `implements.`, whatever follows the dot. */
export const declaresShortKey = (part: string) => declarationOf(part) !== undefined

/** The declarations in an opt-in comment that starts on `line`, in its order, those whose key the language cannot read included. */
export function commentDeclarations(comment: string, line: number): WrittenDeclaration[] {
	const lineOf = (offset: number) => line + comment.slice(0, offset).split('\n').length - 1
	const read = (annotationItemSpans(comment) ?? []).map(({ key, keySpan, items }) => ({
		key,
		value: items.map(({ text }) => text).join(', '),
		at: keySpan.start,
	}))
	const unread = (annotationMalformedSpans(comment) ?? []).map(({ text, start }) => {
		const colon = text.indexOf(':')
		return {
			key: (colon < 0 ? text : text.slice(0, colon)).trim(),
			value: colon < 0 ? '' : text.slice(colon + 1).trim(),
			at: start,
		}
	})
	return [...read, ...unread]
		.sort((a, b) => a.at - b.at)
		.flatMap(({ key, value, at }) => {
			const found = declarationOf(key)
			return found === undefined ? [] : [{ ...found, written: key, value, line: lineOf(at) }]
		})
}

/** The keys of an opt-in comment that are a tool's, such as `sdd.state`: each belongs in a comment of its own. */
export const toolKeysOf = (annotation: Annotation): string[] =>
	annotation.keys.map(({ key }) => key).filter((key) => key.includes('.') && !declaresShortKey(key))

/** The reference system's own line that says what a reference implements, `<id>@<version>` (instruction-model/imports R14). */
export function referenceImplements(front: Record<string, unknown>, line: number): WrittenDeclaration[] {
	const value = front['implements']
	if (typeof value !== 'string' || !referenceImplementsPattern.test(value.trim())) return []
	return [{ kind: 'implements', written: 'implements', value: `ref:${value.trim()}`, line }]
}

/** What the target of a declaration names, or why it names no one whole target. */
function readTarget(
	{ kind, value }: WrittenDeclaration,
	from: string,
	keys: ReadonlySet<string>,
): Omit<InstructionDeclaration, 'key' | 'kind' | 'line'> | { why: string; version?: true } {
	if (typeof value !== 'string') return { why: 'its value is not one target written as a string' }
	const target = value.trim()
	if (target === '') return { why: 'it names no target' }
	// In a URL a comma with no whitespace after it is part of the URL.
	if (isUrl(target) ? /,\s/.test(target) : splitItems(target).length > 1)
		return { why: 'it names a list, and a short key stands for one target' }
	if (target.startsWith(assetPrefix)) {
		const name = target.slice(assetPrefix.length)
		if (name === '') return { why: 'it names no asset' }
		if (name.includes('#')) return { why: 'it has an address, which goes where the short key is used' }
		return { target, parsed: { kind: 'asset', name }, status: 'unchecked' }
	}
	const parsed = parseTarget(target)
	// A fragment is part of a URL, whatever its form (R7).
	if (parsed.kind === 'url') return { target, parsed, status: 'unchecked' }
	if (target.includes('#')) return { why: 'it has an address, which goes where the short key is used' }
	if (parsed.kind === 'path') {
		if (keys.has(target))
			return { why: `it names the short key \`${target}\`; write \`./${target}\` for the file of that name` }
		return { target, parsed, path: pathFrom(from, target), status: 'unchecked' }
	}
	if (parsed.kind !== 'reference') return { why: 'it names no target' }
	const at = parsed.name.lastIndexOf('@')
	const name = at < 0 ? parsed.name : parsed.name.slice(0, at)
	if (name === '') return { why: 'it names no reference' }
	const version = at < 0 ? undefined : parsed.name.slice(at + 1)
	if (version !== undefined && kind === 'import')
		return { why: `it names the version \`${version}\` of a reference`, version: true }
	if (version !== undefined && !/^\d+$/.test(version))
		return { why: `the version \`${version}\` of the reference is not a number` }
	return {
		target,
		parsed: { ...parsed, name },
		reference: name,
		...(version === undefined ? {} : { version }),
		status: 'unchecked',
	}
}

/**
 * Reads the declarations of a file (instruction-model/imports R3, R4, R6, R9, R13): those the model lists, what each
 * short key stands for, and the problems. A key is judged by its first declaration, so a use of one whose first
 * declaration cannot be used names nothing. A target may name a key declared after it, so all of them are given at once.
 */
export function readDeclarations(
	written: readonly WrittenDeclaration[],
	from: string,
): { declarations: InstructionDeclaration[]; keys: ShortKeys; problems: InstructionProblem[] } {
	const declarations: InstructionDeclaration[] = []
	const keys = new Map<string, InstructionDeclaration | undefined>()
	const problems: InstructionProblem[] = []
	const lines = new Map<string, number>()
	const names = new Set(written.flatMap(({ key }) => (key === undefined ? [] : [key])))
	for (const one of written) {
		const { key, kind, line } = one
		const problem = (code: InstructionProblem['code'], message: string) => problems.push({ code, message, line })
		if (key !== undefined && !shortKeyPattern.test(key)) {
			problem(
				'invalid-short-key',
				`\`${one.written}\` declares no short key: \`${key}\` is not letters, digits, and \`-\` that start with a letter`,
			)
			continue
		}
		const first = key === undefined ? undefined : lines.get(key)
		if (first !== undefined) {
			problem(
				'duplicate-short-key',
				`the short key \`${key}\` is already declared on line ${first}, so \`${one.written}\` is not read`,
			)
			continue
		}
		if (key !== undefined) lines.set(key, line)
		const target = readTarget(one, from, names)
		if ('why' in target) {
			if (target.version)
				problem(
					'import-version',
					`\`${one.written}\` cannot be used: ${target.why}, which only an \`implements\` declaration may name`,
				)
			else problem('invalid-declaration', `\`${one.written}\` cannot be used: ${target.why}`)
			if (key !== undefined) keys.set(key, undefined)
			continue
		}
		if (target.parsed.kind === 'asset')
			problem(
				'unsupported-asset',
				`\`${one.written}\` names the asset \`${target.parsed.name}\`, and an asset is not supported yet, so nothing checks it or a use of it`,
			)
		const declaration: InstructionDeclaration = { ...(key === undefined ? {} : { key }), kind, ...target, line }
		declarations.push(declaration)
		if (key !== undefined) keys.set(key, declaration)
	}
	return { declarations, keys, problems }
}

/** The short key a target is written with, declared in the file: the name before its `#`, or the whole of it. */
export function shortKeyOf(target: string, keys: Pick<ShortKeys, 'has'>): string | undefined {
	const hash = target.indexOf('#')
	const name = hash < 0 ? target : target.slice(0, hash)
	return keys.has(name) ? name : undefined
}

/** Whether a use of the key may add an address of any form, as its target is no file and no reference (R7, R9). */
export function takesAnyAddress(name: string, keys: ShortKeys): boolean {
	const kind = keys.get(name)?.parsed.kind
	return kind === 'url' || kind === 'asset'
}

/** What a target written in the file at `from` names, before anything has looked for it: a short key first (R1, R2). */
export function namedBy(
	target: string,
	from: string,
	keys: ShortKeys,
): Pick<
	InstructionEdge,
	'target' | 'key' | 'standsFor' | 'parsed' | 'path' | 'reference' | 'id' | 'status' | 'reason'
> {
	const key = shortKeyOf(target, keys)
	if (key === undefined) return { target, ...named(target, parseTarget(target), from) }
	const declared = keys.get(key)
	if (declared === undefined)
		return {
			target,
			key,
			path: target,
			parsed: parseTarget(target),
			status: 'unresolved',
			reason: 'unusable-short-key',
		}
	const address = target.slice(key.length)
	const standsFor = `${declared.reference === undefined ? declared.target : `ref:${declared.reference}`}${address}`
	const parsed = declared.parsed.kind === 'asset' ? declared.parsed : parseTarget(standsFor)
	const use = { target, key, standsFor, ...named(standsFor, parsed, from) }
	// The URL has its fragment already, so the address would be a second one (R7).
	return parsed.kind === 'url' && address !== '' && declared.target.includes('#')
		? { ...use, status: 'unresolved', reason: 'second-fragment' }
		: use
}

function named(
	target: string,
	parsed: InstructionTarget,
	from: string,
): Pick<InstructionEdge, 'parsed' | 'path' | 'reference' | 'id' | 'status' | 'reason'> {
	if (parsed.kind === 'url' || parsed.kind === 'asset') return { path: target, parsed, status: 'unchecked' }
	const reference = parsed.kind === 'reference'
	return {
		parsed,
		path: reference ? target : parsed.file === '' ? from : pathFrom(from, parsed.file),
		...(reference && parsed.name !== '' ? { reference: parsed.name } : {}),
		...(parsed.address === undefined || parsed.invalid ? {} : { id: formatAddress(parsed.address) }),
		...(parsed.invalid ? { status: 'unresolved', reason: 'invalid-target' } : { status: 'unchecked' }),
	}
}
