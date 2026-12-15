import { parseHistory } from '../prose-update/history.js'
import type { DeclaredSections } from './declared-sections.js'
import { historyKey } from './history-key.js'

export type HistoryFailure = {
	key: string
	id: string
	code: 'history-entry-missing' | 'history-entry-differs'
	message: string
}

export type HistoryCheck = { changed: string[]; failing: HistoryFailure[] }

/** A section's wording: its text without trailing whitespace, as `retire` writes it into an entry. */
export const wordingOf = (text: string): string => text.trimEnd()

/**
 * Names each section that changed since the baseline whose history's newest entry is not its wording at the baseline.
 * A section new or removed since the baseline requires nothing.
 */
export function checkHistory(now: DeclaredSections, base: DeclaredSections): HistoryCheck {
	const changed: string[] = []
	const failing: HistoryFailure[] = []
	for (const [id, section] of now.sections) {
		const before = base.sections.get(id)
		if (!before || wordingOf(before.text) === wordingOf(section.text)) continue
		const key = historyKey(now.plugin, id)
		changed.push(key)
		const newest = parseHistory(section.history).entries[0]?.wording
		const previous = parseHistory(before.history).entries[0]?.wording
		if (newest === wordingOf(before.text)) continue
		if (newest === undefined || newest === previous)
			failing.push({
				key,
				id,
				code: 'history-entry-missing',
				message:
					'its wording changed since the baseline and its history gained no entry holding the wording at the baseline',
			})
		else
			failing.push({
				key,
				id,
				code: 'history-entry-differs',
				message: `its history's newest entry is not the wording at the baseline`,
			})
	}
	return { changed, failing }
}
