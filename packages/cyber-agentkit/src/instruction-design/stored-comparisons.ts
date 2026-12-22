import { resolve } from 'node:path'
import type { InstructionModel } from '../instruction-language/instruction-model.js'
import { canonical } from '../references/reference-layers.js'
import type { Span } from '../skill-design/dependency-closure.js'
import { armLabels, type CompareResult, type SavedCompare } from './instruction-compare.js'
import { readWording, sectionOf, textHash, type Wording } from './wording.js'

/**
 * A stored result of `instruction compare` that measured a text of an instruction file (instruction-explain R45): the
 * whole file or one section, and where that text lies in the file now. `current` when the file still holds the text it
 * measured, so a change to that text would make it stale; otherwise it is out of date already.
 */
export type MeasuredText = {
	/** The name its result is kept under, such as `commits/refs` or `@plugin/delegation`. */
	name: string
	at: string
	winner: CompareResult['winner']
	/** Each wording as the author named it. */
	wordings: { A: string; B: string }
	span: Span
	current: boolean
}

/** Where a section and every subsection under it lie. */
function subtreeOf(model: InstructionModel, index: number): Span {
	const section = model.sections[index] as InstructionModel['sections'][number]
	const after = model.sections.findIndex((item, at) => at > index && item.level <= section.level)
	const last = model.sections[after < 0 ? model.sections.length - 1 : after - 1] as typeof section
	return { start: section.range.start, end: last.range.end }
}

/** Each text of the file a comparison can name, as `instruction compare` reads it, by its hash and where it lies. */
function measurable(path: string, text: string, model: InstructionModel): { hash: string; span: Span }[] {
	const whole = readWording(path, '.')
	return [
		...('problem' in whole ? [] : [{ hash: textHash(whole.text), span: { start: 0, end: text.length } }]),
		...model.sections.flatMap((section, index) => {
			// A section reads the same by its id as by its heading (instruction-compare R10), so one of the two is enough.
			const read = section.idPath ? readWording(`${path}#${section.idPath}`, '.') : sectionOf(text, section.heading)
			return 'problem' in read ? [] : [{ hash: textHash(read.text), span: subtreeOf(model, index) }]
		}),
	]
}

/** Where a wording the author named lies in the file, when the name still finds a part of this file. */
function namedSpan(wording: Wording, path: string, text: string, model: InstructionModel): Span | undefined {
	if (canonical(wording.path) !== canonical(path)) return undefined
	if (wording.section === undefined && wording.idPath === undefined) return { start: 0, end: text.length }
	const index = model.sections.findIndex((item) =>
		wording.idPath === undefined ? item.heading === wording.section : item.idPath === wording.idPath,
	)
	return index < 0 ? undefined : subtreeOf(model, index)
}

/**
 * The stored comparisons that measured a text of the file at `path`, by name. A result is of the file when a text it
 * compared is one the file holds now, wherever the author kept that wording; or, out of date, when a wording it names,
 * read from the folder its results are kept under, is in the file with another text.
 */
export function measuredTexts(
	path: string,
	text: string,
	model: InstructionModel,
	saved: readonly SavedCompare[],
): MeasuredText[] {
	if (!saved.length) return []
	const texts = measurable(path, text, model)
	return saved
		.flatMap(({ base, name, result }) => {
			const arms = armLabels.map((label) => result.wordings[label])
			const facts = {
				name,
				at: result.at,
				winner: result.winner,
				wordings: { A: result.wordings.A.source, B: result.wordings.B.source },
			}
			const held = texts.filter(({ hash }) => arms.some((arm) => arm.sha256 === hash))
			if (held.length) return held.map(({ span }): MeasuredText => ({ ...facts, span, current: true }))
			const spans = arms.flatMap((arm) => {
				const read = readWording(arm.source, resolve(base))
				return 'problem' in read ? [] : (namedSpan(read, path, text, model) ?? [])
			})
			return spans.slice(0, 1).map((span): MeasuredText => ({ ...facts, span, current: false }))
		})
		.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.span.start - b.span.start))
}
