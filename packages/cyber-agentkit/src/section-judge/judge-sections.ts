import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { readHeadingRun } from '../instruction-language/heading-annotation-run.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { findRepeatedDeclaration, whyNoModel } from '../instruction-language/repeated-declaration.js'
import { matchSection } from '../instruction-language/section-address.js'
import { classify } from '../prose-update/classify.js'
import { parseHistory } from '../prose-update/history.js'
import { parseParts } from '../prose-update/parts.js'
import { sameSentence, splitSentences } from '../prose-update/split-sentences.js'
import { invalidHint, wordingOf } from '../section-history/check-history.js'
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
	/** The section's own text as found in the file, without its heading line; set for a section the file holds. */
	found?: string
	/**
	 * Set with `outdated`, and with `edited` when the edits merge: the found text with the plugin's newer wording merged
	 * in and the owner's sentences kept, without the heading line (instruction-enhance#R47).
	 */
	merged?: string
}

/**
 * A plugin section the file holds twice (`held-twice`), or holds where the model does not accept one, under the owner's
 * own section or in a file the profile does not select (`not-accepted`). It has no verdict and is not `missing`.
 */
export type MisplacedSection = {
	plugin: string
	key: string
	id: string
	case: 'held-twice' | 'not-accepted'
	/** The line of the declaration the model did not take. */
	line: number
	message: string
}

/** A plugin section whose history file holds entries that do not parse; it is still judged, on the entries that do. */
export type InvalidHistory = { plugin: string; key: string; id: string; message: string }

/** A plugin section file that is never judged: it is no well-formed section. */
export type UnjudgedSection = {
	plugin: string
	id: string
	code: 'section-marker-lost' | 'section-body-malformed' | 'section-id-invalid' | 'section-wording-empty'
	message: string
}

