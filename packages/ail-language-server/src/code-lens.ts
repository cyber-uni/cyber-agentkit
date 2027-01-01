import type { CodeLens, Location } from 'vscode-languageserver'
import type { Citation } from './ail-file.js'
import type { AilIndex } from './ail-index.js'

/** The client's own command that shows a list of places: `(uri, position, locations)`, as the protocol writes them. */
export const showReferences = 'ail.showReferences'

/**
 * A line above each id a file declares with how many places cite it, which lists them; `null` for a file that does not
 * opt in. A heading has an id by its words alone, so one that declares none gets a line only once it is cited. `lists`
 * says whether the client has the command; without it the line only tells the number.
 */
export function codeLenses(
	index: AilIndex,
	path: string,
	uri: string,
	lists: boolean,
	uriOf: (file: string) => string,
): CodeLens[] | null {
	const ids = index.idsIn(path)
	if (!ids) return null
	return ids.flatMap(({ form, idPath, position }) => {
		const places = placesOf(index.citationsOf(path, idPath), uriOf)
		if (form === 'anchor' && places.length === 0) return []
		const title = places.length === 1 ? '1 reference' : `${places.length} references`
		const command =
			lists && places.length > 0
				? { title, command: showReferences, arguments: [uri, position.start, places] }
				: // An editor shows a command with no name as text.
					{ title, command: '' }
		return [{ range: position, command }]
	})
}

/** Where the citations are, each place once, as an editor lists it: two can share one where only the line is known. */
export function placesOf(citations: readonly Citation[], uriOf: (file: string) => string): Location[] {
	const places = new Map<string, Location>()
	for (const { file, range } of citations) {
		const { start, end } = range
		places.set([file, start.line, start.character, end.line, end.character].join('\n'), { uri: uriOf(file), range })
	}
	return [...places.values()]
}
