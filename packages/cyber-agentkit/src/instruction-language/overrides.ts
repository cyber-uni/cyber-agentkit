import { frontMatterBlock } from './front-matter.js'
import { boldIdentifierPattern } from './identifier.js'
import type { InstructionModel, InstructionRemoval } from './instruction-model.js'
import { parseInstructionFile, readInstructionLayout } from './parse-instruction-file.js'
import { fingerprint } from './states.js'

/*
 * What one file says of another it is laid over (design D17): whether it is an override of it, and which of its
 * statements it replaces, removes, or adds beside (statement-override K51, R246, R254; trace-across-files R15 to R17).
 */

/** Where a file stands as a contribution to a named reference. The library reads no folder, so the caller tells it. */
export type InstructionReferenceFile = {
	/** The reference the file answers. */
	name: string
	tier: 'plugin' | 'default' | 'user' | 'repo' | 'local' | 'managed'
	/** The plugin that ships it, for the `plugin` tier. */
	plugin?: string
}

/** The reference file at `path`, or nothing for any other file. */
export type InstructionReferenceOf = (path: string) => InstructionReferenceFile | undefined

const ranks: Record<InstructionReferenceFile['tier'], number> = {
	plugin: 0,
	default: 0,
	user: 1,
	repo: 2,
	local: 3,
	managed: 4,
}

/** What another file cites a reference file by: `<plugin>/<name>`, or `default/<name>`. */
export const citedAs = (file: InstructionReferenceFile | undefined): string | undefined =>
	file?.tier === 'plugin' && file.plugin !== undefined
		? `${file.plugin}/${file.name}`
		: file?.tier === 'default'
			? `default/${file.name}`
			: undefined

type Named = { path: string; text: string }

/** The files a file is laid over, as it lists them: its laid-over list, else its front matter `extends`. */
function listedBy({ text, path }: Named, name: string): string[] | undefined {
	const items = parseInstructionFile(text, path)?.edges.filter(({ relation }) => relation === 'extends') ?? []
	const listed = items.flatMap(({ reference }) => (reference === undefined ? [] : [reference]))
	if (listed.length > 0) return listed
	const front = frontMatterBlock(text)?.value as { extends?: unknown } | null | undefined
	const steps = front?.extends
	if (steps === undefined) return undefined
	return (Array.isArray(steps) ? steps : [steps]).flatMap((step: unknown): string[] => {
		const target = typeof step === 'object' && step !== null ? Object.keys(step)[0] : step
		if (typeof target !== 'string') return []
		return [target.includes('/') ? target : `${target}/${name}`]
	})
}

/**
 * Which of the named files are overrides of the file at `home`, and which cannot be told, since the files do not show
 * which of the two applies above the other (trace-across-files R15).
 */
export function overridesAmong(
	home: Named,
	named: readonly Named[],
	referenceOf: InstructionReferenceOf,
): { overrides: Named[]; unclear: string[] } {
	const base = referenceOf(home.path)
	const result = { overrides: [] as Named[], unclear: [] as string[] }
	if (base === undefined) return result
	const lists = new Map<string, readonly string[]>()
	for (const one of [home, ...named]) {
		const file = referenceOf(one.path)
		const id = citedAs(file)
		if (file && id !== undefined) lists.set(id, listedBy(one, file.name) ?? [])
	}
	/** Whether what is listed leads to a file, and whether each file on the way was named. */
	const reach = (from: readonly string[], to: string | undefined) => {
		const seen = new Set<string>()
		const left = [...from]
		let isKnown = true
		for (let one = left.pop(); one !== undefined; one = left.pop()) {
			if (one === to) return { found: true, isKnown }
			if (seen.has(one)) continue
			seen.add(one)
			const next = lists.get(one)
			if (next === undefined) isKnown = false
			else left.push(...next)
		}
		return { found: false, isKnown }
	}
	const isBase = citedAs(base)
	for (const other of named) {
		const file = referenceOf(other.path)
		if (file === undefined || parseInstructionFile(other.text, other.path) === undefined) continue
		const listed = listedBy(other, file.name)
		const own = reach(listed ?? [], isBase)
		if (own.found) {
			result.overrides.push(other)
			continue
		}
		if (file.name !== base.name || reach(listedBy(home, base.name) ?? [], citedAs(file)).found) continue
		const above = ranks[file.tier] - ranks[base.tier]
		if (above < 0) continue
		if (above === 0) result.unclear.push(other.path)
		else if (listed === undefined || ranks[base.tier] > 0) result.overrides.push(other)
		else if (!own.isKnown) result.unclear.push(other.path)
	}
	return result
}

/** A file read for what it says of another one. */
export type ReadInstruction = {
	path: string
	text: string
	model: InstructionModel
	/** The text of each section itself, without its heading and its subsections. */
	bodies: string[]
	/** What an `over` or a `seal` of each entry would hold, by its index. */
	printOf: (entry: number) => string | undefined
	/** The operation the file applies with. */
	merge: string
}