export type JudgeResult = {
	/**
	 * `not-opted-in` when the file has no instruction model, and `repeated-declaration` when it has none because its front
	 * matter writes a declaration of a short key twice (instruction-model/imports R5): no verdicts are given.
	 */
	status: 'judged' | 'not-opted-in' | 'repeated-declaration'
	file: string
	/** With `repeated-declaration`: the line of the second declaration, and what is wrong. */
	line?: number
	message?: string
	verdicts: JudgedSection[]
	misplaced: MisplacedSection[]
	invalidHistory: InvalidHistory[]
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

/** Refuses a file that has no model though it may opt in, as its front matter writes a declaration twice (instruction-model/imports R5). */
export function refuseRepeatedDeclaration(file: string, text: string): void {
	const repeated = findRepeatedDeclaration(text)
	if (repeated) throw new JudgeInputError(repeated.code, `${file}:${repeated.line}: ${repeated.message}`)
}

const headingLine = /^ {0,3}#{1,6}[ \t].*$/

/**
 * The text without its first heading line (ATX, or setext with its underline) and the run of comments under it that
 * stays with it: the section's annotation, on its first non-blank line and the lines right after it, or comments right
 * under the heading (instruction-model R42, R61, instruction-enhance/amend#R88). A comment without the tag after a blank
 * line, with no annotation in its run, is the section's text.
 */
function withoutHeading(text: string): string {
	const lines = normalizeText(text).split('\n')
	let at = lines.findIndex((line) => line.trim() !== '')
	if (at < 0) return ''
	if (headingLine.test(lines[at] as string)) at += 1
	else if (/^ {0,3}(=+|-+)[ \t]*$/.test(lines[at + 1] ?? '')) at += 2
	else return wordingOf(lines.slice(at).join('\n'))
	const run = readHeadingRun(lines, at)
	return wordingOf(lines.slice(run.belongs ? run.end : at).join('\n'))
}

/** A retired or current wording as it is compared: without its heading line (instruction-enhance#R36). */
export const comparable = (wording: string) => withoutHeading(wording)

/** Whether two texts hold the same sentences in the same order. */
export const sameText = (a: string, b: string) => {
	const x = splitSentences(a)
	const y = splitSentences(b)
	return (
		x.length === y.length &&
		x.every((sentence, index) => sameSentence(sentence.text, (y[index] as typeof sentence).text))
	)
}

/**
 * The found text without the subsections the owner added: a part with a heading that neither the current wording nor a
 * retired one holds counts as owner-added sentences, as a plain added paragraph does (K3 `current`, R36). Kept only when
 * some other part stays, so a text that is all owner's own is still the owner's own.
 */
function withoutOwnerSubsections(found: string, wordings: readonly string[]): { text: string; setAside: string[] } {
	const known = new Set(wordings.flatMap((wording) => parseParts(wording).map((part) => part.key)))
	const parts = parseParts(found)
	const kept = parts.filter((part) => part.heading === undefined || known.has(part.key))
	if (kept.length === parts.length || !kept.some((part) => part.sentences.length > 0))
		return { text: found, setAside: [] }
	return {
		text: kept.map((part) => part.raw).join('\n\n'),
		setAside: parts.filter((part) => !kept.includes(part)).map((part) => part.raw),
	}
}

export function verdictOf(
	found: string,
	current: string,
	history: string,
): Pick<JudgedSection, 'verdict' | 'collisions' | 'merged'> {
	const offered = comparable(current)
	const retired = parseHistory(history).entries.map((entry) => comparable(entry.wording))
	// With no retired wording, the current wording alone stands as the history (K3).
	const wordings = retired.length > 0 ? retired : [offered]
	// Shares no sentence with any wording the plugin shipped: the owner's own (K3), whatever the parts of the wording.
	const shipped = [offered, ...wordings].flatMap((wording) =>
		splitSentences(wording).filter((sentence) => sentence.kind !== 'heading'),
	)
	const own = splitSentences(found).filter((sentence) => sentence.kind !== 'heading')
	if (own.length > 0 && !own.some((one) => shipped.some((two) => sameSentence(one.text, two.text))))
		return { verdict: "owner's own" }
	const classified = withoutOwnerSubsections(found, [offered, ...wordings])
	const outcome = classify({
		found: classified.text,
		offered,
		history: wordings,
	})
	switch (outcome.outcome) {
		case 'up-to-date':
			return { verdict: 'current' }
		case 'owners':
			return { verdict: "owner's own" }
		case 'undetermined':
			return { verdict: "can't tell" }
		case 'update': {
			// the owner's own subsections were set aside to classify; they stay in the merged text, after the rest
			const merged = [outcome.text.trimEnd(), ...classified.setAside].join('\n\n')
			return { verdict: wordings.some((wording) => sameText(wording, found)) ? 'outdated' : 'edited', merged }
		}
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

/** The case the model reports for the plugin section at `key` (`plugin:id path`), when it did not take it. */
export function placementProblem(
	model: NonNullable<ReturnType<typeof parseInstructionFile>>,
	key: string,
): { case: MisplacedSection['case']; line: number; message: string } | undefined {
	const first = key.split('/')[0]
	for (const problem of model.problems) {
		if (problem.code !== 'duplicate-id' && problem.code !== 'invalid-id') continue
		const raw = /^the id `([^`]+)`/.exec(problem.message)?.[1]
		if (raw === undefined) continue
		if (problem.code === 'invalid-id') {
			if (raw === first) return { case: 'not-accepted', line: problem.line, message: problem.message }
			continue
		}
		const at = problem.section ?? -1
		const level = model.sections[at]?.level ?? 1
		// the nearest ancestor with an id, lowering the level as the model's `parentOf` does
		let parent: (typeof model.sections)[number] | undefined
		for (let i = at - 1, up = level; i >= 0 && parent === undefined; i--) {
			const above = model.sections[i]
			if (!above || above.level >= up) continue
			if (above.id !== undefined) parent = above
			else up = above.level
		}
		if ((parent ? `${parent.idPath}/${raw}` : raw) === key)
			return { case: 'held-twice', line: problem.line, message: problem.message }
	}
	return undefined
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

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
	const base = { file: input.path, verdicts: [], misplaced: [], invalidHistory: [], unjudged: [] }
	const model = parseInstructionFile(input.text, input.path)
	if (!model) {
		const why = whyNoModel(input.text, input.path)
		if (why.status === 'not-opted-in') return { status: why.status, ...base }
		return { status: why.status, line: why.line, message: why.message, ...base }
	}
	const text = normalizeText(input.text)
	const verdicts: JudgedSection[] = []
	const misplaced: MisplacedSection[] = []
	const invalidHistory: InvalidHistory[] = []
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
		for (const { id, rule } of [...plugin.malformed].sort(byId))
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
			if (comparable(section.text) === '') {
				unjudged.push({
					plugin: plugin.plugin,
					id,
					code: 'section-wording-empty',
					message: `${id}.md holds nothing but its heading, so there is no wording to judge against`,
				})
				continue
			}
			const placed = placementProblem(model, key)
			if (placed) {
				misplaced.push({ plugin: plugin.plugin, key, id, ...placed })
				continue
			}
			const match = matchSection(model.sections, key)
			if (match.status !== 'found') {
				verdicts.push({ plugin: plugin.plugin, key, id, verdict: 'missing' })
				continue
			}
			const hint = invalidHint(section.history)
			if (hint !== '')
				invalidHistory.push({
					plugin: plugin.plugin,
					key,
					id,
					message: `${id}.history.md${hint}; judged on the entries that parse`,
				})
			// The section's own text: its own range and its descendants' that declare no id, never a subsection with one (R36).
			const owned = model.owned.sections.find((one) => one.section === match.index)
			const own = (owned?.ranges ?? []).map((range) => text.slice(range.start, range.end)).join('')
			const found = withoutHeading(own)
			verdicts.push({ plugin: plugin.plugin, key, id, found, ...verdictOf(found, section.text, section.history) })
		}
	}
	return { status: 'judged', file: input.path, verdicts, misplaced, invalidHistory, unjudged }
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
	refuseRepeatedDeclaration(input.file, text)
	const plugins = input.roots.map((root) => {
		const read = readDeclaredSections(folderSource(resolve(root)))
		if ('code' in read) throw new JudgeInputError(read.code, `${root}: ${read.problem}`)
		return read
	})
	return judgeSections({ text, path: input.file, plugins })
}
