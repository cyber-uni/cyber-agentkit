import { type InstructionUse, otherFiles, usesOf } from './find-uses.js'
import { followOverrides, type InstructionBrokenOverride, type InstructionRewrittenAcross } from './follow-overrides.js'
import { isIdentifier } from './identifier.js'
import { type InstructionRealPath, instructionHome, repeatedAmong } from './instruction-home.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'
import type { InstructionReferenceOf } from './overrides.js'
import { parseInstructionFile, readInstructionLayout } from './parse-instruction-file.js'
import type { InstructionResealed } from './renew-seals.js'
import { type InstructionNoModel, whyNoModel } from './repeated-declaration.js'
import { changeDeclarations, type InstructionChangeRefusal, movedPaths, withoutOthers } from './rewrite-uses.js'
import { matchSection } from './section-address.js'
import { shiftHeadings, subtree, subtreeEnd } from './shift-headings.js'
import { normalizedText } from './source-text.js'
import { dependentsAcross, type InstructionTraceDependent } from './trace-instruction-id.js'

/** What splitting a section in one opted-in file answers (instruction-split R1 to R8). */
export type InstructionSplit =
	| InstructionNoModel
	| { status: 'rewritten'; text: string; resealed?: InstructionResealed[] }
	| { status: 'not-found' }
	| { status: 'invalid-split-point' }
	/** `uses` is each edge and mention of the split section that `edges` gives no part. */
	| { status: 'missing-edge'; uses: InstructionTraceDependent[] }
	| { status: 'invalid-level' }
	| InstructionChangeRefusal

/**
 * How a split names the second section, and the part each edge and mention of the split section names afterwards: the
 * original id or the new one, by the id of the section or entry that holds it, or by its line, as `line:12`.
 */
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
	| InstructionNoModel
	| InstructionBrokenOverride
	| InstructionRewrittenAcross
	| { status: 'not-found' }
	| { status: 'invalid-split-point' }
	/** `uses` is each edge and mention of the split section that `edges` gives no part. */
	| { status: 'missing-edge'; uses: InstructionTraceDependent[] }
	| { status: 'invalid-level' }
	| InstructionChangeRefusal

/**
 * Splits a declared section at a heading inside it and rewrites every same-file `depends` edge that
 * named the original section so it names the part the author chose (instruction-split R1 to R9).
 * Answers `not-opted-in` when the file does not opt in, and `repeated-declaration` when its front matter writes a declaration twice. The given text is not changed.
 */
export function splitInstructionSection(
	text: string,
	path: string,
	address: string,
	choice: InstructionSplitChoice,
): InstructionSplit {
	return withoutOthers(splitInstructionSectionAcross(text, path, address, choice))
}

/**
 * Splits a declared section and rewrites every `depends` edge that named the original section, in that file and in
 * each named other file, so the edge names the part the author chose (instruction-split-across-files R1 to R15).
 * Answers `not-opted-in` when the split file does not opt in. A named other file whose front matter writes a declaration twice refuses it, and one that does not opt in is left as written.
 * When the split is refused, no named file is rewritten. The given texts are not changed.
 * `realPath` tells which paths name one file, and `referenceOf` which files are contributions to a reference, so that
 * each override of the changed file changes with it, and one that cannot refuses the change.
 */
