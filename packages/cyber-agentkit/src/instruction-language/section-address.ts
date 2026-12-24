import { type InstructionIdentifier, parseIdentifier } from './identifier.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'

/** A section id: a letter, then letters, digits, and hyphens. */
export const idGrammar = '[A-Za-z][A-Za-z0-9-]*'
/**
 * An entry id (instruction-model K13, R59): it starts with a letter, and `.` joins parts that are not empty, so `UC7.1` is
 * valid, and `UC.`, `.UC`, `a..b`, and `7.1` are not.
 */
export const entryIdGrammar = '[A-Za-z][A-Za-z0-9-]*(?:\\.[A-Za-z0-9-]+)*'
const entryIdPattern = new RegExp(`^${entryIdGrammar}$`)

/** An entry id as the grammar writes it: non-empty parts joined by `.`, the first starting with a letter. */
export type InstructionEntryId = { segments: string[] }

/** Reads an entry id into its dot-separated parts, or `undefined` when it is not one. */
export function parseEntryId(id: string): InstructionEntryId | undefined {
	if (!entryIdPattern.test(id)) return undefined
	return { segments: id.split('.') }
}

/** The entry id text `parseEntryId` read. */
export function formatEntryId(id: InstructionEntryId): string {
	return id.segments.join('.')
}
/**
 * A namespace is a plugin's name, which may hold ASCII letters, digits, `_`, and `-`, and `.` between non-empty parts
 * (Codex's `validate_plugin_segment`, E-CODEX-P8). It never holds `:`, `/`, or whitespace.
 */
export const namespacePattern = '[A-Za-z0-9_-]+(?:\\.[A-Za-z0-9_-]+)*'
const namespaceExact = new RegExp(`^${namespacePattern}$`)

/** A namespace as the grammar writes it: non-empty parts of letters, digits, `_`, and `-`, joined by `.`. */
export type InstructionNamespace = { segments: string[] }

/** Reads a namespace into its dot-separated parts, or `undefined` when it is not one. */
export function parseNamespace(namespace: string): InstructionNamespace | undefined {
	if (!namespaceExact.test(namespace)) return undefined
	return { segments: namespace.split('.') }
}

/** The namespace text `parseNamespace` read. */
export function formatNamespace(namespace: InstructionNamespace): string {
	return namespace.segments.join('.')
}
/**
 * One id of an address: a heading's anchor, a bold Identifier, or an entry id. An anchor may hold `_`, `-`, any letter,
 * and may start with a digit, but holds a letter, so `#123` is never an address. `.` joins parts that are not empty.
 */
export const addressSegment =
	'(?=[\\p{M}\\p{N}\\p{Pc}-]*\\p{L})[\\p{L}\\p{M}\\p{N}\\p{Pc}-]+(?:\\.[\\p{L}\\p{M}\\p{N}\\p{Pc}-]+)*'
const segmentPattern = new RegExp(`^${addressSegment}$`, 'u')

/**
 * A heading's Markdown anchor, as GitHub writes it, without the `-1` it adds to a repeat: the heading's text in lower
 * case, with every mark of punctuation but `-` and `_` removed, and each space a `-`. `undefined` when what is left can
 * be no address.
 */
export function headingAnchor(plainText: string): string | undefined {
	const anchor = plainText
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
		.replace(/ /g, '-')
	return segmentPattern.test(anchor) ? anchor : undefined
}

/**
 * An address: an id, or an id path or its trailing part, ids joined by `/`. Any of them may hold `.`: the last as an
 * entry's id (`#a/UC7.1`), an earlier one as a heading's bold label (`#UC3.2/R1`) (instruction-model K9, K13).
 */
export const addressPattern = new RegExp(`^(?:${namespacePattern}:)?(?:${addressSegment}/)*${addressSegment}$`, 'u')

/**
 * An address as the grammar writes it: an optional namespace, the `name` segments, and a final entry id. `identifier`
 * is true when that id is an Identifier, such as `UC7.1`.
 */
export type InstructionAddress = {
	namespace?: string
	/** The namespace split on `.`, present when `namespace` is. */
	namespaceParts?: InstructionNamespace
	names: string[]
	id: string
	/** The final entry id split on `.`. */
	entryId: InstructionEntryId
	identifier: boolean
	/** Present when `id` is an Identifier: its letters, first number, and dotted numbers. */
	parsedIdentifier?: InstructionIdentifier
}

