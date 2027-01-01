// The requests a client seals with. It imports nothing of `cyber-agentkit`, since the test client reads it and the
// extension's type check reads that one, maybe while the library's `dist` is being built again.
import { RequestType, type TextDocumentPositionParams, type TextEdit } from 'vscode-languageserver/node'

/** What sealing would do, for the client to show before it applies `edits`. */
export type SealPreview = {
	/** The id as the file gives it, or the heading's words. */
	name: string
	kind: 'section' | 'entry'
	/** The text the seal covers, as the library reads it. */
	covered: string
	/** Whether the seal says that the owner confirmed the text. On an unsettled statement it records the text only. */
	confirms: boolean
	/** What `from` holds once it is written. */
	from?: string
	/** What `from` has to be asked for: who confirmed the text, or where it came from. Absent when it needs no answer. */
	ask?: 'who' | 'source'
	/** Empty when the text is sealed as it is. */
	edits: TextEdit[]
	/** The version of the document the edits are for. */
	version: number
}

export type SealParams = TextDocumentPositionParams & {
	/** What to set as `from` in the same write. */
	from?: string
}

/** Answers what sealing at a position would write, or an error with the reason it cannot. */
export const SealRequest = new RequestType<SealParams, SealPreview | null, void>('ail/seal')

/** Answers whether an open document opts in, so that a client shows its command only there. */
export const OptsInRequest = new RequestType<{ uri: string }, boolean, void>('ail/optsIn')
