import { join } from 'node:path'
import { withKey, withoutKey } from '../instruction-language/annotations.js'
import type { InstructionModel } from '../instruction-language/instruction-model.js'
import { readInstructionLayout } from '../instruction-language/parse-instruction-file.js'
import { editFrontmatter } from './create-reference.js'
import { candidateFiles, tryRead } from './reference-contribution.js'
import { hasBody, parseDocument, parseSections, sectionKey } from './reference-document.js'
import { formatOfFile } from './reference-format.js'
import type { ReferenceLayer } from './reference-layers.js'
import { addressedLine, forcedModel, modelOf } from './reference-model.js'
import { noticeKey } from './reference-notice.js'
import type { ExtendsStep } from './reference-stack.js'

/*
 * The two forms a file holds its picks in (statement-override R285): the laid-over list `ail.extends` of one that opted
 * in, and the front matter `extends`.
 */

const isMap = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

const listKey = 'ail.extends'

/** What a file that opts in for its picks alone says. */
const version = '1.0'

/**
 * Steps as a laid-over list in the comment's form, or `undefined` when a step says what a list has no form for: a list of
 * its own to build on (statement-override R288), a file twice (R270), or a section whose heading is no one address.
 * `keys` are the short keys the file declares.
 */
export function listOf(
	steps: readonly ExtendsStep[],
	{ name, layers, keys }: { name: string; layers: readonly ReferenceLayer[]; keys: ReadonlyMap<string, string> },
): string | undefined {
	const seen = new Set<string>()
	const once = (target: string) => {
		const file = target.replace(/#.*$/, '')
		const isRepeat =
			seen.has(target) || (target === file ? [...seen].some((one) => one.startsWith(`${file}#`)) : seen.has(file))
		seen.add(target)
		return !isRepeat
	}
	const items: string[] = []
	for (const step of steps) {
		if (step.extends?.length) return undefined
		const reference = `ref:${step.target}/${step.name ?? name}`
		const file = keys.get(reference) ?? reference
		const item = (target: string, merge: string | undefined) => {
			const own = step.extends ? `[no-base, ${target}]` : target
			items.push(merge === undefined ? own : `[${merge}, ${own}]`)
			return once(target)
		}
		if (!step.sections) {
			if (!item(file, step.merge)) return undefined
			continue
		}
		for (const section of step.sections) {
			const address = section.address ? section.heading : addressOf(section.heading, step, name, layers)
			if (address === undefined || !item(`${file}${address}`, section.merge ?? step.merge)) return undefined
		}
	}
	return items.join(', ')
}

/** The address of the top-level section a step takes by its heading, when it has one of its own. */
function addressOf(
	heading: string,
	step: ExtendsStep,
	name: string,
	layers: readonly ReferenceLayer[],
): string | undefined {
	const layer = layers.find(
		({ tier, plugin, skipped }) =>
			!skipped && (step.target === 'default' ? tier === 'default' : plugin === step.target),
	)
	const file =
		layer && candidateFiles(layer, step.name ?? name).find((one) => tryRead(join(layer.dir, one)) !== undefined)
	if (!layer || file === undefined || formatOfFile(file) !== 'markdown') return undefined
	const { body } = parseDocument(tryRead(join(layer.dir, file)) as string, () => {})
	const line = parseSections(body, () => {}).children.find(
		({ title }) => sectionKey(title) === sectionKey(heading),
	)?.line
	const section = forcedModel(body).sections.find(({ range }) => range.startLine - 1 === line)
	const address = section?.id === undefined ? undefined : `#${section.id}`
	return address !== undefined && addressedLine(body, address) === line ? address : undefined
}

/** The short keys a file declares, by the whole file each stands for. */
export const keysOf = (model: InstructionModel | undefined): ReadonlyMap<string, string> =>
	new Map(
		(model?.declarations ?? []).flatMap(({ key, target }) =>
			key === undefined || target.includes('#') ? [] : [[target, key] as const],
		),
	)

/** Whether a file writes picks, in either form. */
export function writesPicks(text: string): boolean {
	const { metadata, body } = parseDocument(text, () => {})
	const inner = metadata['metadata']
	return (
		'extends' in metadata ||
		(isMap(inner) && listKey in inner) ||
		modelOf(metadata, body)?.edges.some(({ relation }) => relation === 'extends') === true
	)
}

/**
 * The text with its picks in one form (statement-override R285): `list` in its laid-over list, opting it in when it has
 * not, or `values` in its front matter `extends`, or neither. `keys` are the other front matter keys to set or remove.
 */
export function withPicks(
	text: string,
	{ list, values, keys = {} }: { list?: string | undefined; values?: unknown; keys?: Record<string, unknown> },
): string {
	const { metadata, body } = parseDocument(text, () => {})
	const inner = isMap(metadata['metadata']) ? metadata['metadata'] : {}
	const optIn = modelOf(metadata, body)?.optIn
	const { [listKey]: held, ...rest } = inner
	const isInComment = optIn === 'comment'
	const written = list === undefined || isInComment ? rest : { ail: version, ...rest, [listKey]: list }
	const isChanged = held !== undefined || (list !== undefined && !isInComment)
	const edited = editFrontmatter(text, {
		extends: list === undefined ? values : undefined,
		...keys,
		...(isChanged ? { metadata: Object.keys(written).length ? written : undefined } : {}),
	})
	return isInComment ? withListInComment(edited, list) : edited
}

/** The text with the list of the comment that opts it in set or removed. */
function withListInComment(text: string, list: string | undefined): string {
	const comment = readInstructionLayout(text, 'reference.md')?.layout.comments.find(
		({ annotation }) => annotation?.version !== undefined,
	)
	if (!comment) return text
	const next = list === undefined ? withoutKey(comment.text, 'extends') : withKey(comment.text, 'extends', list)
	return text.replace(comment.text, () => next)
}

/** Whether a file whose picks were removed holds nothing more: no text, and no key but its notice and its opt-in. */
export function isLeftEmpty(text: string): boolean {
	const { metadata, body } = parseDocument(text, () => {})
	const inner = metadata['metadata']
	const isOptInOnly = isMap(inner) && Object.keys(inner).every((key) => key === 'ail')
	return (
		!hasBody(body.replace(/^\s*<!--\s*ail\s+[\d.]+\s*-->\s*$/, '')) &&
		Object.keys(metadata).every((key) => key === noticeKey || (key === 'metadata' && isOptInOnly))
	)
}
