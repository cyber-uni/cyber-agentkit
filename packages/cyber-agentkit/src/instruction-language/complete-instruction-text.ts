// What to suggest at a place in one file. Where the place is, is asked of the reader itself: the text is read once with a
// stand-in where the suggestion would go, and nothing is suggested unless the reader reads the stand-in there.
import { type AnnotationPlace, type LanguageKey, languageKeys, readAnnotationParts } from './annotations.js'
import {
	type InstructionFolderList,
	type InstructionTypedPath,
	isTypedPath,
	pathNameEnd,
	paths,
} from './complete-instruction-path.js'
import { declarationWords } from './declaration-keys.js'
import { frontMatterBlock } from './front-matter.js'
import { identifierGrammar } from './identifier.js'
import type { InstructionEntry, InstructionModel, InstructionSection } from './instruction-model.js'
import { type InstructionLayout, readInstructionLayout } from './parse-instruction-file.js'
import { targetMembers } from './parse-target.js'
import { markSource } from './qualifiers.js'
import { itemColumn, listMarkerPattern } from './read-markdown.js'
import { addressMatcher } from './section-address.js'
import { normalizedText } from './source-text.js'
import { type StatementState, settledStates, sourcedStates, statementStates } from './states.js'

/** A replacement of the text from `start` to `end`, offsets into the text as `normalizeInstructionText` gives it. */
export type InstructionCompletionEdit = { start: number; end: number; text: string }

/** One suggestion. `text` replaces the edit's range as it is; `snippet` does so for an editor that reads snippets. */
export type InstructionCompletion = InstructionCompletionEdit & {
	kind: 'id' | 'key' | 'state' | 'file' | 'folder'
	label: string
	/** The heading or the first words of what an id names, or what a key or a state means. */
	detail: string
	/** What an editor matches the typed text of the range against. */
	filterText: string
	/** `text` with tab stops, in the snippet syntax of the Language Server Protocol; absent when there is none. */
	snippet?: string
	/** A change elsewhere in the file that goes with it, such as the `from` a state needs. */
	also?: InstructionCompletionEdit
}

/** The characters after which an editor should ask again. */
export const completionTriggers = ['#', ':', ';', ',', '{', '(', ' ', '.', '/'] as const

const probeId = 'zz-probe'
const probeFile = 'zz-probe.md'
/** The characters of an address after the cursor: punctuation around it, a range's `..`, and a closing `-->` are none. */
const idRun = /^(?:[\p{L}\p{M}\p{N}\p{Pc}]|-(?!-?>)|[./:](?=[\p{L}\p{N}]))*/u

type Read = { model: InstructionModel; layout: InstructionLayout }

type Place = {
	source: string
	offset: number
	path: string
	list: InstructionFolderList | undefined
	read: (start: number, end: number, stand: string) => Read | undefined
}

/**
 * The suggestions at `offset` of the text of one file: the ids it declares after `[#` and after `#` in `depends`, the
 * keys an `ail` comment or the front matter takes there, the states after a bold ID, and, with `list`, the files and
 * folders where a path goes. None for a file that does not opt in, and none where the reader would not read it, such as
 * in code. It reads no other file, and no folder but through `list`.
 */
export function completeInstructionText(
	text: string,
	path: string,
	offset: number,
	list?: InstructionFolderList,
): InstructionCompletion[] {
	const source = normalizedText(text)
	const place: Place = {
		source,
		offset,
		path,
		list,
		read: (start, end, stand) => readInstructionLayout(source.slice(0, start) + stand + source.slice(end), path),
	}
	const front = frontMatterBlock(source)
	if (front) {
		const lines = source.slice(0, offset).split('\n').length
		if (lines <= front.lines) return lines > 1 && lines < front.lines ? inFrontMatter(place) : []
	}
	const open = source.lastIndexOf('<!--', offset - 1)
	const commented = open >= 0 && offset >= open + 4 && !source.slice(open + 4, offset).includes('-->')
	const found = commented ? inComment(place, open) : []
	// A `<!--` in a code span opens no comment, and the reader reads no mention or state inside a real one.
	return found.length > 0 ? found : [...mentions(place), ...states(place)]
}

