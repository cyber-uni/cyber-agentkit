import { parseHistory } from '../prose-update/history.js'
import { type DeclaredSections, malformedReason } from './declared-sections.js'
import { historyKey } from './history-key.js'

export type HistoryFailure = {
	key: string
	id: string
	code:
		| 'history-entry-missing'
		| 'history-entry-differs'
		| 'section-marker-lost'
		| 'section-body-malformed'
		| 'section-id-invalid'
		| 'section-destination-invalid'
	message: string
}

export type HistoryCheck = { changed: string[]; failing: HistoryFailure[] }

/**
 * A section's wording (history#R26): its body without leading blank lines or trailing whitespace, as `retire` writes
 * it into an entry. The body is the file without its front matter, so a front-matter edit is no change.
 */
export const wordingOf = (body: string): string => body.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd()

/** A hint appended to a message when a history holds an entry that does not parse. */
export function invalidHint(history: string): string {
	const { invalid } = parseHistory(history)
	if (invalid.length === 0) return ''
	const first = invalid[0]
	const count =
		invalid.length === 1 ? '1 entry does not parse and is' : `${invalid.length} entries do not parse and are`
	return ` (${count} ignored; the first is at line ${first?.line}: "${first?.heading}". An entry is a "## Superseded <date> — <reason>" heading followed by the wording in a fenced block)`
}

/**
 * Names each section that changed since the baseline whose history's newest entry is not its wording at the baseline.
 * A section new or removed since the baseline requires nothing.
 */
export function checkHistory(now: DeclaredSections, base: DeclaredSections): HistoryCheck {
	const changed: string[] = []
	const failing: HistoryFailure[] = []
	for (const id of now.lostMarkers)
		failing.push({
			key: historyKey(now.plugin, id),
			id,
			code: 'section-marker-lost',
			message: `${id}.history.md sits beside ${id}.md, which lacks the front-matter marker \`instruction-section: 1\`, so it is no section; restore the marker`,
		})
	for (const id of now.invalidIds)
		failing.push({
			key: historyKey(now.plugin, id),
			id,
			code: 'section-id-invalid',
			message: `${id}.md is marked as a section but its id path is not one \`retire\` accepts (a segment holds whitespace, \`\\\` or \`:\`); rename the file (instruction-enhance#R39)`,
		})
	for (const { id, value } of now.invalidDestinations)
		failing.push({
			key: historyKey(now.plugin, id),
			id,
			code: 'section-destination-invalid',
			message: `${id}.md names the destination "${value}", which is neither \`global\` nor \`repository\`; name one of them, optionally followed by the reason in prose (instruction-enhance#R42)`,
		})
	for (const { id, rule } of now.malformed)
		failing.push({
			key: historyKey(now.plugin, id),
			id,
			code: 'section-body-malformed',
			message: `${id}.md is malformed: ${malformedReason[rule]}`,
		})
	for (const [id, section] of now.sections) {
		const before = base.sections.get(id)
		if (!before || wordingOf(before.text) === wordingOf(section.text)) continue
		const key = historyKey(now.plugin, id)
		changed.push(key)
		const entries = parseHistory(section.history).entries
		const newest = entries[0] && wordingOf(entries[0].wording)
		const previousEntry = parseHistory(before.history).entries[0]
		const previous = previousEntry && wordingOf(previousEntry.wording)
		const wanted = wordingOf(before.text)
		if (newest === wanted) continue
		const below = entries.slice(1).some((one) => wordingOf(one.wording) === wanted)
		const belowHint = below ? ' (an entry below the newest one holds that wording; the newest entry must)' : ''
		if (newest === undefined || newest === previous)
			failing.push({
				key,
				id,
				code: 'history-entry-missing',
				message: `its wording changed since the baseline and its history gained no entry holding the wording at the baseline${belowHint}${invalidHint(section.history)}`,
			})
		else
			failing.push({
				key,
				id,
				code: 'history-entry-differs',
				message: `its history's newest entry is not the wording at the baseline${belowHint}${invalidHint(section.history)}`,
			})
	}
	return { changed, failing }
}
