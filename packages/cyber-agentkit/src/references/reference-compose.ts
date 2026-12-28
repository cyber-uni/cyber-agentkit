import { effectiveFrontMatter } from '../instruction-language/front-matter.js'
import { unusableOverride } from '../instruction-language/instruction-model.js'
import { commentMetadata, layMetadata } from '../instruction-language/merge-declarations.js'
import { Citations, type CitingFile, type PreparedText } from './reference-citations.js'
import type { WarnFn } from './reference-codes.js'
import type { Contribution } from './reference-contribution.js'
import { mergeDataText, mergesByKey } from './reference-data-merge.js'
import {
	applyContribution,
	type Composed,
	composedSections,
	emptyComposed,
	hasBody,
	type LaidText,
	type MergeOperation,
	type PickedSection,
	pickSections,
} from './reference-document.js'
import { forcedModel } from './reference-model.js'
import type { OperationSource } from './resolve-reference.js'

/** The outcome of a contribution left out because the document is a data file of another format. */
export function formatDiffers(format: string): string {
	return `not used (format differs from ${format})`
}

export type OrderedContribution = {
	contribution: Contribution
	operation: MergeOperation
	from: OperationSource
	/** A step's `sections`: only these top-level sections of the contribution apply (R52). */
	sections?: readonly PickedSection[] | undefined
	/** The contribution applies whole, and `sections` only gives some of its sections an operation (R247). */
	rest?: boolean | undefined
	/** The name another file cites the contribution by, when one can. */
	reference?: string | undefined
	/** A stack entry that merges data over the one below it even when its file writes no `extends`. */
	layered?: boolean | undefined
}

/**
 * A contribution cut to the sections its step lists (R52): its other sections are not used, and a
 * listed one it does not hold is skipped with a `section-not-held` warning. A data file has no
 * sections, so it is used whole.
 */
function picked(item: OrderedContribution, warnAt: (where: string) => WarnFn): Contribution {
	const { contribution, sections, rest = false } = item
	if (!sections || contribution.whole) return contribution
	const cut = pickSections(contribution.body, sections, rest)
	for (const heading of cut.missing) {
		warnAt(contribution.label)(
			'section-not-held',
			`the step's sections list "${heading}", which it does not hold; that entry is skipped`,
		)
	}
	return { ...contribution, body: cut.body, hasBody: hasBody(cut.body) }
}

/**
 * A data contribution that writes `extends` laid over the data file below it, key by key; `undefined` when it
 * answers whole instead (another format, or a file that does not parse, which warns).
 */
function mergedWhole(
	below: Contribution,
	over: Contribution,
	warnAt: (where: string) => WarnFn,
): Contribution | undefined {
	if (!mergesByKey(over.format) || below.format !== over.format) return undefined
	const result = mergeDataText(below.body, over.body, over.format)
	if ('problem' in result) {
		const at = result.problem === 'over' ? over : below
		warnAt(at.label)('data-merge-invalid', `${result.why}; ${over.label} answers whole instead of merging`)
		return undefined
	}
	return { ...over, body: result.content }
}

/** Whether a contribution is of one person or managed, so a change it makes is no change of the author's (statement-override R278). */
const isPersonal = ({ layer }: Contribution) =>
	layer.tier === 'user' || layer.tier === 'local' || layer.tier === 'managed'

/** A contribution that opted in, as it is laid over what is below, and as other files cite it. */
export type LaidContribution = { contribution: Contribution; laid: LaidText; file: CitingFile }

/**
 * An opted-in contribution with its citations held, and its `extends`, `remove`, and `over` read and taken out;
 * `undefined` for any other, which is read as it was before the instruction language had them.
 */
export function laidContribution(
	original: Contribution,
	cut: Contribution,
	citations: Citations,
	{ operation, reference }: Pick<OrderedContribution, 'operation' | 'reference'>,
	warn: WarnFn,
): LaidContribution | undefined {
	const { model, label, layer, metadata, body } = original
	if (!model || original.whole) return undefined
	for (const { code, message } of model.problems)
		if (code === unusableOverride) warn('statement-unmatched', message, { own: true })
	const file: CitingFile = { label, layer, reference, body, metadata, model }
	const prepared: PreparedText = citations.prepare(file, cut.body === body ? undefined : cut.body)
	return {
		contribution: { ...cut, body: prepared.body, metadata: prepared.metadata },
		laid: {
			personal: isPersonal(original),
			overrides: prepared.overrides,
			sections: prepared.sections,
			restore: (text) => citations.restore(text),
			ownOperation: original.merge === operation,
		},
		file,
	}
}