/** Reads an address into its grammar parts, or `undefined` when it is not one. */
export function parseAddress(address: string): InstructionAddress | undefined {
	if (!addressPattern.test(address)) return undefined
	const { namespace, rest } = splitNamespace(address)
	const parts = rest.split('/')
	const id = parts.pop()
	const entryId = id === undefined ? undefined : { segments: id.split('.') }
	const namespaceParts = namespace === undefined ? undefined : parseNamespace(namespace)
	const parsedIdentifier = id === undefined ? undefined : parseIdentifier(id)
	if (id === undefined || entryId === undefined || (namespace !== undefined && namespaceParts === undefined))
		return undefined
	return {
		...(namespace === undefined || namespaceParts === undefined ? {} : { namespace, namespaceParts }),
		names: parts,
		id,
		entryId,
		identifier: parsedIdentifier !== undefined,
		...(parsedIdentifier === undefined ? {} : { parsedIdentifier }),
	}
}

/** The address text `parseAddress` read, so a target keeps the id it was written with. */
export function formatAddress(address: InstructionAddress): string {
	const rest = [...address.names, address.id].join('/')
	return address.namespace === undefined ? rest : `${address.namespace}:${rest}`
}

/** An id path without the namespace of its first id. */
const withoutNamespace = (path: string) => path.replace(new RegExp(`^${namespacePattern}:`), '')

/** An id path split into the namespace of its first id and the rest; `namespace` is absent when the path has none. */
export function splitNamespace(path: string): { namespace?: string; rest: string } {
	const found = new RegExp(`^(${namespacePattern}):(.*)$`).exec(path)
	return found ? { namespace: found[1] as string, rest: found[2] as string } : { rest: path }
}

/** The advice to add the namespace, when some of the full id paths differ only by it; else nothing. */
export function namespaceHint(paths: readonly string[]): string {
	return differByNamespace(paths) ? ', or add the namespace' : ''
}

/** Whether some of the full id paths differ only by the namespace of the first id, so adding it would tell them apart. */
export function differByNamespace(paths: readonly string[]): boolean {
	return new Set(paths.map(withoutNamespace)).size < paths.length
}

/** What an address names among the sections of a file. */
export type SectionMatch =
	| { status: 'found'; index: number }
	| { status: 'none' }
	/** `paths` is the full id path of each section the address matches, in file order. */
	| { status: 'ambiguous'; paths: string[] }

/**
 * Finds the section an address names: a section matches when its id path, or its path of heading anchors, equals the
 * address or ends with it at a `/` boundary, so a bare id matches each section with that id. The namespace of a plugin's
 * claim may be left out of the address, so `delegation` matches `plugin:delegation`. One match is found, none is `none`,
 * and more than one is `ambiguous` with each full id path, so two headings of one text under one parent are reported
 * once something refers to them. An address equal to one section's full id path names that section when every other
 * match differs from it only by namespace. A section with no id has no path and never matches. The items may be a file's
 * sections and its entries together.
 */
export function matchSection(
	sections: readonly Pick<InstructionSection, 'idPath' | 'anchorPath'>[],
	address: string,
): SectionMatch {
	const found: { index: number; path: string; anchors: string | undefined }[] = []
	const names = (value: string) => value === address || value.endsWith(`/${address}`)
	sections.forEach((section, index) => {
		const path = section.idPath
		if (path === undefined) return
		const anchors = section.anchorPath
		if (names(path) || names(withoutNamespace(path)) || (anchors !== undefined && names(anchors)))
			found.push({ index, path, anchors })
	})
	if (found.length === 0) return { status: 'none' }
	if (found.length === 1) return { status: 'found', index: (found[0] as { index: number }).index }
	// An exact match wins among sections that differ only by namespace, and over a plugin's section that sits under the
	// same headings, so a section's full id path always names it.
	const exact = found.filter((item) => item.path === address)
	const [only] = exact
	if (
		only &&
		exact.length === 1 &&
		found.every(
			(item) =>
				withoutNamespace(item.path) === withoutNamespace(only.path) ||
				(item.anchors === address && splitNamespace(item.path).namespace !== undefined),
		)
	) {
		return { status: 'found', index: only.index }
	}
	return { status: 'ambiguous', paths: found.map((item) => item.path) }
}

/** What an address names in a model: a section or an entry, by its index in `sections` or in `entries`. */
export type AddressMatch =
	| { status: 'found'; kind: 'section' | 'entry'; index: number }
	| { status: 'none' }
	| { status: 'ambiguous'; paths: string[] }

/**
 * Finds what an address names among the sections and the entries of a model together (instruction-model R57): the one
 * matcher both an edge and a lookup use, so an address that is ambiguous for one is ambiguous for the other.
 */
export function matchAddress(model: Pick<InstructionModel, 'sections' | 'entries'>, address: string): AddressMatch {
	const entries = model.entries ?? []
	const match = matchSection([...model.sections, ...entries], address)
	if (match.status !== 'found') return match
	return match.index < model.sections.length
		? { status: 'found', kind: 'section', index: match.index }
		: { status: 'found', kind: 'entry', index: match.index - model.sections.length }
}
