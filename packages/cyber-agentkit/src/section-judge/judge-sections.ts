import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { matchSection } from '../instruction-language/section-address.js'
import { classify, ProseUpdateError } from '../prose-update/classify.js'
import { parseHistory } from '../prose-update/history.js'
import { sameSentence, splitSentences } from '../prose-update/split-sentences.js'
import { wordingOf } from '../section-history/check-history.js'
import {
	type DeclaredSections,
	folderSource,
	malformedReason,
	normalizeText,
	readDeclaredSections,
} from '../section-history/declared-sections.js'
import { historyKey } from '../section-history/history-key.js'

/** The six verdicts of a plugin section (instruction-enhance K3). */
export type SectionVerdict = 'current' | 'outdated' | 'edited' | "owner's own" | "can't tell" | 'missing'

/** Where the owner and the plugin's new wording each changed the same retired sentences, as sentence texts. */
export type VerdictCollision = { base: string[]; found: string[]; offered: string[] }

export type JudgedSection = {
	plugin: string
	/** The history key, `<plugin>:<id path>`; it is also the address the section is found by. */
	key: string
	id: string
	verdict: SectionVerdict
	/** Set with `edited` when the owner's change collides with the plugin's, else absent. */
	collisions?: VerdictCollision[]
}

/** An address that matches more than one section of the file, so it has no verdict. */
export type AmbiguousSection = { plugin: string; key: string; id: string; paths: string[] }

/** A plugin section file that is never judged: it is no well-formed section. */
export type UnjudgedSection = {
	plugin: string
	id: string
	code: 'section-marker-lost' | 'section-body-malformed' | 'section-id-invalid'
	message: string
}

export type JudgeResult = {
	/** `not-opted-in` when the file has no instruction model: no verdicts are given. */
	status: 'judged' | 'not-opted-in'
	file: string
	verdicts: JudgedSection[]
	ambiguous: AmbiguousSection[]
	unjudged: UnjudgedSection[]
}

/** A file or plugin the judgment could not read. */
export class JudgeInputError extends Error {
	constructor(
		readonly code: string,
		message: string,
	) {
		super(message)
		this.name = 'JudgeInputError'
	}
}

const headingLine = /^ {0,3}#{1,6}[ \t].*$/

/** The text without its first heading line (ATX, or setext with its underline) and the comments right below it. */
function withoutHeading(text: string): string {
	const lines = normalizeText(text).split('\n')
	let at = lines.findIndex((line) => line.trim() !== '')
	if (at < 0) return ''
	if (headingLine.test(lines[at] as string)) at += 1
	else if (/^ {0,3}(=+|-+)[ \t]*$/.test(lines[at + 1] ?? '')) at += 2
	else return wordingOf(lines.slice(at).join('\n'))
	return wordingOf(
		lines
			.slice(at)
			.join('\n')
			.replace(/^(?:[ \t]*<!--[\s\S]*?-->[ \t]*(?:\n|$))+/, ''),
	)
}

/** A retired or current wording as it is compared: without its heading line (instruction-enhance#R36). */
const comparable = (wording: string) => withoutHeading(wording)

const sameText = (a: string, b: string) => {
	const x = splitSentences(a)
	const y = splitSentences(b)
	return (
		x.length === y.length &&
		x.every((sentence, index) => sameSentence(sentence.text, (y[index] as typeof sentence).text))
	)
}

function verdictOf(found: string, current: string, history: string): Pick<JudgedSection, 'verdict' | 'collisions'> {
	const offered = comparable(current)
	const retired = parseHistory(history).entries.map((entry) => comparable(entry.wording))
	// With no retired wording, the current wording alone stands as the history (K3).
	const wordings = retired.length > 0 ? retired : [offered]
	let outcome: ReturnType<typeof classify>
	try {
		outcome = classify({ found, offered, history: wordings })
	} catch (error) {
		if (error instanceof ProseUpdateError) return { verdict: "can't tell" }
		throw error
	}
	switch (outcome.outcome) {
		case 'up-to-date':
			return { verdict: 'current' }
		case 'owners':
			return { verdict: "owner's own" }
		case 'undetermined':
			return { verdict: "can't tell" }
		case 'update':
			return { verdict: wordings.some((wording) => sameText(wording, found)) ? 'outdated' : 'edited' }
		default: {
			const collisions = outcome.parts.flatMap((part) =>
				(part.collisions ?? []).map((collision) => ({
					base: collision.base.map((sentence) => sentence.text),
					found: collision.found.map((sentence) => sentence.text),
					offered: collision.offered.map((sentence) => sentence.text),
				})),
			)
			return { verdict: 'edited', collisions }
		}
	}
}

