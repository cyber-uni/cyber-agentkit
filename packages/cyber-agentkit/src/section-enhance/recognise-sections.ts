import { frontMatterBlock } from '../instruction-language/front-matter.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { matchSection } from '../instruction-language/section-address.js'
import { parseHistory } from '../prose-update/history.js'
import type { DeclaredSections } from '../section-history/declared-sections.js'
import { normalizeText } from '../section-history/declared-sections.js'
import { comparable, verdictOf } from '../section-judge/judge-sections.js'

/** The opt-in marker written to a file that does not opt in: the comment form, the default of an `AGENTS.md` (R70). */
export const optInMarker = '<!-- ail 1.0 -->'

/** A section of the file that `enhance` recognises as a plugin's, and has no id yet (instruction-enhance K8). */
export type RecognisedSection = {
	plugin: string
	id: string
	/** The history key `<plugin>:<id path>` the section is tagged with. */
	key: string
	/** The file's heading of the section. */
	heading: string
	/** The line of the heading in the file as it is, from 1. */
	line: number
	/** `text`: equal to the current wording or a wording in its history; `heading`: only the heading matches (R67). */
	match: 'text' | 'heading'
	/** For a nested id path, the key of the section it sits in, which must be tagged or held first. */
	parent?: string
}

export type Recognition = {
	/** Whether the file already opts in. */
	optedIn: boolean
	/** The lines the opt-in adds in front of the file. */
	shift: number
	/** Why the opt-in cannot be written to a file that does not opt in, such as front matter whose `metadata` is not a block map. */
	blocked?: string
	/** Untagged sections recognised by their text (R72). */
	recognised: RecognisedSection[]
	/** Untagged sections that match a plugin section by heading only: each needs the owner's confirmation (R67). */
	headingOnly: RecognisedSection[]
}

const normalizeHeading = (heading: string) => heading.replace(/\s+/g, ' ').trim().toLowerCase()

/** The text of a wording's first heading line, or `undefined` when it has none. */
function headingOf(wording: string): string | undefined {
	const lines = normalizeText(wording).split('\n')
	const at = lines.findIndex((line) => line.trim() !== '')
	if (at < 0) return undefined
	const atx = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(lines[at] as string)
	if (atx) return atx[1]
	return /^ {0,3}(=+|-+)[ \t]*$/.test(lines[at + 1] ?? '') ? (lines[at] as string).trim() : undefined
}

/**
 * The file's text as the model reads it once opted in: the text itself when it opts in; with the key added to its
 * front matter, every other byte kept, when it opens with front matter (R81); else with the comment marker in front
 * (R70). `blocked` says why a file that does not opt in cannot take the key.
 */
