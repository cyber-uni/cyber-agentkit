import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { adjustHeadings, subtree } from './move-instruction-section.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import type { InstructionUnlocatedEdge } from './parse-instruction-tree.js'
import {
	ambiguousUse,
	asWritten,
	type InstructionUse,
	normalizedText,
	otherFiles,
	rewriteOthers,
	rewriteUses,
	usesOf,
} from './rewrite-uses.js'
import { idGrammar, matchSection } from './section-address.js'

const sectionIdPattern = new RegExp(`^${idGrammar}$`)

/** What splitting a section in one opted-in file answers (instruction-split R1 to R8). */
export type InstructionSplit =
	| { status: 'rewritten'; text: string }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-split-point' }
	| { status: 'invalid-id' }
	| { status: 'duplicate-id' }
	| { status: 'missing-edge' }
	| { status: 'invalid-level' }

/** How a split names the second section and where each dependent edge goes. */
export type InstructionSplitChoice = {
	at: string
	nextId: string
	edges: Readonly<Record<string, string>>
}

/** One named other file an across-files split may rewrite. */
export type InstructionSplitOther = {
	text: string
	path: string
	edges: Readonly<Record<string, string>>
}

/** One named other file whose text an across-files split rewrote. */
export type InstructionSplitFile = {
	path: string
	text: string
}

/** What splitting a section across named files answers (instruction-split-across-files R1 to R15). */
export type InstructionSplitAcross =
	| { status: 'rewritten'; text: string; others: InstructionSplitFile[] }
	| { status: 'not-found' }
	| InstructionUnlocatedEdge
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-split-point' }
	| { status: 'invalid-id' }
	| { status: 'duplicate-id' }
	| { status: 'missing-edge' }
	| { status: 'invalid-level' }

/**
 * Splits a declared section at a heading inside it and rewrites every same-file `depends` edge that
 * named the original section so it names the part the author chose (instruction-split R1 to R9).
 * Answers `undefined` when the file does not opt in. The given text is not changed.
 */
export function splitInstructionSection(
	text: string,
	path: string,
	address: string,
	choice: InstructionSplitChoice,
): InstructionSplit | undefined {
	const source = normalizedText(text)
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const plan = planSplit(model, address, choice)
	if (plan.status !== 'planned') return plan
	const home = { path, model }
	if (usesOf(model, home).some((use) => partOf(use, plan, choice, model) === null)) return { status: 'missing-edge' }
	const rewritten = rewriteUses(source, path, home, (use) => partOf(use, plan, choice, model))
	if (typeof rewritten !== 'string') return rewritten
	const sections = parseInstructionFile(rewritten, path)?.sections
	const section = sections?.[plan.section]
	const second = sections?.[plan.split]
	if (sections === undefined || section === undefined || second === undefined) return { status: 'not-found' }
	const { end } = subtree(sections, plan.section, rewritten.length)
	const adjusted = adjustHeadings(rewritten.slice(second.range.start, end), section.level - second.level)
	if (adjusted === undefined) return { status: 'invalid-level' }
	const leveled = `${rewritten.slice(0, second.range.start)}${adjusted}${rewritten.slice(end)}`
	const declared = declareId(leveled, path, second.range.startLine, choice.nextId)
	if (declared === undefined) return { status: 'not-found' }
	const after = parseInstructionFile(declared, path)
	const paths = after === undefined ? undefined : ambiguousUse(source, declared, path, home, after)
	if (paths !== undefined) return { status: 'ambiguous', paths }
	return { status: 'rewritten', text: asWritten(text, declared) }
}

/**
 * Splits a declared section and rewrites every `depends` edge that named the original section, in that file and in
 * each named other file, so the edge names the part the author chose (instruction-split-across-files R1 to R15).
 * Answers `undefined` when the split file does not opt in. A named other file that does not opt in is left as written.
 * When the split is refused, no named file is rewritten. The given texts are not changed.
 */