/** Applies the contributions bottom first, each with its operation, recording what each did to the trace. */
export function composeOrder(order: readonly OrderedContribution[], warnAt: (where: string) => WarnFn) {
	const citations = new Citations()
	const laid = new Map<Contribution, LaidContribution>()
	let composed: Composed = emptyComposed()
	let applied: Contribution[] = []
	let removedBy: Contribution | undefined
	const used: Contribution[] = []
	let whole: Contribution | undefined
	for (const item of order) {
		const { operation, from } = item
		const cut = picked(item, warnAt)
		const { entry } = cut
		const warnHere: WarnFn = (code, message, origin) =>
			warnAt(cut.label)(code, message, origin && { layer: cut.layer, ...origin })
		const read = laidContribution(item.contribution, cut, citations, item, warnHere)
		const contribution = read?.contribution ?? cut
		if (read) laid.set(contribution, read)
		if (contribution.whole && contribution.hasBody) {
			const merged =
				whole && (contribution.steps !== undefined || item.layered)
					? mergedWhole(whole, contribution, warnAt)
					: undefined
			if (merged) {
				entry.operation = 'patch'
				entry.operationFrom = 'default'
				entry.outcome = 'used'
				applied = [...applied, contribution]
				whole = merged
				used.push(contribution)
				continue
			}
			if (
				(contribution.steps !== undefined || item.layered) &&
				!mergesByKey(contribution.format) &&
				(whole || applied.length)
			) {
				warnAt(contribution.label)(
					'data-not-merged',
					`it answers whole: only YAML and JSON merge key by key, and this is ${contribution.format}`,
				)
			}
			entry.operation = 'replace'
			entry.operationFrom = 'default'
			for (const below of applied) below.entry.outcome = `shadowed by ${contribution.label} (replace)`
			applied = [contribution]
			composed = { ...emptyComposed(), removed: composed.removed }
			whole = contribution
			removedBy = undefined
			entry.outcome = 'used'
			used.push(contribution)
			continue
		}
		if (whole && operation !== 'remove' && contribution.hasBody) {
			entry.operation = operation
			entry.operationFrom = from
			entry.outcome = formatDiffers(whole.format)
			warnAt(contribution.label)(
				'format-mismatch',
				`it is ignored: ${whole.label} is ${whole.format}, which a Markdown contribution cannot compose with`,
			)
			continue
		}
		if (operation === 'remove') whole = undefined
		entry.operation = operation
		entry.operationFrom = from
		if (operation === 'remove') {
			if (contribution.hasBody)
				warnHere('remove-body-ignored', 'a merge: remove contribution has a body; it is ignored')
			for (const below of applied) below.entry.outcome = `shadowed by ${contribution.label} (remove)`
			for (const row of composedSections(composed)) {
				if (row.path !== '(before the first heading)') composed.removed.push({ path: row.path, by: contribution.label })
			}
			const removed = composed.removed
			applied = []
			composed = { ...emptyComposed(), removed }
			removedBy = contribution
			entry.outcome = 'used'
			used.push(contribution)
			continue
		}
		if (!contribution.hasBody) {
			entry.outcome = entry.extendsOutcome ?? 'used'
			if (!entry.extendsOutcome) used.push(contribution)
			continue
		}
		if (operation === 'replace') {
			for (const below of applied) below.entry.outcome = `shadowed by ${contribution.label} (replace)`
			applied = []
		}
		composed = applyContribution(composed, contribution.body, operation, contribution.label, warnHere, {
			laid: read?.laid,
		})
		applied.push(contribution)
		removedBy = undefined
		entry.outcome = 'used'
		used.push(contribution)
	}

	/** The files the document was built from, bottom first, for a citation of one; a file that did not opt in can be cited too. */
	const cited = applied.map(
		(contribution): CitingFile => laid.get(contribution)?.file ?? plainFile(contribution, order),
	)
	return { composed, applied, removedBy, used, whole, citations, cited, laid: [...laid.values()] }
}

/** A file that did not opt in, as another one cites it: its headings and bold IDs are read as if it had. */
function plainFile(contribution: Contribution, order: readonly OrderedContribution[]): CitingFile {
	const { label, layer, path, body, metadata } = contribution
	return {
		label,
		layer,
		reference: order.find((item) => item.contribution.path === path)?.reference,
		body,
		metadata,
		model: forcedModel(contribution.whole ? '' : body),
	}
}

/** Keys that say how a contribution applies, how it was generated, or what a reader of the file should do (`notice`), not what it holds: `metadata` leaves them out (UC8). */
export const recordKeys = ['merge', 'extends', 'sources', 'request', 'notice', 'locked'] as const

const isMap = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Lower first, so a higher contribution wins a key both set; the keys `recordKeys` names stay out, and the trace carries
 * each as written. `metadata` merges one level deep (R174): an override's keys add or replace single keys. A `metadata`
 * that is not a map contributes no keys, and warns (R175). A short key a layer declares replaces the one below it, under
 * either word, and when the document opts in by its front matter, a layer that opts in by the comment form gives its
 * short keys there too, since that comment is no opt-in of the document (instruction-model/imports R11).
 */
export function composedMetadata(
	contributions: readonly Contribution[],
	warnAt?: (where: string) => WarnFn,
): Record<string, unknown> {
	const metadata: Record<string, unknown> = Object.assign({}, ...contributions.map(({ metadata }) => metadata))
	const optsIn = contributions.some(({ metadata: one }) => isMap(one['metadata']) && 'ail' in one['metadata'])
	let inner: Record<string, unknown> = {}
	let held = false
	for (const contribution of contributions) {
		if (optsIn && !contribution.whole && effectiveFrontMatter(contribution.metadata) === undefined)
			inner = layMetadata(inner, commentMetadata(contribution.body))
		if (!('metadata' in contribution.metadata)) continue
		const value = contribution.metadata['metadata']
		if (isMap(value)) {
			inner = layMetadata(inner, value)
			held = true
		} else {
			warnAt?.(contribution.label)(
				'frontmatter-invalid',
				'its `metadata` is not a map, so it contributes no `metadata` keys',
			)
		}
	}
	if (held) metadata['metadata'] = inner
	else delete metadata['metadata']
	for (const key of recordKeys) delete metadata[key]
	return metadata
}

export function withNewline(content: string): string {
	return content.endsWith('\n') ? content : `${content}\n`
}

export function trimLeadingBlank(content: string): string {
	return content.replace(/^(?:[ \t]*\r?\n)+/, '')
}
