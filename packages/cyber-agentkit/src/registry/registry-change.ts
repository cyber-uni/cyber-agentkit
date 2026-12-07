import type { CapabilityEntry } from '../capability-registry/capability-entry.js'
import type { InterfaceEntry, InterfaceLink } from '../interface-registry/interface-entry.js'

/** What `registry update` changes in an entry. Each list is names, or `name=url`. */
export type RegistryEdits = {
	description?: string | undefined
	status?: string | undefined
	addPlugin?: string[] | undefined
	removePlugin?: string[] | undefined
	addBlueprint?: string[] | undefined
	removeBlueprint?: string[] | undefined
	addTag?: string[] | undefined
	removeTag?: string[] | undefined
}

/** The edit asked for cannot be made: a name that is not listed, a field the kind lacks. */
export class RegistryEditError extends Error {
	override name = 'RegistryEditError'
}

type Entry = InterfaceEntry | CapabilityEntry

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** `name` or `name=url`, as a link. */
export function linkOf(spec: string): InterfaceLink {
	const at = spec.indexOf('=')
	if (at < 0) return { name: spec.trim() }
	return { name: spec.slice(0, at).trim(), url: spec.slice(at + 1).trim() }
}

/** A comma-separated or repeated option, flattened. */
export function listOf(values: string[] | undefined): string[] | undefined {
	const flat = values
		?.flatMap((value) => value.split(','))
		.map((value) => value.trim())
		.filter(Boolean)
	return flat?.length ? flat : undefined
}

function editLinks(
	links: InterfaceLink[] | undefined,
	field: string,
	add: string[] | undefined,
	remove: string[] | undefined,
	changes: string[],
): InterfaceLink[] | undefined {
	let next = [...(links ?? [])]
	for (const spec of remove ?? []) {
		const { name } = linkOf(spec)
		if (!next.some((link) => same(link.name, name)))
			throw new RegistryEditError(`\`${name}\` is not in the entry's ${field}, so it cannot be removed.`)
		next = next.filter((link) => !same(link.name, name))
		changes.push(`removes \`${name}\` from ${field}`)
	}
	for (const spec of add ?? []) {
		const link = linkOf(spec)
		const at = next.findIndex((each) => same(each.name, link.name))
		if (at < 0) {
			next.push(link)
			changes.push(`adds \`${link.name}\` to ${field}`)
		} else if (link.url && next[at]?.url !== link.url) {
			next[at] = link
			changes.push(`sets the url of \`${link.name}\` in ${field}`)
		}
	}
	return next.length ? next : undefined
}

/**
 * Applies the edits to a copy of the entry, and says each change in one plain line. A removal of
 * something not listed, or a blueprint edit to an interface, throws `RegistryEditError`. An edit that
 * changes nothing adds no line, so an empty `changes` means there was nothing to update.
 */
export function applyEdits<E extends Entry>(entry: E, edits: RegistryEdits): { entry: E; changes: string[] } {
	const changes: string[] = []
	const next = structuredClone(entry) as E & { blueprints?: InterfaceLink[] }
	if ((edits.addBlueprint || edits.removeBlueprint) && !('system' in entry))
		throw new RegistryEditError('Blueprints belong to a system entry, `<system>.capabilities`; an interface has none.')

	if (edits.description !== undefined && edits.description.trim() !== (entry.description ?? '')) {
		const description = edits.description.trim()
		if (description) next.description = description
		else delete next.description
		changes.push(description ? 'changes the description' : 'removes the description')
	}
	if (edits.status !== undefined && edits.status.trim() !== (entry.status ?? '')) {
		const status = edits.status.trim()
		if (status) next.status = status
		else delete next.status
		changes.push(status ? `sets the status to \`${status}\`` : 'removes the status')
	}
	const set = <K extends 'plugins' | 'blueprints'>(key: K, links: InterfaceLink[] | undefined) => {
		if (links) (next as Record<K, InterfaceLink[]>)[key] = links
		else delete (next as Partial<Record<K, InterfaceLink[]>>)[key]
	}
	set('plugins', editLinks(entry.plugins, 'plugins', edits.addPlugin, edits.removePlugin, changes))
	if ('system' in entry)
		set('blueprints', editLinks(entry.blueprints, 'blueprints', edits.addBlueprint, edits.removeBlueprint, changes))

	let tags = [...(entry.tags ?? [])]
	for (const tag of edits.removeTag ?? []) {
		if (!tags.some((each) => same(each, tag)))
			throw new RegistryEditError(`\`${tag}\` is not one of the entry's tags, so it cannot be removed.`)
		tags = tags.filter((each) => !same(each, tag))
		changes.push(`removes the tag \`${tag}\``)
	}
	for (const tag of edits.addTag ?? []) {
		if (!tags.some((each) => same(each, tag))) {
			tags.push(tag)
			changes.push(`adds the tag \`${tag}\``)
		}
	}
	if (tags.length) next.tags = tags
	else delete next.tags
	return { entry: next, changes }
}