/**
 * Judges each plugin section of an instruction file against its plugin's history (instruction-enhance#R10 to R15, R36).
 * Pure: it reads nothing and writes nothing, and the same inputs give the same result (R2, R15).
 *
 * @param input.text the file's text, `input.path` its path as the model records it
 * @param input.plugins each plugin's declared sections, as `readDeclaredSections` answers them
 */
export function judgeSections(input: {
	text: string
	path: string
	plugins: readonly DeclaredSections[]
}): JudgeResult {
	const base = { file: input.path, verdicts: [], ambiguous: [], unjudged: [] }
	const model = parseInstructionFile(input.text, input.path)
	if (!model) return { status: 'not-opted-in', ...base }
	const text = normalizeText(input.text)
	const verdicts: JudgedSection[] = []
	const ambiguous: AmbiguousSection[] = []
	const unjudged: UnjudgedSection[] = []
	for (const plugin of input.plugins) {
		for (const id of [...plugin.lostMarkers].sort())
			unjudged.push({
				plugin: plugin.plugin,
				id,
				code: 'section-marker-lost',
				message: `${id}.md lacks the front-matter marker \`instruction-section: 1\`, so it is no section`,
			})
		for (const id of [...plugin.invalidIds].sort())
			unjudged.push({
				plugin: plugin.plugin,
				id,
				code: 'section-id-invalid',
				message: `${id}.md is marked as a section but its id path is not one \`retire\` accepts`,
			})
		for (const { id, rule } of [...plugin.malformed].sort((a, b) => a.id.localeCompare(b.id)))
			unjudged.push({
				plugin: plugin.plugin,
				id,
				code: 'section-body-malformed',
				message: `${id}.md is malformed: ${malformedReason[rule]}`,
			})
		const skipped = new Set(plugin.malformed.map((one) => one.id))
		for (const id of [...plugin.sections.keys()].sort()) {
			if (skipped.has(id)) continue
			const section = plugin.sections.get(id)
			if (!section) continue
			const key = historyKey(plugin.plugin, id)
			const match = matchSection(model.sections, key)
			if (match.status === 'ambiguous') {
				ambiguous.push({ plugin: plugin.plugin, key, id, paths: match.paths })
				continue
			}
			if (match.status === 'none') {
				verdicts.push({ plugin: plugin.plugin, key, id, verdict: 'missing' })
				continue
			}
			// The section's own text: its own range and its descendants' that declare no id, never a subsection with one (R36).
			const owned = model.owned.sections.find((one) => one.section === match.index)
			const own = (owned?.ranges ?? []).map((range) => text.slice(range.start, range.end)).join('')
			verdicts.push({
				plugin: plugin.plugin,
				key,
				id,
				...verdictOf(withoutHeading(own), section.text, section.history),
			})
		}
	}
	return { status: 'judged', file: input.path, verdicts, ambiguous, unjudged }
}

/**
 * Reads an instruction file and each plugin root's declared sections, then judges them (`judgeSections`). It changes
 * no file. Throws `JudgeInputError` when the file or a plugin cannot be read.
 */
export function judgeInstructionFile(input: { file: string; roots: readonly string[] }): JudgeResult {
	const path = resolve(input.file)
	let text: string
	try {
		text = readFileSync(path, 'utf8')
	} catch (error) {
		throw new JudgeInputError('file-unreadable', `${input.file}: ${(error as Error).message}`)
	}
	const plugins = input.roots.map((root) => {
		const read = readDeclaredSections(folderSource(resolve(root)))
		if ('code' in read) throw new JudgeInputError(read.code, `${root}: ${read.problem}`)
		return read
	})
	return judgeSections({ text, path: input.file, plugins })
}
