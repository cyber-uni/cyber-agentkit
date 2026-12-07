import { type CapabilityEntry, capabilityReferenceName } from '../capability-registry/capability-entry.js'
import { capabilityEntryUrl } from '../capability-registry/capability-registry.js'
import type { InterfaceEntry, InterfaceLink } from '../interface-registry/interface-entry.js'
import { interfaceEntryUrl } from '../interface-registry/interface-registry.js'

/** What a registry entry registers. Each kind is one area of the registry: a folder, a key, a parser. */
export type RegistryKind = 'interface' | 'capability'

export const registryKinds: readonly RegistryKind[] = ['interface', 'capability']

export function isRegistryKind(value: string): value is RegistryKind {
	return (registryKinds as readonly string[]).includes(value)
}

/** One entry of any kind, in the shape the read commands share. */
export type RegistryRow = {
	kind: RegistryKind
	/** The interface id, or the system's name. */
	name: string
	/** The name a skill loads: the interface id, or `<system>.capabilities`. */
	reference: string
	description?: string
	plugins?: InterfaceLink[]
	/** A capability entry's blueprints. */
	blueprints?: InterfaceLink[]
	/** An interface entry's implementations. */
	implementations?: InterfaceLink[]
	/** An interface entry's consuming skills. */
	usage?: InterfaceLink[]
	tags?: string[]
	status?: string
	/** An interface entry's link to its document. */
	interface?: string
	body?: string
	/** The entry's file in the public registry. */
	url: string
}

function define<T extends Record<string, unknown>>(value: T): T {
	return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as T
}

export function interfaceRow(entry: InterfaceEntry): RegistryRow {
	const { id, ...rest } = entry
	return define({ kind: 'interface' as const, name: id, reference: id, ...rest, url: interfaceEntryUrl(id) })
}

export function capabilityRow(entry: CapabilityEntry): RegistryRow {
	const { system, ...rest } = entry
	return define({
		kind: 'capability' as const,
		name: system,
		reference: capabilityReferenceName(system),
		...rest,
		url: capabilityEntryUrl(system),
	})
}
