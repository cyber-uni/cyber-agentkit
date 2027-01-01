// Test helper: starts the built server as an editor does and talks to it over the protocol.
import { type ChildProcess, spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
	type CodeAction,
	CodeActionRequest,
	type CodeLens,
	CodeLensRefreshRequest,
	CodeLensRequest,
	type CompletionItem,
	CompletionRequest,
	createProtocolConnection,
	DefinitionRequest,
	type Diagnostic,
	DidChangeTextDocumentNotification,
	DidChangeWatchedFilesNotification,
	DidCloseTextDocumentNotification,
	DidOpenTextDocumentNotification,
	DidSaveTextDocumentNotification,
	ExitNotification,
	type FileChangeType,
	type Hover,
	HoverRequest,
	InitializedNotification,
	InitializeRequest,
	type InitializeResult,
	type Location,
	type LocationLink,
	PrepareRenameRequest,
	PublishDiagnosticsNotification,
	type Range,
	ReferencesRequest,
	type Registration,
	RegistrationRequest,
	RenameRequest,
	SemanticTokensRequest,
	ShowMessageNotification,
	ShutdownRequest,
	StreamMessageReader,
	StreamMessageWriter,
	type WorkspaceEdit,
} from 'vscode-languageserver/node'
import { OptsInRequest, SealRequest } from './seal-protocol.js'

const bin = fileURLToPath(new URL('../bin/ail-language-server.mjs', import.meta.url))

/** A token as `[text, type]`, with its position and whether it declares. */
export type ReadToken = { text: string; type: string; line: number; character: number; declaration: boolean }

