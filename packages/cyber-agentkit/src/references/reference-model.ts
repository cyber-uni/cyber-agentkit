import type { InstructionModel } from '../instruction-language/instruction-model.js'
import { languageVersion, optInKey, optInMarker } from '../instruction-language/language-version.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { matchAddress } from '../instruction-language/section-address.js'

/** The model of a contribution's text, whose front matter is read apart from it; `undefined` when it does not opt in. */
export function modelOf(metadata: Record<string, unknown>, body: string): InstructionModel | undefined {
	return JSON.stringify(metadata).includes('ail') || body.includes('ail')
		? parseInstructionFile(body, 'reference.md', metadata)
		: undefined
}

/**
 * What to say of a contribution on an instruction language version this reader does not know, which is merged all the
 * same (R300); `undefined` for one on a known version, or that does not opt in. `where` names the file, for a label
 * that does not.
 */
export function unknownVersionWarning(model: InstructionModel | undefined, where?: string): string | undefined {
	if (!model?.problems.some(({ code }) => code === 'unknown-version')) return undefined
	const fix = model.optIn === 'comment' ? `\`${optInMarker}\`` : `\`${optInKey}\` (quoted, as a string)`
	return `${where === undefined ? 'it' : `\`${where}\``} declares AIL version ${JSON.stringify(model.version)}, which this reader does not know; it is loaded all the same; write ${fix}`
}

/** The model a text would have if it opted in, for an address of a file that did not. */
export const forcedModel = (body: string): InstructionModel =>
	parseInstructionFile(body, 'reference.md', { metadata: { ail: languageVersion } }) as InstructionModel

/**
 * The line, from 0, of the section an address names in a contribution's text, opted in or not; `undefined` when it names
 * none, more than one, or a statement.
 */
export function addressedLine(body: string, address: string): number | undefined {
	const model = forcedModel(body)
	const match = matchAddress(model, address.replace(/^#/, ''))
	if (match.status !== 'found' || match.kind !== 'section') return undefined
	const line = model.sections[match.index]?.range.startLine
	return line === undefined ? undefined : line - 1
}
