import { normalizeInterfaceId } from '../interface-registry/interface-lookup.js'
import { capabilitiesSuffix } from '../references/reference-capabilities.js'
import type { RegistryKind, RegistryRow } from './registry-row.js'

export type RegistryFilter = {
	kind?: RegistryKind | undefined
	tag?: string | undefined
	status?: string | undefined
	plugin?: string | undefined
}

const same = (a: string, b: string) => normalizeInterfaceId(a) === normalizeInterfaceId(b)

/** The rows a filter keeps; an unset field keeps everything. */
export function filterRows(rows: readonly RegistryRow[], filter: RegistryFilter): RegistryRow[] {
	return rows.filter(
		(row) =>
			(!filter.kind || row.kind === filter.kind) &&
			(!filter.tag || (row.tags ?? []).some((tag) => same(tag, filter.tag as string))) &&
			(!filter.status || (row.status ?? '').toLowerCase() === filter.status.toLowerCase()) &&
			(!filter.plugin || (row.plugins ?? []).some(({ name }) => same(name, filter.plugin as string))),
	)
}

export type RegistryMatch = { row: RegistryRow; score: number; match: string }

/** Words of a query: lower case letters and digits, two characters or more. */
function words(text: string): string[] {
	return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((word) => word.length > 1)
}

/**
 * Ranks rows against a query, best first. A row matches when any word of the query is in its name,
 * reference, tags, plugin or blueprint names, description, or body; a name or reference equal to the
 * whole query ranks first. Words only: nothing here guesses meaning.
 */
export function searchRows(rows: readonly RegistryRow[], query: string): RegistryMatch[] {
	const terms = words(query)
	const matches: RegistryMatch[] = []
	for (const row of rows) {
		let score = 0
		const where = new Set<string>()
		const add = (points: number, field: string) => {
			score += points
			where.add(field)
		}
		if (same(row.name, query) || same(row.reference, query)) add(100, 'name')
		const names = normalizeInterfaceId(`${row.name} ${row.reference}`)
		const links = [...(row.plugins ?? []), ...(row.blueprints ?? []), ...(row.implementations ?? [])]
			.map(({ name }) => name.toLowerCase())
			.join(' ')
		const tags = (row.tags ?? []).join(' ').toLowerCase()
		const description = (row.description ?? '').toLowerCase()
		const body = (row.body ?? '').toLowerCase()
		for (const term of terms) {
			if (names.includes(term)) add(10, 'name')
			if (tags.includes(term)) add(5, 'tag')
			if (links.includes(term)) add(4, 'plugin or blueprint')
			if (description.includes(term)) add(3, 'description')
			if (body.includes(term)) add(1, 'body')
		}
		if (score > 0) matches.push({ row, score, match: [...where].join(', ') })
	}
	return matches.sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name))
}

export type RegistryResolution =
	| { found: RegistryRow }
	| { found?: undefined; ambiguous: RegistryRow[] }
	| { found?: undefined; near: RegistryRow[] }

/**
 * Resolves a name to one row. `<system>.capabilities` is a capability entry; a bare name is an
 * interface id or a system, and when it names both, the caller must say which with a kind. A name
 * that matches none gives the rows that share one of its words, for the caller to show.
 */
export function resolveRow(rows: readonly RegistryRow[], name: string, kind?: RegistryKind): RegistryResolution {
	const wanted = name.trim()
	const pool = kind ? rows.filter((row) => row.kind === kind) : rows
	const exact = pool.filter(
		(row) => same(row.reference, wanted) || (!wanted.endsWith(capabilitiesSuffix) && same(row.name, wanted)),
	)
	if (exact.length === 1) return { found: exact[0] as RegistryRow }
	if (exact.length > 1) return { ambiguous: exact }
	const stem = wanted.endsWith(capabilitiesSuffix) ? wanted.slice(0, -capabilitiesSuffix.length) : wanted
	return { near: searchRows(pool, stem).map(({ row }) => row) }
}
