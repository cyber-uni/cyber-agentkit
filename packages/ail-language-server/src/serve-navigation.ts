// Answers an editor's requests to go to a definition, to find references, and to rename.
import {
	type ClientCapabilities,
	type Connection,
	type Location,
	LSPErrorCodes,
	MessageType,
	ResponseError,
	type ServerCapabilities,
	ShowMessageNotification,
} from 'vscode-languageserver/node'
import { definition, references } from './navigation.js'
import { type OpenDocument, type Refused, rename, renameRange } from './rename.js'
import type { Position } from './source-text.js'
import type { Workspace } from './workspace.js'

export type NavigationSources = {
	workspace: Workspace
	/** The text and the version of each open document, by its URI. */
	open: ReadonlyMap<string, string>
	versions: ReadonlyMap<string, number>
	folders: () => readonly string[]
	pathOf: (uri: string) => string | undefined
	uriOf: (file: string) => string
	/** The files of the guide that a `ref:` name at a position stands for; empty where there is none. */
	guidesAt: (text: string, path: string, at: Position) => Promise<Location[]>
}

/** Serves them, and answers what to tell a client of them at the start, from what it can take. */
export function serveNavigation(
	connection: Connection,
	{ workspace, open, versions, folders, pathOf, uriOf, guidesAt }: NavigationSources,
): (client: ClientCapabilities) => ServerCapabilities {
	let links = false
	let takesVersions = false

	/** The open documents by the name of their file, the one at `first` before another that a link opened. */
	const openFiles = (first: string) => {
		const files = new Map<string, OpenDocument>()
		for (const [uri, text] of open) {
			const path = pathOf(uri)
			const file = path === undefined ? undefined : workspace.nameOf(path)
			if (file !== undefined && (uri === first || !files.has(file)))
				files.set(file, { uri, version: versions.get(uri) ?? 0, text })
		}
		return files
	}

	connection.onDefinition(async ({ textDocument: { uri }, position }) => {
		const path = pathOf(uri)
		if (path === undefined) return null
		const index = await workspace.settled()
		const ids = await definition(index, workspace.nameOf(path), position, workspace.idsIn, links, uriOf)
		const text = open.get(uri)
		if (ids || text === undefined) return ids
		const guides = await guidesAt(text, path, position)
		return guides.length > 0 ? guides : null
	})
	connection.onReferences(async ({ textDocument: { uri }, position, context }) => {
		const path = pathOf(uri)
		if (path === undefined) return null
		const index = await workspace.settled()
		return references(index, workspace.nameOf(path), position, context.includeDeclaration, uriOf)
	})
	connection.onPrepareRename(async ({ textDocument: { uri }, position }) => {
		const path = pathOf(uri)
		if (path === undefined) return null
		return orRefusal(renameRange(await workspace.settled(), workspace.nameOf(path), position))
	})
	connection.onRenameRequest(async ({ textDocument: { uri }, position, newName }) => {
		const path = pathOf(uri)
		if (path === undefined) return null
		const renamed = orRefusal(
			await rename(await workspace.settled(), workspace.nameOf(path), position, newName, {
				open: () => openFiles(uri),
				textOf: workspace.textOf,
				nameOf: workspace.nameOf,
				uriOf,
				folders: folders(),
				versions: takesVersions,
			}),
		)
		if (renamed === null) return null
		if (renamed.resealed.length > 0)
			connection.console.info(`the rename writes these seals again: ${renamed.resealed.join(', ')}`)
		if (renamed.left.length > 0)
			await connection.sendNotification(ShowMessageNotification.type, {
				type: MessageType.Warning,
				message: leftMessage(renamed.left),
			})
		return renamed.edit
	})

	return ({ textDocument, workspace }) => {
		links = textDocument?.definition?.linkSupport === true
		takesVersions = workspace?.workspaceEdit?.documentChanges === true
		return {
			definitionProvider: true,
			referencesProvider: true,
			renameProvider: textDocument?.rename?.prepareSupport === true ? { prepareProvider: true } : true,
		}
	}
}

/** An editor shows the message of an error it gets in place of an answer. */
function orRefusal<Answer extends object>(answer: Answer | Refused | null): Answer | null {
	if (answer !== null && 'refused' in answer) throw new ResponseError(LSPErrorCodes.RequestFailed, answer.refused)
	return answer
}

const mostShown = 5

function leftMessage(left: readonly string[]): string {
	const more = left.length > mostShown ? `, and ${left.length - mostShown} more` : ''
	return `Left with the old id: ${left.slice(0, mostShown).join(', ')}${more}.`
}