/** Reads an opted-in file, or nothing when it is none. Takes normalized text. */
export function readInstruction(text: string, path: string): ReadInstruction | undefined {
	const read = readInstructionLayout(text, path)
	if (read === undefined) return undefined
	const { lines, headings } = read.layout
	const front = frontMatterBlock(text)?.value as { merge?: unknown } | null | undefined
	return {
		path,
		text,
		model: read.model,
		bodies: headings.map(({ last }, index) =>
			lines
				.slice(last + 1, headings[index + 1]?.line ?? lines.length)
				.join('\n')
				.trim(),
		),
		printOf: (entry) => {
			const covered = read.layout.coveredStatements.get(entry)
			return covered === undefined ? undefined : fingerprint(covered)
		},
		merge: typeof front?.merge === 'string' ? front.merge : 'patch',
	}
}

/** The index of the section a section is in. */
export function parentOf({ sections }: InstructionModel, index: number): number | undefined {
	const level = sections[index]?.level ?? 1
	for (let at = index - 1; at >= 0; at--) if ((sections[at]?.level ?? 1) < level) return at
	return undefined
}

/** The bold ID a heading leads with. */
export const headingLabel = (heading: string) => boldIdentifierPattern.exec(heading)?.[1]

/** What two headings of one text have in common. */
export const headingKey = (heading: string) => heading.trim().replace(/\s+/g, ' ').toLowerCase()

/** The section of the file below that each section of an override matches, by index (statement-override R254). */
export function matchedSections(override: InstructionModel, below: InstructionModel): Map<number, number> {
	const matched = new Map<number, number>()
	const taken = new Set<number>()
	const childrenOf = (parent: number | undefined) =>
		below.sections.flatMap((section, index) => (parentOf(below, index) === parent ? [{ section, index }] : []))
	for (const [index, { heading }] of override.sections.entries()) {
		const parent = parentOf(override, index)
		const under = parent === undefined ? undefined : matched.get(parent)
		if (parent !== undefined && under === undefined) continue
		const siblings = childrenOf(under)
		const label = headingLabel(heading)
		const found =
			(label === undefined ? undefined : siblings.find(({ section }) => headingLabel(section.heading) === label)) ??
			siblings.find(({ section }) => headingKey(section.heading) === headingKey(heading))
		if (found === undefined || taken.has(found.index)) continue
		taken.add(found.index)
		matched.set(index, found.index)
	}
	return matched
}

/** A place where an override says something of a statement or a section of the file below. */
export type OverridePlace = {
	kind: 'replacement' | 'removal'
	/** What it stands over, by its index in the model of the file below. */
	of: { kind: 'section' | 'entry'; index: number }
	/** The heading, the statement, or the `remove` as the override writes it. */
	written: string
	line: number
	section?: number
	entry?: number
	removal?: InstructionRemoval
}

/** Each place an override replaces or removes something of the file below, by its own index and what it stands over. */
export function placesOver(override: ReadInstruction, below: ReadInstruction): OverridePlace[] {
	const { model } = override
	const matched = matchedSections(model, below.model)
	const entryAt = (section: number | undefined, id: string) =>
		(below.model.entries ?? []).findIndex((one) => one.id === id && one.section === section)
	const places: OverridePlace[] = []
	for (const [section, index] of matched) {
		const { heading, range, removes = [] } = model.sections[section] as InstructionModel['sections'][number]
		places.push({
			kind: 'replacement',
			of: { kind: 'section', index },
			written: heading,
			line: range.startLine,
			section,
		})
		if (modeOf(override, section) !== 'patch') continue
		for (const removal of removes) {
			const entry = entryAt(index, removal.id)
			if (entry < 0) continue
			const written = `remove: #${removal.id}`
			places.push({
				kind: 'removal',
				of: { kind: 'entry', index: entry },
				written,
				line: removal.line,
				section,
				removal,
			})
		}
	}
	for (const [entry, { id, section, line }] of (model.entries ?? []).entries()) {
		const under = section === undefined ? undefined : matched.get(section)
		if (id === undefined || (section !== undefined && under === undefined)) continue
		if (modeOf(override, section) !== 'patch') continue
		const index = entryAt(under, id)
		if (index < 0) continue
		places.push({
			kind: 'replacement',
			of: { kind: 'entry', index },
			written: `**${id}**`,
			line,
			...(section === undefined ? {} : { section }),
			entry,
		})
	}
	return places
}

// An `ail` comment ends at its first `-->`: letting it run on takes exponential time on many comments in a row.
const markerPattern = /^\s*(?:<!--\s*ail\s(?:(?!-->)[\s\S])*-->\s*)*<!--\s*merge:\s*([a-z]+)\s*-->/

/** The operation a section applies with: its own marker, `combine` of one above it, or the file's. */
export function modeOf(file: ReadInstruction, section: number | undefined): string {
	for (let at = section; at !== undefined; at = parentOf(file.model, at)) {
		const own = markerPattern.exec(file.bodies[at] ?? '')?.[1]
		if (own !== undefined && (at === section || own !== 'patch')) return own
	}
	return file.merge
}
