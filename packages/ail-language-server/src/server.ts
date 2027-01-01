import { dirname, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { type InstructionAssets, instructionAssets } from 'cyber-agentkit'
import { completionTriggers } from 'cyber-agentkit/instruction-language'
import {
	CodeLensRefreshRequest,
	createConnection,
	DidChangeWatchedFilesNotification,
	SemanticTokensBuilder,
	StreamMessageReader,
	StreamMessageWriter,
	TextDocumentSyncKind,
	WatchKind,
} from 'vscode-languageserver/node'
import { codeLenses } from './code-lens.js'
import { completions } from './completion.js'
import { diagnostics } from './diagnostics.js'
import { fileLookup, folderList } from './files.js'
import { hover } from './hover.js'
import { otherFileIds } from './other-file-ids.js'
import { referenceHints, referenceNameItems, referenceTargets } from './reference-targets.js'
import { createReferences } from './references.js'
import { serveSeal } from './seal.js'
import { semanticTokens } from './semantic-tokens.js'
import { serveNavigation } from './serve-navigation.js'
import { tokenModifiers, tokenTypes } from './token-types.js'
import { createWorkspace } from './workspace.js'

const uriOf = (file: string) => pathToFileURL(file).href
const pathOf = (uri: string) => (uri.startsWith('file:') ? resolve(fileURLToPath(uri)) : undefined)

/** How long typing has to pause before the editor is asked to read the code lenses again. */
const lensDelay = 300

/** Serves LSP over the two streams until the client asks it to exit or closes them. */
export function startServer(input: NodeJS.ReadableStream, output: NodeJS.WritableStream): void {
	const connection = createConnection(new StreamMessageReader(input), new StreamMessageWriter(output))
	/** The text of each open document, by its URI. */
	const open = new Map<string, string>()
	const versions = new Map<string, number>()
	/** The diagnostics on show by URI, so a client is told only of a change, and nothing of a clean document. */
	const shown = new Map<string, string>()
	const assetsByFolder = new Map<string, Promise<InstructionAssets | undefined>>()
	let folders: string[] = []
	let snippets = false
	let watches = false
	let refreshesLenses = false
	let listsReferences = false
	let refresh: NodeJS.Timeout | undefined
	const workspace = createWorkspace(
		(error) => connection.console.error(`the workspace is not fully indexed: ${(error as Error).message}`),
		() => {
			if (!refreshesLenses) return
			// Once typing pauses: a citation here can change the number above an id in another file on show.
			clearTimeout(refresh)
			refresh = setTimeout(() => {
				connection
					.sendRequest(CodeLensRefreshRequest.type)
					.catch((error: unknown) => connection.console.error(`code lens: ${(error as Error).message}`))
			}, lensDelay)
			refresh.unref()
		},
	)

	const openText = (path: string) => [...open].find(([uri]) => pathOf(uri) === path)?.[1]
	const lookup = fileLookup(openText)

	/** Assets and references are read from the workspace folder that holds the file, else from the file's own folder. */
	const rootOf = (path: string) =>
		folders.filter((folder) => path.startsWith(folder + sep)).sort((a, b) => b.length - a.length)[0] ?? dirname(path)
	const assetsFor = (path: string) => {
		const root = rootOf(path)
		let assets = assetsByFolder.get(root)
		if (!assets) {
			assets = instructionAssets(undefined, root).catch((error: unknown) => {
				connection.console.error(`assets are not checked: ${(error as Error).message}`)
				return undefined
			})
			assetsByFolder.set(root, assets)
		}
		return assets
	}

	const references = createReferences(
		rootOf,
		() => checkAll(),
		(error) => connection.console.error(`references: ${(error as Error).message}`),
	)

	const navigation = serveNavigation(connection, {
		workspace,
		open,
		versions,
		folders: () => folders,
		pathOf,
		uriOf,
		guidesAt: (text, path, at) => referenceTargets(text, path, at, (name) => references.guide(path, name), openText),
	})
	const seal = serveSeal(connection, { open, versions, pathOf })

	const check = async (uri: string) => {
		const path = pathOf(uri)
		const assets = path === undefined ? undefined : await assetsFor(path)
		// Read after the wait, so the answer is for the text the editor holds now.
		const text = open.get(uri)
		if (text === undefined) return
		const found = diagnostics(text, path, lookup, path === undefined ? undefined : assets?.(path))
		if (path !== undefined) found.push(...referenceHints(text, path, (name) => references.known(path, name)))
		const now = found.length === 0 ? undefined : JSON.stringify(found)
		if (now === shown.get(uri)) return
		if (now === undefined) shown.delete(uri)
		else shown.set(uri, now)
		await connection.sendDiagnostics({ uri, diagnostics: found })
	}

	// An edit to one file can fix or break an edge in another, so every open one is checked again.
	const checkAll = () => {
		for (const uri of open.keys())
			check(uri).catch((error: unknown) => connection.console.error(`${uri}: ${(error as Error).message}`))
	}

	connection.onInitialize(({ workspaceFolders, rootUri, capabilities, initializationOptions }) => {
		snippets = capabilities.textDocument?.completion?.completionItem?.snippetSupport === true
		const uris = workspaceFolders?.map((folder) => folder.uri) ?? (rootUri ? [rootUri] : [])
		folders = uris.flatMap((uri) => pathOf(uri) ?? [])
		watches = capabilities.workspace?.didChangeWatchedFiles?.dynamicRegistration === true
		refreshesLenses = capabilities.workspace?.codeLens?.refreshSupport === true
		listsReferences = initializationOptions?.showReferences === true
		workspace.setFolders(folders)
		return {
			capabilities: {
				textDocumentSync: { openClose: true, change: TextDocumentSyncKind.Full, save: true },
				semanticTokensProvider: {
					legend: { tokenTypes: [...tokenTypes], tokenModifiers: [...tokenModifiers] },
					full: true,
				},
				codeLensProvider: {},
				...navigation(capabilities),
				...seal(initializationOptions?.seal === true),
				hoverProvider: true,
				completionProvider: { triggerCharacters: [...completionTriggers] },
			},
			serverInfo: { name: 'ail-language-server' },
		}
	})

	connection.onInitialized(() => {
		if (!watches) return
		// A folder that is deleted or moved in may be all an editor tells of, so everything that comes or goes is asked for.
		const watchers = [
			{ globPattern: '**/*.{md,markdown}' },
			{ globPattern: '**/.gitignore' },
			{ globPattern: '**/*', kind: WatchKind.Create | WatchKind.Delete },
		]
		connection.client
			.register(DidChangeWatchedFilesNotification.type, { watchers })
			.catch((error: unknown) => connection.console.error(`files are not watched: ${(error as Error).message}`))
	})
	connection.onDidChangeWatchedFiles(({ changes }) => {
		const paths = changes.flatMap(({ uri }) => pathOf(uri) ?? [])
		workspace.changed(paths)
		references.changed(paths)
	})

	const hold = (uri: string, text: string, version: number) => {
		open.set(uri, text)
		versions.set(uri, version)
		const path = pathOf(uri)
		if (path !== undefined) workspace.open(path, text)
	}
	connection.onDidOpenTextDocument(({ textDocument }) => {
		hold(textDocument.uri, textDocument.text, textDocument.version)
		checkAll()
	})
	connection.onDidChangeTextDocument(({ textDocument, contentChanges }) => {
		const text = contentChanges.at(-1)?.text
		if (text !== undefined) hold(textDocument.uri, text, textDocument.version)
		checkAll()
	})
	connection.onDidSaveTextDocument(({ textDocument: { uri } }) => {
		references.changed([pathOf(uri) ?? ''])
		checkAll()
	})
	connection.onDidCloseTextDocument(({ textDocument: { uri } }) => {
		open.delete(uri)
		versions.delete(uri)
		const path = pathOf(uri)
		if (path !== undefined) workspace.close(path)
		if (shown.delete(uri)) connection.sendDiagnostics({ uri, diagnostics: [] })
		checkAll()
	})

	connection.languages.semanticTokens.on(({ textDocument: { uri } }) => {
		const text = open.get(uri)
		const tokens = text === undefined ? null : semanticTokens(text, pathOf(uri) ?? 'untitled.md')
		// The protocol lets the answer be `null`; the builder's type does not say so.
		if (tokens === null) return null as never
		const builder = new SemanticTokensBuilder()
		for (const { line, character, length, type, declaration } of tokens)
			builder.push(line, character, length, tokenTypes.indexOf(type), declaration ? 1 : 0)
		return builder.build()
	})

	connection.onCompletion(async ({ textDocument: { uri }, position }) => {
		const text = open.get(uri)
		if (text === undefined) return []
		const path = pathOf(uri)
		const ids = path === undefined ? undefined : await otherFileIds(text, path, position, workspace.idsIn)
		const names =
			ids || path === undefined
				? undefined
				: await referenceNameItems(text, path, position, () => references.guides(path))
		return ids ?? names ?? completions(text, path, position, snippets, folderList)
	})

	connection.onHover(({ textDocument: { uri }, position }) => {
		const text = open.get(uri)
		return text === undefined ? null : hover(text, pathOf(uri), position)
	})

	connection.onCodeLens(async ({ textDocument: { uri } }) => {
		const path = pathOf(uri)
		if (path === undefined) return null
		return codeLenses(await workspace.settled(), path, uri, listsReferences, uriOf)
	})
	connection.onShutdown(() => {
		clearTimeout(refresh)
		references.stop()
	})

	connection.listen()
}
