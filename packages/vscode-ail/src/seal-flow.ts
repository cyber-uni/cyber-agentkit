// What happens between asking to seal a text and writing the seal. It knows no VS Code, so a test can play the user.

/** What sealing would do, as the server answers it. */
export type SealPreview<Edit> = {
	name: string
	covered: string
	confirms: boolean
	from?: string
	ask?: 'who' | 'source'
	edits: Edit[]
	version: number
}

/** What the flow asks of the editor and the user. */
export type SealSteps<Edit> = {
	/** `undefined` when there is nothing to seal; an error says why it cannot be. */
	preview: (from?: string) => Promise<SealPreview<Edit> | undefined>
	/** The answer, empty for none; `undefined` when the user leaves. */
	askFrom: (ask: 'who' | 'source', preview: SealPreview<Edit>) => Promise<string | undefined>
	/** Shows the covered text and what is written; `true` only when the user says to seal it. */
	confirm: (preview: SealPreview<Edit>) => Promise<boolean>
	/** The version of the document now. */
	version: () => number
	apply: (edits: Edit[]) => Promise<boolean>
	say: (message: string) => void
}

/** Seals one text. It writes only after the user confirmed the text on show, and only if that is still the text. */
export async function sealText<Edit>(steps: SealSteps<Edit>): Promise<boolean> {
	let preview: SealPreview<Edit> | undefined
	try {
		preview = await steps.preview()
		if (preview?.ask) {
			const from = await steps.askFrom(preview.ask, preview)
			if (from === undefined) return false
			if (from.trim() !== '') preview = await steps.preview(from.trim())
		}
	} catch (error) {
		steps.say((error as Error).message)
		return false
	}
	if (!preview) return false
	if (preview.edits.length === 0) {
		steps.say(`${preview.name} is sealed already, and its text has not changed since.`)
		return false
	}
	if (!(await steps.confirm(preview))) return false
	if (steps.version() !== preview.version) {
		steps.say('The file changed after you read the text, so nothing is sealed. Try again.')
		return false
	}
	if (await steps.apply(preview.edits)) return true
	steps.say(`The seal of ${preview.name} could not be written.`)
	return false
}
