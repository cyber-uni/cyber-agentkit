import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { readInstructionLayout } from './parse-instruction-file.js'
import { replaceSpans, type Span } from './source-text.js'

/** A seal a change wrote again, because the change rewrote words it covers. */
export type InstructionResealed = {
	/** The file that holds it. */
	path: string
	/** The id path of the section or the statement, or the heading of a section that has none. */
	address: string
	/** The line it starts on, after the change. */
	line: number
}

/** Which declarations of a text are which of the text it becomes, as pairs of indexes: before, then after. */
export type SealPairs = { sections: [number, number][]; entries: [number, number][] }

const inOrder = (count: number, from = 0, to = from): [number, number][] =>
	Array.from({ length: count }, (_, at) => [from + at, to + at])

/** Every declaration, for a change that keeps their order. */
export function everySeal(before: InstructionModel, after: InstructionModel): SealPairs {
	const same = (was = 0, now = 0) => (was === now ? inOrder(was) : [])
	return {
		sections: same(before.sections.length, after.sections.length),
		entries: same(before.entries?.length, after.entries?.length),
	}
}

/** The section at `at`, with what is under it, for a move that puts it where the id path `to` names. */
export function sealsWithin(before: InstructionModel, at: number, after: InstructionModel, to: string): SealPairs {
	const moved = after.sections.findIndex(({ idPath }) => idPath === to)
	const top = before.sections[at] as InstructionSection
	if (moved < 0) return { sections: [], entries: [] }
	let end = at + 1
	while (end < before.sections.length && (before.sections[end] as InstructionSection).level > top.level) end++
	const within = (model: InstructionModel, first: number) =>
		(model.entries ?? []).flatMap(({ section }, index) =>
			section !== undefined && section >= first && section < first + end - at ? [index] : [],
		)
	const [was, now] = [within(before, at), within(after, moved)]
	return {
		sections: inOrder(end - at, at, moved),
		entries: was.length === now.length ? was.map((index, one) => [index, now[one] as number]) : [],
	}
}

/**
 * Writes again, in the text a change answers, each seal that was valid in the text it was given and no longer matches.
 * A seal that was broken before stays as written, so that a change made by hand is never hidden. Takes and answers
 * normalized text, and also answers the seals it wrote.
 */
export function renewSeals(
	before: string,
	after: string,
	path: string,
	pairs: (before: InstructionModel, after: InstructionModel) => SealPairs = everySeal,
): { text: string; seals: string[] } {
	const was = before === after ? undefined : readInstructionLayout(before, path)
	const now = was === undefined ? undefined : readInstructionLayout(after, path)
	if (was === undefined || now === undefined) return { text: after, seals: [] }
	const { sections, entries } = pairs(was.model, now.model)
	const spans: Span[] = []
	const seals: string[] = []
	for (const [kind, list] of [
		['section', sections],
		['entry', entries],
	] as const) {
		const declared = (model: InstructionModel) => (kind === 'section' ? model.sections : (model.entries ?? []))
		for (const [from, to] of list) {
			const old = declared(was.model)[from]
			const next = declared(now.model)[to]
			if (old?.seal === undefined || old.seal !== old.covered) continue
			const seal = next?.covered
			if (next?.seal === undefined || seal === undefined || seal === next.seal) continue
			seals.push(seal)
			for (const written of now.layout.seals) {
				if (written.kind !== kind || written.index !== to) continue
				const { start, end } = written.range
				if (after.slice(start, end).includes(old.seal))
					spans.push({ start, end, text: after.slice(start, end).replace(old.seal, seal) })
			}
		}
	}
	return { text: replaceSpans(after, spans), seals }
}

/** Where each of the written seals ends up valid; one a later edit broke again is not named. */
export function resealedIn(text: string, path: string, seals: readonly string[]): InstructionResealed[] {
	if (seals.length === 0) return []
	const model = readInstructionLayout(text, path)?.model
	if (model === undefined) return []
	const left = [...seals]
	return [...model.sections, ...(model.entries ?? [])].flatMap((one) => {
		const at = one.seal === undefined || one.seal !== one.covered ? -1 : left.indexOf(one.seal)
		if (at < 0) return []
		left.splice(at, 1)
		const address = one.idPath ?? ('heading' in one ? one.heading : (one.id as string))
		return [{ path, address, line: 'heading' in one ? one.range.startLine : one.line }]
	})
}
