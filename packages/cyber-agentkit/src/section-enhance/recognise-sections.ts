import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { matchSection } from '../instruction-language/section-address.js'
import { parseHistory } from '../prose-update/history.js'
import type { DeclaredSections } from '../section-history/declared-sections.js'
import { normalizeText } from '../section-history/declared-sections.js'
import { comparable, sameText } from '../section-judge/judge-sections.js'

/** The opt-in marker written to a file that does not opt in: the comment form, the default of an `AGENTS.md` (R70). */
export const optInMarker = '<!-- instruction-lang: 1.0 -->'

/** A section of the file that `enhance` recognises as a plugin's, and has no id yet (instruction-enhance K8). */
export type RecognisedSection = {
	plugin: string
	id: string
	/** The history key `<plugin>:<id path>` the section is tagged with. */
	key: string
	/** The file's heading of the section. */
	heading: string
	/** The line of the heading in the file (from 1). */
	line: number
	/** `text`: equal to the current wording or a wording in its history; `heading`: only the heading matches (R67). */
	match: 'text' | 'heading'
	/** For a nested id path, the key of the section it sits in, which must be tagged or held first. */
	parent?: string
}

export type Recognition = {
	/** Whether the file already opts in. */
	optedIn: boolean
	/** The file opens with front matter and does not opt in: the comment marker cannot be added to it. */
	frontMatter: boolean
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

/** The file's text as the model reads it, with the opt-in marker in front when the file lacks one. */
export function sourceOf(text: string): { source: string; optedIn: boolean; frontMatter: boolean } {
	const plain = normalizeText(text)
	const model = parseInstructionFile(plain, 'AGENTS.md')
	if (model) return { source: plain, optedIn: true, frontMatter: false }
	if (/^---[ \t]*\n/.test(plain)) return { source: plain, optedIn: false, frontMatter: true }
	return { source: `${optInMarker}\n\n${plain}`, optedIn: false, frontMatter: false }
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
	const { source, optedIn, frontMatter } = sourceOf(input.text)
	const empty: Recognition = { optedIn, frontMatter, recognised: [], headingOnly: [] }
	if (frontMatter) return empty
	const model = parseInstructionFile(source, input.path)
	if (!model) return empty
	const { sections } = model
	const subtreeEnd = (index: number) => {
		const level = (sections[index] as (typeof sections)[number]).level
		const next = sections.slice(index + 1).find((one) => one.level <= level)
		return next ? next.range.start : source.length
	}
	const entries: { plugin: string; id: string; key: string; headings: Set<string>; wordings: string[] }[] = []
	for (const plugin of input.plugins)
		for (const [id, section] of plugin.sections) {
			const wordings = [section.text, ...parseHistory(section.history).entries.map((one) => one.wording)]
			const headings = new Set(
				wordings.map(headingOf).flatMap((one) => (one === undefined ? [] : [normalizeHeading(one)])),
			)
			entries.push({ plugin: plugin.plugin, id, key: `${plugin.plugin}:${id}`, headings, wordings })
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
			if (section.id !== undefined || taken.has(index)) return []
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
		const founds = [section.range.end, subtreeEnd(index)].map((end) =>
			comparable(source.slice(section.range.start, end)),
		)
		const equal = entry.wordings.some((wording) => founds.some((found) => sameText(comparable(wording), found)))
		const one: RecognisedSection = {
			plugin: entry.plugin,
			id: entry.id,
			key: entry.key,
			heading: section.heading,
			// the marker and the blank line added in front of a file that lacks one shift the lines by two
			line: section.range.startLine - (optedIn ? 0 : 2),
			match: equal ? 'text' : 'heading',
			...(parentKey === undefined ? {} : { parent: parentKey }),
		}
		;(equal ? recognised : headingOnly).push(one)
	}
	const byLine = (a: RecognisedSection, b: RecognisedSection) => a.line - b.line
	return { optedIn, frontMatter, recognised: recognised.sort(byLine), headingOnly: headingOnly.sort(byLine) }
}