const lineStartOf = (source: string, offset: number) => source.lastIndexOf('\n', offset - 1) + 1
const lineEndOf = (source: string, offset: number) => {
	const at = source.indexOf('\n', offset)
	return at < 0 ? source.length : at
}

/** Whether the reader reads a target in the model: an edge, or a declaration of a short key. */
const reads = ({ model }: Read, target: string) =>
	model.edges.some((edge) => edge.target === target) || !!model.declarations?.some((one) => one.target === target)

/** The files and folders for a typed path, when the reader reads a path written there. */
function pathsAt(
	place: Place,
	typed: InstructionTypedPath,
	probe: (start: number, end: number) => Read | undefined,
	read: (found: Read) => boolean = (found) => reads(found, probeFile),
): InstructionCompletion[] {
	const { source, path, list } = place
	if (!list || !isTypedPath(source.slice(typed.start, typed.offset))) return []
	const found = probe(typed.start, pathNameEnd(source, typed.offset, typed.mention))
	if (!found || !read(found)) return []
	return paths(source, found.model.path || path, list, typed).map((one) => ({ ...one, detail: '' }))
}

/** Where the id typed around the cursor ends. */
const idEnd = (source: string, offset: number) => offset + (idRun.exec(source.slice(offset))?.[0].length ?? 0)

/** The shortest address that names each id the file declares, and what it is called. */
function declared(model: InstructionModel, source: string) {
	const match = addressMatcher(model)
	const shortest = (kind: 'section' | 'entry', index: number, paths: (string | undefined)[]) => {
		for (const path of paths) {
			const parts = path?.split('/') ?? []
			for (let count = 1; count <= parts.length; count++) {
				const address = parts.slice(-count).join('/')
				const found = match(address)
				if (found.status === 'found' && found.kind === kind && found.index === index) return address
			}
		}
		return undefined
	}
	const of = (kind: 'section' | 'entry', one: InstructionSection | InstructionEntry, index: number) => {
		const address = one.id === undefined ? undefined : shortest(kind, index, [one.idPath, one.anchorPath])
		if (address === undefined) return []
		const detail = kind === 'section' ? (one as InstructionSection).heading : firstWords(source, one.range.start)
		return [{ address, detail, kind, index, at: one.range.start }]
	}
	return [
		...model.sections.flatMap((one, index) => of('section', one, index)),
		...(model.entries ?? []).flatMap((one, index) => of('entry', one, index)),
	].sort((a, b) => a.at - b.at)
}

const leading = new RegExp(`^\\*\\*${identifierGrammar}\\*\\*[.:)|\\u2014]?\\s*(?:${markSource})?\\s*`)

function firstWords(source: string, start: number) {
	const line = source.slice(start, lineEndOf(source, start)).replace(listMarkerPattern, '').trim()
	const words = line.replace(leading, '')
	return words.length > 60 ? `${words.slice(0, 59).trimEnd()}…` : words
}

/** The declared ids, without those in `taken`, each replacing `start` to `end` with its address between `before` and `after`. */
function ids(
	{ model }: Read,
	source: string,
	/** `at` is where the typed id starts: what is between `start` and it is written again, and the editor matches it. */
	{ start, end, at = start }: { start: number; end: number; at?: number },
	{ before = '', after = '' },
	taken: { addresses: ReadonlySet<string>; holder?: { kind: 'section' | 'entry'; index: number } } = {
		addresses: new Set(),
	},
): InstructionCompletion[] {
	return declared(model, source)
		.filter(
			(one) =>
				!taken.addresses.has(one.address) && !(taken.holder?.kind === one.kind && taken.holder.index === one.index),
		)
		.map((one) => ({
			kind: 'id' as const,
			label: one.address,
			detail: one.detail,
			start,
			end,
			text: `${before}${one.address}${after}`,
			filterText: `${source.slice(start, at)}${one.address}`,
		}))
}