export function splitInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	choice: InstructionSplitChoice,
	others: readonly InstructionSplitOther[] = [],
): InstructionSplitAcross | undefined {
	const split = splitInstructionSection(text, path, address, choice)
	if (split?.status !== 'rewritten') return split
	const model = parseInstructionFile(text, path) as InstructionModel
	const plan = planSplit(model, address, choice)
	if (plan.status !== 'planned') return plan
	const home = { path, model }
	const files = otherFiles(path, others).map((file) => ({
		...file,
		model: parseInstructionFile(file.text, file.path) as InstructionModel,
	}))
	const part = (use: InstructionUse, file: (typeof files)[number]) =>
		partOf(use, plan, { ...choice, edges: file.edges }, file.model)
	if (files.some((file) => usesOf(file.model, home).some((use) => part(use, file) === null)))
		return { status: 'missing-edge' }
	const rewritten = rewriteOthers(home, split.text, files, part)
	return Array.isArray(rewritten) ? { ...split, others: rewritten } : rewritten
}

type SplitPlan = {
	status: 'planned'
	/** The indexes in `sections` of the section to split and of the heading the second part starts at. */
	section: number
	split: number
	/** The id path of the first part, which is the section's own, and of the second part. */
	first: string
	second: string
	firstId: string
	/** The id path each declaration of the second part has after the split, by the one it has now. */
	moved: ReadonlyMap<string, string>
}

function planSplit(
	model: InstructionModel,
	address: string,
	choice: InstructionSplitChoice,
): SplitPlan | Exclude<InstructionSplit, { status: 'rewritten' }> {
	const found = matchSection(model.sections, address)
	if (found.status === 'none') return { status: 'not-found' }
	if (found.status === 'ambiguous') return { status: 'ambiguous', paths: found.paths }
	const section = model.sections[found.index]
	if (section?.id === undefined || section.idPath === undefined) return { status: 'not-found' }
	if (!sectionIdPattern.test(choice.nextId)) return { status: 'invalid-id' }
	const point = splitPoint(model, found.index, choice.at)
	if (point.status !== 'found') return point
	const split = model.sections[point.index] as InstructionSection
	if (split.id !== undefined && split.id !== choice.nextId) return { status: 'invalid-id' }
	const parent = section.idPath.slice(0, section.idPath.lastIndexOf('/') + 1)
	const second = `${parent}${choice.nextId}`
	// The split heading may already have the new id: it is the second part, not a duplicate of it.
	const rest = [...model.sections, ...(model.entries ?? [])].filter((one) => one !== split)
	if (matchSection(rest, second).status !== 'none') return { status: 'duplicate-id' }
	return {
		status: 'planned',
		section: found.index,
		split: point.index,
		first: section.idPath,
		second,
		firstId: section.id,
		moved: movedPaths(model, found.index, point.index, second),
	}
}

/** The id path a use has after the split, `undefined` to leave it, or `null` when the author chose no part for it. */
function partOf(
	use: InstructionUse,
	plan: SplitPlan,
	{ edges, nextId }: InstructionSplitChoice,
	model: InstructionModel,
): string | null | undefined {
	const moved = plan.moved.get(use.idPath)
	if (moved !== undefined) return moved
	if (use.kind !== 'section' || use.idPath !== plan.first) return undefined
	const chosen = choiceOf(use.edge, edges, model)
	if (chosen === plan.second || chosen === nextId) return plan.second
	return chosen === plan.first || chosen === plan.firstId ? plan.first : null
}

function splitPoint(
	model: InstructionModel,
	sectionIndex: number,
	at: string,
):
	| { status: 'found'; index: number }
	| { status: 'not-found' }
	| { status: 'ambiguous'; paths: string[] }
	| { status: 'invalid-split-point' } {
	const section = model.sections[sectionIndex] as InstructionSection
	const end = subtree(model.sections, sectionIndex, Number.POSITIVE_INFINITY).end
	const inside = model.sections
		.map((one, index) => ({ one, index }))
		.filter(
			({ one, index }) => index !== sectionIndex && one.range.start >= section.range.start && one.range.start < end,
		)
	const byAddress = matchSection(model.sections, at)
	if (byAddress.status === 'ambiguous') return { status: 'ambiguous', paths: byAddress.paths }
	if (byAddress.status === 'found') {
		const match = inside.find(({ index }) => index === byAddress.index)
		if (match === undefined || match.one.level <= section.level) return { status: 'invalid-split-point' }
		return { status: 'found', index: match.index }
	}
	const byHeading = inside.filter(({ one }) => one.heading === at)
	if (byHeading.length === 0) return { status: 'invalid-split-point' }
	if (byHeading.length > 1)
		return {
			status: 'ambiguous',
			paths: byHeading.map(({ one }) => one.idPath ?? one.heading),
		}
	const only = byHeading[0] as { one: InstructionSection; index: number }
	if (only.one.level <= section.level) return { status: 'invalid-split-point' }
	return { status: 'found', index: only.index }
}