export function splitInstructionSectionAcross(
	text: string,
	path: string,
	address: string,
	choice: InstructionSplitChoice,
	others: readonly InstructionSplitOther[] = [],
	realPath?: InstructionRealPath,
	cites: readonly string[] = [],
	referenceOf?: InstructionReferenceOf,
): InstructionSplitAcross {
	const model = parseInstructionFile(text, path)
	if (model === undefined) return whyNoModel(text, path)
	const home = instructionHome(path, model, others, realPath, normalizedText(text), cites, referenceOf)
	const unread = repeatedAmong(home, others)
	if (unread !== undefined) return unread
	const plan = planSplit(model, address, choice)
	if (plan.status !== 'planned') return plan
	const edit = (source: string) => {
		const { level } = model.sections[plan.section] as InstructionSection
		const second = model.sections[plan.split] as InstructionSection
		const end = subtreeEnd(model.sections, plan.section)
		const leveled = shiftHeadings(source, path, plan.split, end, level - second.level)
		if (leveled === undefined) return { status: 'invalid-level' as const }
		return declareId(leveled, path, plan.split, choice.nextId) ?? { status: 'not-found' as const }
	}
	// The split is made once without its uses, to read where each declaration ends up.
	const alone = edit(normalizedText(text))
	if (typeof alone !== 'string') return alone
	const moved = movedPaths(model, parseInstructionFile(alone, path) ?? model)
	const files = otherFiles(home, others).map((file) => ({
		...file,
		model: parseInstructionFile(file.text, file.path) as InstructionModel,
	}))
	const part = (use: InstructionUse, file: { edges: InstructionSplitChoice['edges']; model: InstructionModel }) =>
		partOf(use, plan, moved, { ...choice, edges: file.edges }, file.model)
	const own = { path, model, text, edges: choice.edges }
	// An item of an override's list takes the whole section, which no one part is.
	const taken = files.find((file) =>
		usesOf(normalizedText(file.text), file.model, home).some(
			({ edge, idPath }) => edge.kind === 'edge' && edge.relation === 'extends' && idPath === plan.first,
		),
	)
	if (taken !== undefined) return { status: 'broken-override', path: taken.path }
	const uses = dependentsAcross(home, files, (use, file = own) => part(use, file) === null)
	if (uses.length > 0) return { status: 'missing-edge', uses }
	const changed = changeDeclarations(text, home, files, {
		address: (use, file = own) => part(use, file) ?? undefined,
		idPath: (use, file = own) => part(use, file) ?? use.idPath,
		once: true,
		edit,
	})
	const split = model.sections[plan.split] as InstructionSection
	const { id, idPath } = split
	const renamed =
		id === undefined || idPath === undefined || id === choice.nextId
			? undefined
			: { kind: 'section' as const, id, idPath, nextId: choice.nextId }
	return followOverrides(home, others, changed, { moved: (idPath) => moved.get(idPath) ?? idPath, renamed })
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
	const point = splitPoint(model, found.index, choice.at)
	if (point.status !== 'found') return point
	const split = model.sections[point.index] as InstructionSection
	// The second part is named by its own heading, so the next id is that anchor, or a bold ID to put on it.
	if (split.id !== choice.nextId && (!isIdentifier(choice.nextId) || isIdentifier(split.id ?? '')))
		return { status: 'invalid-id' }
	// The second part starts at this heading, so one above it in the section cannot come after it.
	const end = subtreeEnd(model.sections, found.index)
	if (model.sections.slice(point.index, end).some((one) => one.level < split.level))
		return { status: 'invalid-split-point' }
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
	}
}

/** The id path a use has after the split, `undefined` to leave it, or `null` when the author chose no part for it. */
function partOf(
	use: InstructionUse,
	plan: SplitPlan,
	moved: ReadonlyMap<string, string>,
	{ edges, nextId }: InstructionSplitChoice,
	model: InstructionModel,
): string | null | undefined {
	const next = moved.get(use.idPath)
	if (next !== undefined) return next
	if (use.kind !== 'section' || use.idPath !== plan.first) return undefined
	const chosen = choiceOf(use.edge, edges, model)
	if (chosen === undefined) return null
	// A part is named as any address is: by its id path or a trailing part of it.
	const names = (path: string) => path === chosen || path.endsWith(`/${chosen}`)
	if (chosen === nextId || names(plan.second)) return plan.second
	return chosen === plan.firstId || names(plan.first) ? plan.first : null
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

/** The text with the section at `index` named `nextId`: as it is when its heading already is, else with the bold ID on it. */
function declareId(source: string, path: string, index: number, nextId: string): string | undefined {
	const read = readInstructionLayout(source, path)
	const heading = read?.layout.headings[index]
	if (read === undefined || heading === undefined) return undefined
	if (read.model.sections[index]?.id === nextId) return source
	const lines = source.split('\n')
	lines[heading.line] = (lines[heading.line] as string).replace(/^( {0,3}(?:#{1,6}[ \t]+)?)/, `$1**${nextId}** `)
	return lines.join('\n')
}

/**
 * The part the author chose for a use: by the id path, a trailing part of it, or the id of the entry it sits in, then of
 * the section, or by its line as `line:12`.
 */
function choiceOf(
	use: { line: number; section?: number; entry?: number },
	edges: Readonly<Record<string, string>>,
	model: InstructionModel,
): string | undefined {
	const holders = [
		use.entry === undefined ? undefined : model.entries?.[use.entry],
		use.section === undefined ? undefined : model.sections[use.section],
	]
	const trailing = (path = '') => path.split('/').map((_, at, ids) => ids.slice(at).join('/'))
	const names = [`line:${use.line}`, ...holders.flatMap((holder) => [...trailing(holder?.idPath), holder?.id])]
	return names.flatMap((name) => (name === undefined ? [] : (edges[name] ?? [])))[0]
}