/** `server` is the script to start: this package's own by default, or a bundle of it. */
export async function startClient(
	root: string,
	server = bin,
	snippets = true,
	richEdits = true,
	env: NodeJS.ProcessEnv = process.env,
) {
	const child: ChildProcess = spawn(process.execPath, [server, '--stdio'], {
		stdio: ['pipe', 'pipe', 'inherit'],
		env,
	})
	const connection = createProtocolConnection(
		new StreamMessageReader(child.stdout as NodeJS.ReadableStream),
		new StreamMessageWriter(child.stdin as NodeJS.WritableStream),
	)
	const published: { uri: string; diagnostics: Diagnostic[] }[] = []
	const waiting: (() => void)[] = []
	connection.onNotification(PublishDiagnosticsNotification.type, (one) => {
		published.push(one)
		for (const wake of waiting.splice(0)) wake()
	})
	const registered: Registration[] = []
	connection.onRequest(RegistrationRequest.type, ({ registrations }) => void registered.push(...registrations))
	let refreshes = 0
	connection.onRequest(CodeLensRefreshRequest.type, () => {
		refreshes++
		for (const wake of waiting.splice(0)) wake()
	})
	const messages: string[] = []
	connection.onNotification(ShowMessageNotification.type, ({ message }) => void messages.push(message))
	connection.listen()
	const uriOf = (path: string) => pathToFileURL(path).href
	const initialized: InitializeResult = await connection.sendRequest(InitializeRequest.type, {
		processId: process.pid,
		rootUri: uriOf(root),
		workspaceFolders: [{ uri: uriOf(root), name: 'root' }],
		capabilities: {
			textDocument: {
				completion: { completionItem: { snippetSupport: snippets } },
				definition: { linkSupport: richEdits },
				rename: { prepareSupport: richEdits },
			},
			workspace: {
				workspaceEdit: { documentChanges: richEdits },
				codeLens: { refreshSupport: true },
				didChangeWatchedFiles: { dynamicRegistration: true },
			},
		},
		initializationOptions: { showReferences: true, seal: richEdits },
	})
	await connection.sendNotification(InitializedNotification.type, {})
	const legend = initialized.capabilities.semanticTokensProvider as {
		legend: { tokenTypes: string[]; tokenModifiers: string[] }
	}
	const texts = new Map<string, string>()
	let version = 1

	return {
		legend: legend.legend,
		capabilities: initialized.capabilities,
		published,
		uriOf,
		async open(uri: string, text: string) {
			texts.set(uri, text)
			await connection.sendNotification(DidOpenTextDocumentNotification.type, {
				textDocument: { uri, languageId: 'markdown', version: version++, text },
			})
		},
		async change(uri: string, text: string) {
			texts.set(uri, text)
			await connection.sendNotification(DidChangeTextDocumentNotification.type, {
				textDocument: { uri, version: version++ },
				contentChanges: [{ text }],
			})
		},
		save: (uri: string) => connection.sendNotification(DidSaveTextDocumentNotification.type, { textDocument: { uri } }),
		close: (uri: string) =>
			connection.sendNotification(DidCloseTextDocumentNotification.type, { textDocument: { uri } }),
		lenses: (uri: string): Promise<CodeLens[] | null> =>
			connection.sendRequest(CodeLensRequest.type, { textDocument: { uri } }),
		define: (uri: string, line: number, character: number): Promise<Location | Location[] | LocationLink[] | null> =>
			connection.sendRequest(DefinitionRequest.type, { textDocument: { uri }, position: { line, character } }),
		references: (
			uri: string,
			line: number,
			character: number,
			includeDeclaration = false,
		): Promise<Location[] | null> =>
			connection.sendRequest(ReferencesRequest.type, {
				textDocument: { uri },
				position: { line, character },
				context: { includeDeclaration },
			}),
		prepareRename: async (uri: string, line: number, character: number) =>
			(await connection.sendRequest(PrepareRenameRequest.type, {
				textDocument: { uri },
				position: { line, character },
			})) as { range: Range; placeholder: string } | null,
		rename: (uri: string, line: number, character: number, newName: string): Promise<WorkspaceEdit | null> =>
			connection.sendRequest(RenameRequest.type, { textDocument: { uri }, position: { line, character }, newName }),
		optsIn: (uri: string) => connection.sendRequest(OptsInRequest, { uri }),
		seal: (uri: string, line: number, character = 0, from?: string) =>
			connection.sendRequest(SealRequest, {
				textDocument: { uri },
				position: { line, character },
				...(from === undefined ? {} : { from }),
			}),
		actions: (uri: string, range: Range, diagnostics: Diagnostic[] = [], only?: string[]) =>
			connection.sendRequest(CodeActionRequest.type, {
				textDocument: { uri },
				range,
				context: { diagnostics, ...(only ? { only } : {}) },
			}) as Promise<CodeAction[] | null>,
		/** The messages the server asked the editor to show. */
		messages,
		/** What the server asked the editor to do for it, such as to watch files. */
		registered,
		refreshes: () => refreshes,
		/** Waits until the server has asked more than `seen` times for the code lenses to be read again. */
		async refreshedAfter(seen: number) {
			while (refreshes <= seen) await new Promise<void>((wake) => waiting.push(wake))
		},
		/** Tells the server of files that changed on disk. */
		changedOnDisk: (changes: { uri: string; type: FileChangeType }[]) =>
			connection.sendNotification(DidChangeWatchedFilesNotification.type, { changes }),
		async complete(uri: string, line: number, character: number) {
			const answer = await connection.sendRequest(CompletionRequest.type, {
				textDocument: { uri },
				position: { line, character },
			})
			return answer as CompletionItem[]
		},
		hover: (uri: string, line: number, character: number): Promise<Hover | null> =>
			connection.sendRequest(HoverRequest.type, { textDocument: { uri }, position: { line, character } }),
		/** The next diagnostics of `uri` after the `seen` first notifications. */
		async diagnosticsAfter(seen: number, uri: string): Promise<Diagnostic[]> {
			for (;;) {
				const found = published.slice(seen).find((one) => one.uri === uri)
				if (found) return found.diagnostics
				await new Promise<void>((wake) => waiting.push(wake))
			}
		},
		async rawTokens(uri: string) {
			return connection.sendRequest(SemanticTokensRequest.type, { textDocument: { uri } })
		},
		async tokens(uri: string): Promise<ReadToken[] | null> {
			const answer = await connection.sendRequest(SemanticTokensRequest.type, { textDocument: { uri } })
			if (answer === null) return null
			const lines = (texts.get(uri) ?? '').split(/\r\n|\r|\n/)
			const found: ReadToken[] = []
			let line = 0
			let character = 0
			for (let i = 0; i < answer.data.length; i += 5) {
				const [down = 0, along = 0, length = 0, type = 0, modifiers = 0] = answer.data.slice(i, i + 5)
				line += down
				character = down === 0 ? character + along : along
				found.push({
					text: (lines[line] ?? '').slice(character, character + length),
					type: legend.legend.tokenTypes[type] as string,
					line,
					character,
					declaration: modifiers === 1,
				})
			}
			return found
		},
		async stop() {
			await connection.sendRequest(ShutdownRequest.type)
			const exited = new Promise<number | null>((done) => child.once('exit', done))
			await connection.sendNotification(ExitNotification.type)
			const code = await exited
			connection.dispose()
			return code
		},
	}
}

export type Client = Awaited<ReturnType<typeof startClient>>