function declareId(source: string, path: string, headingLine: number, nextId: string): string | undefined {
	const model = parseInstructionFile(source, path)
	if (model === undefined) return undefined
	const section = model.sections.find((one) => one.range.startLine === headingLine)
	if (section?.id === nextId) return source
	const lines = source.split('\n')
	const heading = lines[headingLine - 1]
	if (heading === undefined) return undefined
	const insertAt = lineOffset(source, headingLine) + heading.length
	const after = source.slice(insertAt)
	const annotation = after.match(/^\n<!-- ail [^>]*-->/)
	if (annotation) {
		const body = annotation[0]
		if (/\bid:/.test(body)) return undefined
		const rewritten = body.replace('<!-- ail ', `<!-- ail id: ${nextId}; `)
		return `${source.slice(0, insertAt)}${rewritten}${source.slice(insertAt + body.length)}`
	}
	return `${source.slice(0, insertAt)}\n<!-- ail id: ${nextId} -->${after}`
}

function choiceOf(
	dependent: { line: number; section?: number; entry?: number },
	edges: Readonly<Record<string, string>>,
	model?: InstructionModel,
): string | undefined {
	if (model !== undefined) {
		const declared =
			dependent.entry !== undefined
				? model.entries?.[dependent.entry]?.idPath
				: dependent.section !== undefined
					? model.sections[dependent.section]?.idPath
					: undefined
		if (declared !== undefined && edges[declared] !== undefined) return edges[declared]
		const id =
			dependent.entry !== undefined
				? model.entries?.[dependent.entry]?.id
				: dependent.section !== undefined
					? model.sections[dependent.section]?.id
					: undefined
		if (id !== undefined && edges[id] !== undefined) return edges[id]
	}
	if (dependent.section !== undefined && edges[`section:${dependent.section}`] !== undefined)
		return edges[`section:${dependent.section}`]
	if (dependent.entry !== undefined && edges[`entry:${dependent.entry}`] !== undefined)
		return edges[`entry:${dependent.entry}`]
	return edges[`line:${dependent.line}`] ?? edges[String(dependent.line)]
}

/** The id path a declaration in the second part has after the split. The root is the split heading's id path, or the original section's when that heading has none. */
function followedPath(old: string, root: string, secondPath: string): string | undefined {
	if (old === root) return secondPath
	if (old.startsWith(`${root}/`)) return `${secondPath}${old.slice(root.length)}`
	return undefined
}

function movedPaths(
	model: InstructionModel,
	sectionIndex: number,
	splitIndex: number,
	secondPath: string,
): Map<string, string> {
	const section = model.sections[sectionIndex]
	const split = model.sections[splitIndex]
	if (section?.idPath === undefined || split === undefined) return new Map()
	const root = split.idPath ?? section.idPath
	const end = subtree(model.sections, sectionIndex, Number.POSITIVE_INFINITY).end
	const moved = new Map<string, string>()
	const consider = (idPath: string | undefined, start: number) => {
		if (idPath === undefined || start < split.range.start || start >= end) return
		const next = followedPath(idPath, root, secondPath)
		if (next !== undefined) moved.set(idPath, next)
	}
	for (const one of model.sections) consider(one.idPath, one.range.start)
	for (const one of model.entries ?? []) consider(one.idPath, one.range.start)
	return moved
}

function lineOffset(source: string, line: number): number {
	let at = 0
	for (let current = 1; current < line; current += 1) {
		const next = source.indexOf('\n', at)
		if (next < 0) return source.length
		at = next + 1
	}
	return at
}
