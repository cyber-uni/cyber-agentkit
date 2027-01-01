// Seals a statement or a section from the editor. A seal can say that the owner confirmed a text, so this shows the text
// and asks, each time. It is the only place that writes a seal, and only its command starts it.
import {
	commands,
	type Disposable,
	EventEmitter,
	languages,
	TabInputText,
	type TextEdit,
	Uri,
	ViewColumn,
	WorkspaceEdit,
	window,
	workspace,
} from 'vscode'
import type { LanguageClient, TextEdit as ProtocolEdit } from 'vscode-languageclient/node'
import { documentSelector } from './document-selector.js'
import { type SealPreview, sealText } from './seal-flow.js'

/** What the server is told at its start: that this client has the command its actions run. */
export const sealOptions = { seal: true }

const command = 'ail.seal'
/** Shows the menu item: the file in front opts in. */
const optedIn = 'ail.optedIn'
const scheme = 'ail-seal'
/** More than this does not fit a dialog, so it opens in an editor. */
const fits = { lines: 15, characters: 900 }

export function registerSeal(client: LanguageClient): Disposable[] {
	const long = new Map<string, string>()
	const changed = new EventEmitter<Uri>()
	return [
		// From an action come the protocol's URI and position; from a menu, VS Code's URI; from the palette, nothing.
		commands.registerCommand(command, (at?: string | Uri, position?: { line: number; character: number }) => {
			const editor = window.activeTextEditor
			const uri = typeof at === 'string' ? Uri.parse(at) : editor?.document.uri
			const place = typeof at === 'string' && position ? position : editor?.selection.active
			return uri && place ? seal(client, uri, place, { texts: long, changed }) : undefined
		}),
		workspace.registerTextDocumentContentProvider(scheme, {
			onDidChange: changed.event,
			provideTextDocumentContent: (uri) => long.get(uri.toString()) ?? '',
		}),
		changed,
		...followOptIn(client),
	]
}

async function seal(
	client: LanguageClient,
	uri: Uri,
	position: { line: number; character: number },
	long: { texts: Map<string, string>; changed: EventEmitter<Uri> },
): Promise<void> {
	const document = await workspace.openTextDocument(uri)
	const textDocument = { uri: client.code2ProtocolConverter.asUri(uri) }
	await sealText<ProtocolEdit>({
		preview: async (from) =>
			(await client.sendRequest<SealPreview<ProtocolEdit> | null>('ail/seal', {
				textDocument,
				position: { line: position.line, character: position.character },
				...(from === undefined ? {} : { from }),
			})) ?? undefined,
		askFrom: async (ask, { name, from }) =>
			window.showInputBox({
				title: `Seal ${name}`,
				prompt: [
					ask === 'who' ? 'Who confirmed this text, and when?' : 'Where did this text come from?',
					'It is recorded as `from`.',
					from === undefined ? 'Leave it empty to record nothing.' : 'What is recorded now was for the old text.',
				].join(' '),
				placeHolder: ask === 'who' ? 'Ada 2026-12-24' : 'package.json',
				...(from === undefined ? {} : { value: from }),
				ignoreFocusOut: true,
			}),
		confirm: (preview) => confirm(preview, long),
		version: () => document.version,
		apply: async (edits) => {
			const edit = new WorkspaceEdit()
			edit.set(uri, (await client.protocol2CodeConverter.asTextEdits(edits)) as TextEdit[])
			return workspace.applyEdit(edit)
		},
		say: (message) => void window.showInformationMessage(message),
	})
}

async function confirm(
	{ name, covered, confirms, from }: SealPreview<ProtocolEdit>,
	{ texts, changed }: { texts: Map<string, string>; changed: EventEmitter<Uri> },
): Promise<boolean> {
	const says = confirms
		? 'The seal says that the owner confirmed this text.'
		: 'The seal records this text as it is now. It does not say that anyone confirmed it.'
	const recorded = `from: ${from ?? 'not recorded'}`
	if (covered.split('\n').length <= fits.lines && covered.length <= fits.characters) {
		const answer = await window.showInformationMessage(
			`Seal ${name}?`,
			{ modal: true, detail: `${covered}\n\n${recorded}\n\n${says}` },
			'Seal',
		)
		return answer === 'Seal'
	}
	// A dialog would cut a long text, and the user has to be able to read all of it while it asks.
	const uri = Uri.from({ scheme, path: `/Text that the seal of ${name.replace(/[\\/?#]/g, ' ')} covers` })
	texts.set(uri.toString(), covered)
	changed.fire(uri)
	const shown = await languages.setTextDocumentLanguage(await workspace.openTextDocument(uri), 'markdown')
	await window.showTextDocument(shown, {
		viewColumn: ViewColumn.Beside,
		preserveFocus: true,
		preview: true,
	})
	const yes = { label: 'Seal this text', detail: `${recorded}. ${says}` }
	const answer = await window.showQuickPick([{ label: 'Do not seal' }, yes], {
		title: `Seal ${name}? The text it covers is open beside the file.`,
		ignoreFocusOut: true,
	})
	texts.delete(uri.toString())
	const tabs = window.tabGroups.all.flatMap((group) => group.tabs)
	await window.tabGroups.close(
		tabs.filter(({ input }) => input instanceof TabInputText && input.uri.toString() === uri.toString()),
	)
	return answer === yes
}

/** Keeps the key that shows the menu item in step with the editor in front. */
function followOptIn(client: LanguageClient): Disposable[] {
	let asked = 0
	let pause: NodeJS.Timeout | undefined
	const ask = async () => {
		const turn = ++asked
		const document = window.activeTextEditor?.document
		const optsIn =
			document !== undefined &&
			languages.match(documentSelector, document) > 0 &&
			client.isRunning() &&
			(await client
				.sendRequest<boolean>('ail/optsIn', { uri: client.code2ProtocolConverter.asUri(document.uri) })
				.catch(() => false))
		// Another editor may have come to the front since.
		if (turn === asked) await commands.executeCommand('setContext', optedIn, optsIn)
	}
	return [
		window.onDidChangeActiveTextEditor(ask),
		workspace.onDidChangeTextDocument(({ document }) => {
			if (document !== window.activeTextEditor?.document) return
			clearTimeout(pause)
			pause = setTimeout(ask, 300)
		}),
		client.onDidChangeState(ask),
		{ dispose: () => clearTimeout(pause) },
	]
}