function mentions(place: Place): InstructionCompletion[] {
	const { source, offset, read } = place
	const before = source.slice(lineStartOf(source, offset), offset)
	const path = /\[([^\s[\]{}#,]*[/\\][^\s[\]{}#,]*)$/.exec(before)?.[1]
	if (path !== undefined) {
		const written = `${probeFile}#${probeId}`
		return pathsAt(
			place,
			{ start: offset - path.length, offset, mention: true },
			(start, end) => read(start, end, source.startsWith(']', end) ? written : `${written}]`),
			({ model }) => !!model.mentions?.some(({ target }) => target === written),
		)
	}
	const typed = /\[#(\{(?:[^{}[\]]*,[ \t]*)?)?([^\s[\]{}#,]*)$/.exec(before)
	if (typed === null) return []
	const [, group, partial = ''] = typed
	const start = offset - partial.length
	const end = idEnd(source, offset)
	const next = source.slice(end)
	const brace = group !== undefined && !/^[ \t]*[,}]/.test(next) ? '}' : ''
	// A bracket the editor paired stays where it is.
	const closed = group !== undefined ? /^[^[\]\n]*\]/.test(next) : next.startsWith(']')
	const after = `${brace}${closed ? '' : ']'}`
	const probe = read(start, end, `${probeId}${after}`)
	if (!probe?.model.mentions?.some(({ id }) => id === probeId)) return []
	return ids(probe, source, { start, end }, { after })
}

/** The sentence a key is shown with. */
const keyDetails: Record<LanguageKey, string> = {
	depends: 'what this relies on',
	plugin: "a plugin's claim on the section",
	seal: 'a fingerprint of the text it covers',
	from: 'who or what a state came from',
	extends: 'the files this one is laid over',
	remove: 'rules of the file below to leave out',
	over: 'a fingerprint of the rule below that this replaces',
}

/** The value written with a key: one the check accepts, with tab stops for what only the writer knows. */
type Value = { text: string; snippet?: string }

const stop = (before: string, holder: string, after = ''): Value => ({
	text: `${before}${holder}${after}`,
	snippet: `${before}\${1:${holder}}${after}`,
})

/** A target to start `depends` from: one of the file's ids, else a reference, which the check of one file does not look for. */
function target(found: readonly string[], quote = ''): Value {
	const [first] = found
	if (first === undefined) return stop(`${quote}ref:`, 'name', quote)
	return {
		text: `${quote}#${first}${quote}`,
		snippet: `${quote}\${1|${found.map((address) => `#${address}`).join(',')}|}${quote}`,
	}
}

function key(
	label: string,
	detail: string,
	range: { start: number; end: number },
	{ lead = '', value, tail = '' }: { lead?: string; value?: Value & { name?: Value }; tail?: string },
): InstructionCompletion {
	// A declaration's own name is a tab stop too, numbered before its value's.
	const name = value?.name
	const written = (snippet: boolean) => {
		const shown = `${label}${snippet ? (name?.snippet ?? '') : (name?.text ?? '')}`
		if (value === undefined) return `${lead}${shown}${tail}`
		const holds = snippet ? (value.snippet ?? value.text) : value.text
		return `${lead}${shown}: ${name && snippet ? holds.replace('{1:', '{2:') : holds}${tail}`
	}
	const text = written(false)
	const snippet = written(true)
	return {
		kind: 'key',
		label,
		detail,
		...range,
		filterText: label,
		text,
		...(snippet === text ? {} : { snippet }),
	}
}

function inComment(place: Place, open: number): InstructionCompletion[] {
	const { source, offset, read } = place
	const close = source.indexOf('-->', offset)
	const nextOpen = source.indexOf('<!--', offset)
	const closed = close >= 0 && (nextOpen < 0 || nextOpen > close)
	const body = source.slice(open + 4, offset)
	const tag = /^\s*ail\s+/.exec(body)
	if (!tag) return []
	const parts = body.slice(tag[0].length).split(';')
	const part = parts.at(-1) as string
	const rest = source.slice(offset, closed ? close : lineEndOf(source, offset))
	const shut = closed ? '' : ' -->'
	/** Where the edit ends: an editor that pairs `<` with `>` leaves a `>` behind an open comment, which goes with it. */
	const through = (end: number) => {
		const lineEnd = lineEndOf(source, end)
		return !closed && /^[ \t]*>[ \t]*$/.test(source.slice(end, lineEnd)) ? lineEnd : end
	}
	/** The comment's text with `stand` where `start` to `end` is, closed when the writer has not closed it. */
	const probe = (start: number, end: number, stand: string) => read(start, end, `${stand}${shut}`)
	const commentAt = (found: Read) =>
		found.layout.comments.find(({ start }) => start === source.slice(0, open).split('\n').length - 1)

	const depends = /^\s*depends\s*:\s*(?:[^;]*,)?\s*#(\{(?:[^{}]*,\s*)?)?([^\s#{},]*)$/.exec(part)
	if (depends) {
		const [, group, partial = ''] = depends
		const start = offset - partial.length
		const after = idEnd(source, offset)
		const brace = group !== undefined && !/^[ \t]*[,}]/.test(source.slice(after)) ? '}' : ''
		const end = through(after)
		const found = probe(start, end, `${probeId}${brace}`)
		const at = found && commentAt(found)?.target
		if (!found || !at) return []
		const section = at.kind === 'section' ? at.section : undefined
		const entry = at.kind === 'entry' ? at.entry : undefined
		const held = found.model.edges.filter(
			(edge) => edge.entry === entry && (entry !== undefined || edge.section === section),
		)
		if (!held.some(({ id }) => id === probeId)) return []
		return ids(
			found,
			source,
			{ start, end },
			{ after: `${brace}${shut}` },
			{
				addresses: new Set(held.flatMap(({ id }) => id ?? [])),
				...(entry !== undefined
					? { holder: { kind: 'entry', index: entry } }
					: section !== undefined
						? { holder: { kind: 'section', index: section } }
						: {}),
			},
		)
	}

	const valued = /^\s*(depends|extends|(?:imports|implements)\.[A-Za-z0-9-]+)\s*:(.*)$/s.exec(part)
	if (valued) {
		const [, name, value = ''] = valued
		// The item being typed: what follows the last mark that parts items, and the space after it.
		const item = /[^,[]*$/.exec(value)?.[0].trimStart() ?? ''
		const opened = value.slice(0, value.length - item.length).trimEnd()
		// The first word of a call names a function.
		if (name === 'extends' && opened.endsWith('[')) return []
		const open = value.split('[').length - value.split(']').length
		const unclosed = (end: number) => ']'.repeat(Math.max(0, open - (/^[^;]*?\]/.test(source.slice(end)) ? open : 0)))
		return pathsAt(place, { start: offset - item.length, offset }, (start, end) =>
			probe(start, end, `${probeFile}${unclosed(end)}`),
		)
	}

	// A version is followed by `;` before a key.
	const typing = /^(\s*)([A-Za-z][A-Za-z0-9.-]*)?$/.exec(part)
	if (!typing) return []
	const start = offset - (typing[2]?.length ?? 0)
	const end = through(offset + (/^[A-Za-z0-9.-]*/.exec(rest)?.[0].length ?? 0))
	const after = source.slice(end, closed ? close : lineEndOf(source, end))
	const separated = /^\s*(;|$)/.test(after)
	const renaming = /^\s*:/.test(after)
	const found = probe(start, end, renaming ? probeId : `${probeId}: x${separated ? '' : ';'}`)
	const comment = found && commentAt(found)
	const at = comment?.target
	if (!found || !comment || !at) return []
	const written = readAnnotationParts(comment.text).filter(({ key }) => key !== probeId)
	const lead = source[start - 1] === ';' ? ' ' : ''
	const tail = renaming ? '' : `${separated ? '' : ';'}${closed ? (source.startsWith('-->', end) ? ' ' : '') : shut}`
	const range = { start, end }
	const { sections, entries = [] } = found.model
	const section = at.kind === 'section' ? sections[at.section] : undefined
	const entry = at.kind === 'entry' ? entries[at.entry] : undefined
	const offered = declared(found.model, source)
		.filter(
			(one) =>
				!(at.kind === 'section' && one.kind === 'section' && one.index === at.section) &&
				!(at.kind === 'entry' && one.kind === 'entry' && one.index === at.entry),
		)
		.map(({ address }) => address)
	/** The fingerprint a `seal` written here would hold, as the check computes it. */
	const sealed = () => {
		const probed = probe(start, end, `seal: 00000000${separated ? '' : ';'}`)?.model
		if (at.kind === 'section') return probed?.sections[at.section]?.covered
		return at.kind === 'entry' ? probed?.entries?.[at.entry]?.covered : undefined
	}
	const value = (name: LanguageKey): Value | undefined => {
		switch (name) {
			case 'depends':
				return target(offered)
			case 'from':
				return stop('', 'owner')
			case 'seal': {
				// Only a settled section and a statement with an ID have text a seal covers.
				const covers = section ? section.state && settledStates.includes(section.state) : entry?.id !== undefined
				const hash = covers ? sealed() : undefined
				return hash === undefined ? undefined : { text: hash }
			}
			case 'plugin': {
				const claims = /(^|\/)(AGENTS|CLAUDE)\.md$/.test(found.model.path)
				return claims && section ? stop('', 'plugin', `:${section.id ?? 'name'}`) : undefined
			}
			case 'extends':
				return stop('ref:', 'name')
			case 'remove':
				return stop('#', 'R1')
			case 'over': {
				if (entry) return entry.id === undefined ? undefined : stop('', '00000000')
				const removed = written
					.filter(({ key }) => key === 'remove')
					.flatMap(({ values }) => values.flatMap((item) => targetMembers(item)))
				return removed.length === 0 ? undefined : stop('', removed.map(() => '00000000').join(', '))
			}
		}
	}
	const taken = new Set(written.map(({ key }) => key))
	const suggestions = (Object.keys(languageKeys) as LanguageKey[]).flatMap((name) => {
		if (!(languageKeys[name] as readonly AnnotationPlace[]).includes(at.kind) || taken.has(name)) return []
		if (renaming) return [key(name, keyDetails[name], range, { lead })]
		const holds = value(name)
		return holds === undefined ? [] : [key(name, keyDetails[name], range, { lead, value: holds, tail })]
	})
	// Only the comment that opts the file in declares short keys.
	const optsIn =
		found.model.optIn === 'comment' &&
		found.layout.comments.find((one) => one.annotation?.version !== undefined) === comment
	if (at.kind !== 'file' || !optsIn || renaming) return suggestions
	return [
		...suggestions,
		...declarationWords.map((word) =>
			key(`${word}.`, declarationDetails[word], range, {
				lead,
				tail,
				value: { ...stop('ref:', 'reference'), name: stop('', 'name') },
			}),
		),
	]
}

const declarationDetails: Record<(typeof declarationWords)[number], string> = {
	imports: 'a short key for a file or a reference',
	implements: 'a short key for what this file fulfils',
}

function inFrontMatter(place: Place): InstructionCompletion[] {
	const { source, offset, read } = place
	const lineStart = lineStartOf(source, offset)
	const lineEnd = lineEndOf(source, offset)
	const before = source.slice(lineStart, offset)

	// A value of `ail.depends`, on its line or as an item of the list under it.
	const item = /^(\s*-\s+)(.*)$/.exec(before)
	const pair = /^(\s+(["']?)ail\.depends\2\s*:\s*)(.*)$/.exec(before)
	const lead = pair?.[1] ?? item?.[1]
	const value = pair?.[3] ?? item?.[2]
	const typed = value === undefined ? null : /(?:^|[\s,[{"'])#([^\s#{},"'\]]*)$/.exec(value)
	if (lead !== undefined && value !== undefined && typed) {
		const partial = typed[1] ?? ''
		const start = offset - partial.length
		const end = idEnd(source, offset)
		const valueStart = lineStart + lead.length
		const written = source.slice(valueStart, start)
		const rest = source.slice(end, lineEnd)
		const quote = /^["']/.exec(written)?.[0]
		// YAML reads an unquoted `#` as a comment, so the value is quoted when it must be.
		const shapes = [
			{ start, end, before: '', after: '' },
			...(quote ? [{ start, end, before: '', after: quote }] : []),
			{ start: valueStart, end: lineEnd, before: `"${written}`, after: `${rest}"` },
		]
		for (const { before, after, ...range } of shapes) {
			const found = read(range.start, range.end, `${before}${probeId}${after}`)
			const held = found?.model.edges.filter((edge) => edge.section === undefined && edge.entry === undefined)
			if (!found || !held?.some(({ id }) => id === probeId)) continue
			return ids(
				found,
				source,
				{ ...range, at: start },
				{ before, after },
				{
					addresses: new Set(held.flatMap(({ id }) => id ?? [])),
				},
			)
		}
		return []
	}

	const listedPaths = pathInFrontMatter(place)
	if (listedPaths.length > 0) return listedPaths

	const typing = /^([ \t]+)([A-Za-z][A-Za-z0-9.-]*)?$/.exec(before)
	if (!typing) return []
	const start = offset - (typing[2]?.length ?? 0)
	const end = offset + (/^[A-Za-z0-9.-]*/.exec(source.slice(offset))?.[0].length ?? 0)
	const renaming = /^\s*:/.test(source.slice(end, lineEnd))
	const found = read(start, lineEnd, `ail.imports.zzprobe: ref:${probeId}`)
	if (!found?.model.declarations?.some(({ key }) => key === 'zzprobe')) return []
	const metadata = (frontMatterBlock(source.slice(0, start) + source.slice(lineEnd))?.value as { metadata?: object })
		?.metadata
	const taken = new Set(Object.keys(metadata ?? {}))
	const offered = declared(found.model, source).map(({ address }) => address)
	const range = { start, end }
	const keys = (Object.keys(languageKeys) as LanguageKey[])
		.filter((name) => (languageKeys[name] as readonly AnnotationPlace[]).includes('file') && !taken.has(`ail.${name}`))
		.map((name) =>
			key(`ail.${name}`, keyDetails[name], range, {
				...(renaming ? {} : { value: name === 'depends' ? target(offered, '"') : { ...stop('"ref:', 'name', '"') } }),
			}),
		)
	if (renaming) return keys
	return [
		...keys,
		...declarationWords.map((word) =>
			key(`ail.${word}.`, declarationDetails[word], range, {
				value: { ...stop('ref:', 'reference'), name: stop('', 'name') },
			}),
		),
	]
}

/** What each state says of where a statement came from. */
const stateDetails: Record<StatementState, string> = {
	approved: 'the owner wrote it or approved its wording',
	decided: 'the owner said it firmly',
	accepted: 'the owner said ok to a proposal',
	tentative: 'the owner hedged',
	derived: 'worked out from the project',
	borrowed: 'comes from outside the project',
	assumed: 'nothing is behind it',
}

const labelledStart = new RegExp(
	`^[ \\t]*(?:(?:[-*+]|\\d{1,9}[.)])[ \\t]+)?\\*\\*${identifierGrammar}\\*\\*[.:]?[ \\t]+(\\(?[a-z]*)$`,
)

function states(place: Place): InstructionCompletion[] {
	const { source, offset, read } = place
	const lineStart = lineStartOf(source, offset)
	const typed = labelledStart.exec(source.slice(lineStart, offset))
	if (!typed) return []
	const partial = typed[1] ?? ''
	const start = offset - partial.length
	const end = offset + (/^[a-z]*\)?/.exec(source.slice(offset))?.[0].length ?? 0)
	if (/^[ \t]*\(/.test(source.slice(end))) return []
	const space = /^(\s|$)/.test(source.slice(end)) ? '' : ' '
	const stand = `(assumed)${space}`
	const found = read(start, end, stand)
	const line = source.slice(0, offset).split('\n').length
	const index = found?.model.entries?.findIndex((one) => one.line === line && one.state === 'assumed') ?? -1
	if (!found || index < 0) return []
	const entry = found.model.entries?.[index] as InstructionEntry
	const comment = found.layout.comments.find(({ target }) => target?.kind === 'entry' && target.entry === index)

	/** Where a `from` for this entry goes, and the text around the name it holds; nothing when it has one. */
	const from = (): { at: number; before: string; after: string } | undefined => {
		if (entry.from !== undefined) return undefined
		if (comment) {
			const written = found.layout.lines.slice(0, comment.end + 1).join('\n')
			// The comment is below the cursor, so its place in the writer's text is that of the probe, less what was added.
			const close = written.lastIndexOf('-->') - (stand.length - (end - start))
			const at = source.slice(0, close).trimEnd().length
			return { at, before: `${source[at - 1] === ';' ? '' : ';'} from: `, after: '' }
		}
		let at = lineEndOf(source, start)
		for (let line = entry.line; line < entry.range.endLine; line++) at = lineEndOf(source, at + 1)
		const indent =
			entry.kind === 'list-item' ? ' '.repeat(itemColumn(source.slice(lineStart, lineEndOf(source, offset)))) : ''
		return { at, before: `\n${indent}<!-- ail from: `, after: ' -->' }
	}

	return statementStates.map((state): InstructionCompletion => {
		const word = `(${state})`
		const item: InstructionCompletion = {
			kind: 'state',
			label: word,
			detail: stateDetails[state],
			start,
			end,
			text: `${word}${space}`,
			filterText: partial.startsWith('(') || partial === '' ? word : state,
		}
		const needs = sourcedStates.includes(state) ? 'source' : settledStates.includes(state) ? 'owner' : undefined
		const added = needs === undefined ? undefined : from()
		if (needs === undefined || !added) return item
		const { at, before, after } = added
		// An edit may not start where the suggestion's own ends, so there the two are one.
		if (at === end)
			return {
				...item,
				text: `${word}${before}${needs}${after}`,
				snippet: `${word} $0${before}\${1:${needs}}${after}`,
			}
		return { ...item, also: { start: at, end: at, text: `${before}${needs}${after}` } }
	})
}

/** The files and folders for a path in `ail.depends`, `ail.extends`, or a declaration of a short key. */
function pathInFrontMatter(place: Place): InstructionCompletion[] {
	const { source, offset, read } = place
	const lineStart = lineStartOf(source, offset)
	const before = source.slice(lineStart, offset)
	const pair = /^(\s+(["']?)ail\.(?:depends|extends|(?:imports|implements)\.[A-Za-z0-9-]+)\2[ \t]*:[ \t]+)(.*)$/.exec(
		before,
	)
	const listed = /^(\s*-\s+)(.*)$/.exec(before)
	const lead = pair?.[1] ?? listed?.[1]
	const value = pair?.[3] ?? listed?.[2]
	if (lead === undefined || value === undefined) return []
	const flow = value.startsWith('[')
	let item = /[^,[]*$/.exec(value)?.[0].trimStart() ?? ''
	const own = /^["']/.exec(item)?.[0] as '"' | "'" | undefined
	if (own) item = item.slice(1)
	const around = !flow && /^["']/.test(value) ? (value[0] as '"' | "'") : undefined
	const quote = own ?? around
	// The quote itself is no part of the path, as when the value is one quoted item.
	if (!own && around && item.startsWith(around)) item = item.slice(1)
	const start = offset - item.length
	const yaml = quote ? undefined : lineStart + lead.length + (flow ? value.length - item.length : 0)
	return pathsAt(
		place,
		{ start, offset, ...(quote ? { quote } : {}), ...(yaml === undefined ? {} : { yaml }) },
		(start, end) => {
			const rest = source.slice(end, lineEndOf(source, end))
			const closeQuote = quote && !rest.includes(quote) ? quote : ''
			const closeList = flow && !rest.includes(']') ? ']' : ''
			return read(start, end, `${probeFile}${closeQuote}${closeList}`)
		},
	)
}
