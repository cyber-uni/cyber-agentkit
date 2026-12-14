import type { InstructionSection } from './instruction-model.js'

const name = '[A-Za-z][A-Za-z0-9-]*'
/** An address: an id, or an id path or its trailing part, names joined by `/`. */
export const addressPattern = new RegExp(`^${name}(?:/${name})*$`)

/** What an address names among the sections of a file. */
export type SectionMatch =
	| { status: 'found'; index: number }
	| { status: 'none' }
	/** `paths` is the full id path of each section the address matches, in file order. */
	| { status: 'ambiguous'; paths: string[] }

/**
 * Finds the section an address names: a section matches when its id path equals the address or ends with it at a `/`
 * boundary, so a bare id matches each section with that id. One match is found, none is `none`, and more than one is
 * `ambiguous` with each full id path. A section with no id has no path and never matches. Sections that share one
 * id path are one section: the model gives a second declaration under one parent no id, so this cannot arise from a
 * parsed file, and the first is taken.
 */
export function matchSection(sections: readonly Pick<InstructionSection, 'idPath'>[], address: string): SectionMatch {
	const found: { index: number; path: string }[] = []
	sections.forEach((section, index) => {
		const path = section.idPath
		if (path === undefined) return
		if ((path === address || path.endsWith(`/${address}`)) && !found.some((item) => item.path === path))
			found.push({ index, path })
	})
	if (found.length === 0) return { status: 'none' }
	if (found.length === 1) return { status: 'found', index: (found[0] as { index: number }).index }
	return { status: 'ambiguous', paths: found.map((item) => item.path) }
}