export function sourceOf(text: string): { source: string; optedIn: boolean; shift: number; blocked?: string } {
	const plain = normalizeText(text)
	// Only `"1.0"` opts a file in (#755). A model with any other `metadata.ail` is an unknown-version file, not an opted-in one.
	if (parseInstructionFile(plain, 'AGENTS.md')?.version === '1.0') return { source: plain, optedIn: true, shift: 0 }
	// the front matter is found and read by the parser's own functions, so enhance and the parser always agree (R81)
	const front = frontMatterBlock(plain)
	if (!front) return { source: `${optInMarker}\n\n${plain}`, optedIn: false, shift: 2 }
	const raw = front.raw
	const blocked = (why: string) => ({ source: plain, optedIn: false, shift: 0, blocked: `the front matter ${why}` })
	// an empty block parses to nothing: it takes the key inside it
	const value: unknown = front.value === null && raw.trim() === '' ? {} : front.value
	if (value === undefined && raw.trim() !== '') return blocked('does not parse, so the key cannot be added to it')
	if (value === null || typeof value !== 'object' || Array.isArray(value))
		return blocked('is not a map, so the key cannot be added to it')
	const top = value as Record<string, unknown>
	const metadata = top.metadata
	const inMetadata = metadata !== null && typeof metadata === 'object' && !Array.isArray(metadata)
	if ('ail' in top || (inMetadata && 'ail' in (metadata as object)))
		return blocked('already names the key, with a value the language does not read')
	const key = 'ail: "1.0"'
	const lines = raw === '' ? [] : raw.split('\n')
	let next: string[]
	if (!('metadata' in top)) next = [...lines, 'metadata:', `  ${key}`]
	else {
		const at = lines.findIndex((line) => /^metadata[ \t]*:[ \t]*(#.*)?$/.test(line))
		// the indent of the map's first key, skipping blank and comment lines
		const first = lines.slice(at + 1).find((line) => line.trim() !== '' && !/^\s*#/.test(line)) ?? ''
		const indent = metadata === null ? '  ' : /^([ \t]+)\S/.exec(first)?.[1]
		if (at < 0 || indent === undefined || !(metadata === null || inMetadata))
			return blocked(
				'holds a `metadata` that is flow-style, has a quoted key, is an alias, or is no map, so the key is added only to a block map',
			)
		next = [...lines.slice(0, at + 1), `${indent}${key}`, ...lines.slice(at + 1)]
	}
	const open = plain.indexOf('\n') + 1
	const source = `${plain.slice(0, open)}${next.join('\n')}${raw === '' ? '\n' : ''}${plain.slice(open + raw.length)}`
	return { source, optedIn: false, shift: next.length - lines.length }
}

/**
 * Finds the sections of an `AGENTS.md` that carry no id and that `enhance` recognises as a plugin's: the heading matches
 * a plugin section's heading, and the text equals its current wording or a wording in its history under the judge's own
 * comparison (instruction-enhance#K8, R64, R66, R67, R68). Pure: it reads nothing and writes nothing. A section that
 * matches nothing is not in the answer (R66), nor is one that already carries an id, nor a heading that two sections
 * of the file share.
 */
export function recogniseSections(input: {
	text: string
	path: string
	plugins: readonly DeclaredSections[]
}): Recognition {
	const { source, optedIn, blocked, shift } = sourceOf(input.text)
	const empty: Recognition = {
		optedIn,
		shift,
		...(blocked === undefined ? {} : { blocked }),
		recognised: [],
		headingOnly: [],
	}
	if (blocked !== undefined) return empty
	const model = parseInstructionFile(source, input.path)
	if (!model) return empty
	const { sections } = model
	const subtreeEnd = (index: number) => {
		const level = (sections[index] as (typeof sections)[number]).level
		const next = sections.slice(index + 1).find((one) => one.level <= level)
		return next ? next.range.start : (model.trailingRegion?.start ?? source.length)
	}
	const entries: {
		plugin: string
		id: string
		key: string
		headings: Set<string>
		wordings: string[]
		current: string
		history: string
	}[] = []
	for (const plugin of input.plugins)
		for (const [id, section] of plugin.sections) {
			const wordings = [section.text, ...parseHistory(section.history).entries.map((one) => one.wording)]
			const headings = new Set(
				wordings.map(headingOf).flatMap((one) => (one === undefined ? [] : [normalizeHeading(one)])),
			)
			entries.push({
				plugin: plugin.plugin,
				id,
				key: `${plugin.plugin}:${id}`,
				headings,
				wordings,
				current: section.text,
				history: section.history,
			})
		}
	// outermost ids first, so a nested id path finds the section it sits in
	entries.sort((a, b) => a.id.split('/').length - b.id.split('/').length)
	const taken = new Map<number, string>()
	const indexOfKey = new Map<string, number>()
	const recognised: RecognisedSection[] = []
	const headingOnly: RecognisedSection[] = []
	for (const entry of entries) {
		const held = matchSection(sections, entry.key)
		if (held.status === 'found') {
			indexOfKey.set(entry.key, held.index)
			continue
		}
		if (held.status === 'ambiguous') continue
		const slash = entry.id.lastIndexOf('/')
		const parentKey = slash < 0 ? undefined : `${entry.plugin}:${entry.id.slice(0, slash)}`
		let within: { from: number; to: number } | undefined
		if (parentKey !== undefined) {
			const parent = indexOfKey.get(parentKey)
			if (parent === undefined) continue
			within = {
				from: parent,
				to: sections.findIndex((one, at) => at > parent && one.level <= (sections[parent]?.level ?? 0)),
			}
		}
		const candidates = sections.flatMap((section, index) => {
			if (section.namespace !== undefined || taken.has(index)) return []
			if (!entry.headings.has(normalizeHeading(section.heading))) return []
			if (within && (index <= within.from || (within.to >= 0 && index >= within.to))) return []
			return [index]
		})
		if (candidates.length !== 1) continue
		const index = candidates[0] as number
		const section = sections[index] as (typeof sections)[number]
		taken.set(index, entry.key)
		indexOfKey.set(entry.key, index)
		// the section's own text, or with every subsection under it (a nested plugin section sits under its parent)
		// the judge's own comparison (K8): the section judged `current`, or `outdated` (equal to a wording in its history)
		const equal = [section.range.end, subtreeEnd(index)].some((end) => {
			const found = comparable(source.slice(section.range.start, end))
			const { verdict } = verdictOf(found, entry.current, entry.history)
			return verdict === 'current' || verdict === 'outdated'
		})
		const one: RecognisedSection = {
			plugin: entry.plugin,
			id: entry.id,
			key: entry.key,
			heading: section.heading,
			// a line of the file as it is: the lines the opt-in adds in front are not counted
			line: section.range.startLine - shift,
			match: equal ? 'text' : 'heading',
			...(parentKey === undefined ? {} : { parent: parentKey }),
		}
		;(equal ? recognised : headingOnly).push(one)
	}
	const byLine = (a: RecognisedSection, b: RecognisedSection) => a.line - b.line
	return { optedIn, shift, recognised: recognised.sort(byLine), headingOnly: headingOnly.sort(byLine) }
}
