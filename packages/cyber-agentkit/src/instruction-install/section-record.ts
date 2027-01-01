/**
 * What `--as section` wrote, kept beside the hook's copies so it can be found and taken out again. The text is kept as
 * written, which tells a section left as installed from one the user edited since.
 */
import { readFileSync, rmSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { writeJsonFile } from '../repository-format/write-json-file.js'

export type SectionRecord = {
	/** The instruction file, relative to the project or the home folder when inside it. */
	file: string
	text: string
	/** The newlines added before the text. */
	gap: string
	/** The install created the file. */
	created: boolean
	version: string
}

export class RecordError extends Error {}

export const recordFolder = (base: string) => join(base, '.agents', 'instructions')

export const recordPath = (base: string, name: string) => join(recordFolder(base), `${name}.sections.json`)

const isRecord = (value: unknown): value is SectionRecord => {
	const one = value as Partial<SectionRecord> | null
	return (
		typeof one?.file === 'string' &&
		typeof one.text === 'string' &&
		typeof one.gap === 'string' &&
		/^\n{0,2}$/.test(one.gap) &&
		one.text.trim() !== ''
	)
}

export function readRecord(path: string): SectionRecord[] {
	let text: string
	try {
		text = readFileSync(path, 'utf8')
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
		throw new RecordError(`${path} cannot be read: ${(error as Error).message}`)
	}
	try {
		const { sections } = JSON.parse(text) as { sections?: unknown }
		if (Array.isArray(sections) && sections.every(isRecord)) return sections
	} catch {}
	throw new RecordError(`${path} is not a record of installed sections, so it is left as it is.`)
}

export function writeRecord(path: string, sections: readonly SectionRecord[]): void {
	if (sections.length) writeJsonFile(path, { sections })
	else rmSync(path, { force: true })
}

/** The records with one more section, replacing an earlier one of the same text in the same file. */
export function withSection(
	sections: readonly SectionRecord[],
	base: string,
	target: string,
	section: Omit<SectionRecord, 'file'>,
): SectionRecord[] {
	const inside = relative(base, target)
	const file = inside.startsWith('..') || isAbsolute(inside) ? target : inside.replaceAll('\\', '/')
	const rest = sections.filter((one) => one.text !== section.text || resolve(base, one.file) !== target)
	return [...rest, { file, ...section }]
}
