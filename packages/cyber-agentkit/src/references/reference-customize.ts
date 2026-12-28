import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, sep } from 'node:path'
import { writeWrittenOver } from '../instruction-language/written-over.js'
import { editFrontmatter } from './create-reference.js'
import type { LoadReferenceOptions } from './load-reference.js'
import { baseLayers, type GeneratorBase, generatorBase } from './reference-base.js'
import { interfaceLookup } from './reference-check.js'
import type { ReferenceWarning } from './reference-codes.js'
import { parseDocument } from './reference-document.js'
import { ReferenceFailure } from './reference-error.js'
import { familyInterfaces } from './reference-implementations.js'
import { hasTextIn, stepsOfFile } from './reference-laid-over.js'
import type { ReferenceLayers } from './reference-layers.js'
import { modelOf } from './reference-model.js'
import { type FamilyName, isFamilyName, parseFamily } from './reference-name.js'
import { noticeKey, referenceNotice } from './reference-notice.js'
import { isLeftEmpty, keysOf, listOf, withPicks, writesPicks } from './reference-picks.js'
import {
	generatedFrontmatter,
	isGenerated,
	type ReferenceSource,
	recordedSources,
	sourceCatalog,
} from './reference-sources.js'
import { type ExtendsStep, readExtends } from './reference-stack.js'
import { describeAnswer, hiddenWarning } from './reference-write.js'
import { type CustomizePlan, readExtendsFile, validateWrite } from './reference-write-checks.js'
import type { TargetArgs, WriteScope } from './reference-write-target.js'
import { type ResolvedReference, type ResolveOptions, resolveReference } from './resolve-reference.js'
import { type PlaceOptions, prepareWrite } from './write-reference.js'

export type { GeneratorBase } from './reference-base.js'

export type CustomizeArgs = TargetArgs & {
	name: string
	/** The picks, bottom first: each `<plugin>`, `<plugin>:<merge>`, or `default`; `none` alone removes them. */
	extends?: readonly string[] | undefined
	/** A YAML file holding the whole `extends` list, every step key kept. */
	extendsFile?: string | undefined
	/** The file holding the customizer's request (K22). */
	request?: string | undefined
	/** The file holding the body the generator wrote. */
	body?: string | undefined
	merge?: string | undefined
	implements?: string | undefined
	/** Return the generator's input and write nothing (R84). */
	base?: boolean | undefined
	dryRun?: boolean | undefined
}

/**
 * What `customize` did: printed the generator's input (`base`), wrote picks (`selection`), wrote a
 * generated body (`generated`), or removed the picks (`cleared`).
 */
export type CustomizeAction = 'base' | 'selection' | 'generated' | 'cleared'

export type CustomizeResult = {
	name: string
	scope: WriteScope
	action: CustomizeAction
	/** The file written, removed, or that would be: the Markdown file, a data file, or a metadata file holding picks. */
	path: string
	/** A project section's folder, relative to the root. */
	folder?: string
	/** The text written to `path`; none when the file was deleted. */
	content?: string
	/** A non-Markdown name's metadata file (K31), which holds the generated record (R92). */
	metadataFile?: string
	metadataContent?: string
	/** The picks written, as `extends` holds them. */
	extends?: unknown[]
	/** The picks as the laid-over list the file holds them in, when it opted in to the instruction language. */
	list?: string
	/** `--extends none` left the file with nothing in it, so it was deleted. */
	deleted?: boolean
	/** Set on a no-op: `--extends none` with no selection there. */
	code?: 'no-selection'
	/** What the notice says, for a person. */
	message?: string
	dryRun: boolean
	/** Things to know that are not faults, such as a generated body written against the old stack (R83). */
	hints: string[]
	/** Faults that did not stop the write: a contribution above that hides it (R26), or a managed `extends` deciding the stack (R109). */
	warnings: ReferenceWarning[]
	/** `base`: what the generator reads for the target. */
	base?: GeneratorBase
	/** The name resolved again after the write. */
	after?: ResolvedReference
}

/** The skill whose default is in the stack, with the plugin that ships it, when one does (K34). */
function defaultSkill(layers: ReferenceLayers): { skill: string; plugin?: string } | undefined {
	const layer = layers.layers.find(({ tier, skipped }) => tier === 'default' && !skipped)
	if (layer?.skill === undefined) return undefined
	const folder = dirname(layer.dir)
	const shipping = layers.layers.find(
		({ tier, plugin, dir }) => tier === 'plugin' && plugin !== undefined && folder.startsWith(dirname(dir) + sep),
	)
	return shipping?.plugin === undefined ? { skill: layer.skill } : { skill: layer.skill, plugin: shipping.plugin }
}

/** The file at the target as it is, whether it holds text, and what it is built on. */
function heldBy({ held, format, existing, name }: CustomizePlan) {
	const document = held === undefined ? undefined : parseDocument(held, () => {})
	const isMarkdown = format === 'markdown'
	return {
		metadata: document?.metadata ?? {},
		hasText: isMarkdown ? document !== undefined && hasTextIn(document) : Boolean(existing?.trim()),
		model: document && isMarkdown ? modelOf(document.metadata, document.body) : undefined,
		written: document && isMarkdown ? stepsOfFile(document, name.name) : undefined,
	}
}

/**
 * The picks as a laid-over list, for a target that has opted in, or that is new over a guide that has, when a list has a
 * form for them (statement-override R285); `undefined` for the front matter `extends`.
 */
function pickedList(
	plan: CustomizePlan,
	layers: ReferenceLayers,
	steps: readonly ExtendsStep[],
	/** The text the write puts at the target, when it writes one. */
	text = plan.held ?? '',
): string | undefined {
	if (plan.format !== 'markdown') return undefined
	const { metadata, body } = parseDocument(text, () => {})
	const model = modelOf(metadata, body)
	const optsIn = model !== undefined || heldBy(plan).model !== undefined
	const isBelow = plan.held === undefined && modelOf(plan.base.metadata ?? {}, plan.base.content ?? '') !== undefined
	if (!optsIn && !isBelow) return undefined
	return listOf(steps, { name: plan.name.name, layers: baseLayers(layers, plan.target).layers, keys: keysOf(model) })
}

/** The notice a file this write holds carries; a project section holds none, since it states only what differs in its folder. */
function noticeFor(plan: CustomizePlan): Record<string, unknown> {
	return plan.target.scope === 'project' ? {} : { [noticeKey]: referenceNotice(plan.name.name) }
}

function write(path: string, content: string): void {
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
}

/**
 * Writes the picks into the target's `extends` (R79): a selection when the file has no body, else
 * only `extends` changes (R83). `--extends none` removes them, deleting a file left with nothing (R80).
 */
function writePicks(
	plan: CustomizePlan,
	layers: ReferenceLayers,
	result: CustomizeResult,
	options: ResolveOptions,
): CustomizeResult {
	const display = options.display ?? ((path: string) => path)
	const { name, holder, picks, before } = plan
	result.path = holder
	const { metadata, hasText } = heldBy(plan)
	if (picks === 'none') {
		if (plan.held === undefined || !writesPicks(plan.held)) {
			return {
				...result,
				action: 'cleared',
				code: 'no-selection',
				message: `${display(holder)} holds no selection of "${name.name}", so nothing was removed. ${describeAnswer(before, options.display)}`,
				after: before,
			}
		}
		const content = withPicks(plan.held, { keys: { declined: undefined } })
		// A file left with only its notice and no body holds nothing.
		const deleted = isLeftEmpty(content)
		result.action = 'cleared'
		if (deleted) result.deleted = true
		else result.content = content
		if (result.dryRun) return result
		if (deleted) rmSync(holder)
		else write(holder, content)
		return after(result, plan, layers, options)
	}
	const values = picks ? picks.values : []
	const list = pickedList(plan, layers, readExtends(values, () => {}) ?? [])
	const written = withPicks(plan.held ?? '', { list, values })
	const content = editFrontmatter(written, {
		declined: declinedBy(plan, layers, { path: holder, text: written }, options),
		...noticeFor(plan),
	})
	Object.assign(result, { action: 'selection', content, extends: values, ...(list === undefined ? {} : { list }) })
	const hidden = hiddenWarning(before, plan.target, holder, display)
	if (hidden) result.warnings.push(hidden)
	if (plan.base.trace.builtBy.startsWith('managed ')) {
		result.warnings.push({
			code: 'extends-not-used',
			message: `the picks are written to ${display(holder)}, but ${plan.base.trace.builtBy}'s extends builds the stack, so they are not used while it does.`,
		})
	}
	if (hasText && isGenerated(metadata)) {
		result.hints.push(
			`its body was generated from a request against the old stack; customize "${name.name}" again with that request (\`reference customize ${name.name} --request <file> --body <file>\`) to regenerate it on the new picks.`,
		)
	}
	if (result.dryRun) return result
	write(holder, content)
	return after(result, plan, layers, options)
}

/**
 * The package plugins (K36) whose sections a folder target's base holds, each with its installed
 * version, so the section goes stale when one changes (UC21.7). A plugin already in the stack is
 * recorded once.
 */
function packageSources(base: ResolvedReference): ReferenceSource[] {
	const inStack = new Set(base.trace.stack)
	const used = new Set(base.projectSections.flatMap(({ plugin }) => (plugin === undefined ? [] : [plugin])))
	const sources = new Map<string, ReferenceSource>()
	for (const { plugin, version } of base.trace.projectSections) {
		if (plugin === undefined || !used.has(plugin) || inStack.has(plugin) || sources.has(plugin)) continue
		sources.set(plugin, version === undefined ? { plugin } : { plugin, version })
	}
	return [...sources.values()]
}

/**
 * Writes a generated body (R81): the body as given, with frontmatter recording the picks it was
 * built on, each source with its installed version (K34), the request, and `merge`; a whole
 * implementation records `implements` and `merge: replace` and no sources (R111); a project section
 * records only its sources and request (K24). A non-Markdown name's body is written whole, its
 * record in the metadata file beside it (R92).
 */
function writeGenerated(
	plan: CustomizePlan,
	layers: ReferenceLayers,
	result: CustomizeResult,
	options: ResolveOptions,
): CustomizeResult {
	const display = options.display ?? ((path: string) => path)
	const { target, base, picks } = plan
	const project = target.scope === 'project'
	const implementing = !project && plan.implementsValue !== undefined
	const { metadata, written: before } = heldBy(plan)
	const picked = picks && picks !== 'none' ? picks.values : metadata['extends']
	const steps = picks && picks !== 'none' ? readExtends(picked, () => {}) : before?.listed ? before.steps : undefined
	const sources =
		implementing || base.status !== 'found'
			? []
			: [
					...recordedSources(
						base.trace.stack,
						sourceCatalog(baseLayers(layers, target), { tier: target.scope === 'user' ? 'user' : 'repo' }),
						defaultSkill(layers),
					),
					...(project ? packageSources(base) : []),
				]
	const isPicking = !project && !implementing && (picked !== undefined || steps !== undefined)
	const list = isPicking && steps ? pickedList(plan, layers, steps, plan.body) : undefined
	const record = {
		declined: undefined,
		sources: undefined,
		request: undefined,
		...generatedFrontmatter({ sources, request: plan.request as string }),
		...noticeFor(plan),
	}
	const body = plan.body as string
	result.action = 'generated'
	result.path = plan.file
	if (plan.format === 'markdown') {
		const merge = project ? undefined : implementing ? 'replace' : (plan.merge ?? 'patch')
		const implementsValue = implementing ? plan.implementsValue : undefined
		const keys = { merge, implements: implementsValue }
		const picking = withPicks(editFrontmatter(body, keys), { list, values: isPicking ? picked : undefined })
		const declined = isPicking ? declinedBy(plan, layers, { path: plan.file, text: picking }, options) : undefined
		const content = editFrontmatter(picking, { ...record, declined })
		result.content = project ? content : recordWrittenOver(plan, layers, content, options)
	} else {
		result.content = body
		result.metadataFile = plan.holder
		const keys = { merge: undefined, implements: undefined, extends: isPicking ? picked : undefined }
		const picking = editFrontmatter(plan.held ?? '', keys)
		const declined = isPicking ? declinedBy(plan, layers, { path: plan.holder, text: picking }, options) : undefined
		result.metadataContent = editFrontmatter(picking, { ...record, declined })
	}
	if (list !== undefined) result.list = list
	const hidden = hiddenWarning(plan.before, target, plan.file, display)
	if (hidden) result.warnings.push(hidden)
	if (result.dryRun) return result
	write(plan.file, result.content)
	if (result.metadataContent !== undefined) write(plan.holder, result.metadataContent)
	return after(result, plan, layers, options)
}

/**
 * The plugins the written picks leave out (R114): each plugin that holds the name now and the stack
 * those picks build does not place, so load stops asking about them (R113). The picks are expanded
 * themselves, as the file about to be written holds them, so a managed `extends` building the stack in their place
 * (R109) changes nothing here. A step naming another file of a plugin places that file, not the plugin's own (K35).
 * `undefined` when none.
 */
function declinedBy(
	plan: CustomizePlan,
	layers: ReferenceLayers,
	written: { path: string; text: string },
	options: ResolveOptions,
): string[] | undefined {
	// The plugins the target's tier can pick: a `user` one, only the enabled plugins (R84).
	const read = baseLayers(layers, plan.target)
	const source = { ...read, layers: read.layers.filter(({ tier }) => tier !== 'managed') }
	const { status, trace } = resolveReference(plan.name, source, { ...options, written, projectSections: false })
	if (status === 'ambiguous') return undefined
	const holders = trace.layers.flatMap(({ tier, plugin, file, name, outcome }) =>
		tier === 'plugin' &&
		plugin !== undefined &&
		file !== undefined &&
		name === undefined &&
		!outcome.startsWith('not read')
			? [plugin]
			: [],
	)
	const declined = [...new Set(holders)].filter((plugin) => !trace.stack.includes(plugin))
	return declined.length ? declined : undefined
}

/**
 * The text of an opted-in body with an `over` for each statement of the author's it replaces or removes, which the
 * generator read just now (statement-override R276, R286).
 */
function recordWrittenOver(
	plan: CustomizePlan,
	layers: ReferenceLayers,
	content: string,
	options: ResolveOptions,
): string {
	const written = { path: plan.file, text: content }
	const { overridden = [] } = resolveReference(plan.name, layers, { ...options, written, projectSections: false })
	return writeWrittenOver(
		content,
		plan.file,
		overridden
			.filter(({ layer }) => layer.dir === plan.target.dir)
			.map(({ section, id, print, removes }) => ({ section, id, over: print, removes })),
	)
}

/** The name resolved again; a new project folder is found only by a fresh discovery. */
function after(
	result: CustomizeResult,
	plan: CustomizePlan,
	layers: ReferenceLayers,
	options: ResolveOptions,
): CustomizeResult {
	return { ...result, after: resolveReference(plan.name, { ...layers, projects: new Map() }, options) }
}

/** What `customize <family>` did for one interface of the family (R131 to R133). */
export type FamilyCustomizeEntry = {
	interface: string
	/** `written`: the picks went to the file (R131). `kept`: no step can answer it (R132). `skipped`: it is a `many` interface (R133). */
	outcome: 'written' | 'kept' | 'skipped'
	/** Why nothing was written, for `kept` and `skipped`. */
	reason?: string
	/** What `customize <id>` with the same steps returned, for `written`. */
	result?: CustomizeResult
}

/** What `customize <prefix>.*` did: one entry per matched interface, in name order (UC24). */
export type FamilyCustomizeResult = {
	family: string
	scope: WriteScope
	dryRun: boolean
	interfaces: FamilyCustomizeEntry[]
}

/** Whether a step, at any depth, gives `sections`: they differ per interface, so a family takes none (UC24.4). */
function givesSections(value: unknown): boolean {
	if (Array.isArray(value)) return value.some(givesSections)
	if (typeof value !== 'object' || value === null) return false
	return Object.values(value).some((keys) => {
		if (typeof keys !== 'object' || keys === null || Array.isArray(keys)) return false
		const record = keys as Record<string, unknown>
		return record['sections'] !== undefined || givesSections(record['extends'])
	})
}

/**
 * Customizes every `one` interface of a family (K39) with the same steps (R131): for each, the file
 * `customize <id>` with those steps writes, in the tier asked. An interface no step can answer keeps
 * what it had (R132); a `many` interface is skipped (R133). Every interface is planned first, so a
 * refusal for any of them, a family matching none (R135), or a step giving `sections` leaves every
 * file as it was.
 */
export function customizeFamily(
	layers: ReferenceLayers,
	args: CustomizeArgs,
	options: ResolveOptions = {},
): FamilyCustomizeResult {
	const parsed = parseFamily(args.name)
	if (parsed.invalid !== undefined) throw new ReferenceFailure('name-invalid', parsed.invalid)
	// Usage errors first, as for one name; the prefix stands in for the name.
	const usage = validateWrite({ command: 'customize', ...args, name: parsed.prefix })
	const given = [args.base, args.request, args.body, args.implements, args.merge].some((value) => value !== undefined)
	if (given) {
		throw new ReferenceFailure(
			'options-conflict',
			'a family takes only picks: --extends or --extends-file, with --scope and --dry-run; a body, a merge, or a base is per name.',
		)
	}
	const picks = args.extendsFile === undefined ? usage.picks : readExtendsFile(args.extendsFile)
	if (picks !== undefined && picks !== 'none' && givesSections(picks.values)) {
		throw new ReferenceFailure(
			'step-invalid',
			`a step of ${args.name} gives sections, which differ per interface; pick for one interface at a time to change sections.`,
		)
	}
	const lookup = interfaceLookup(layers, options)
	const ids = familyInterfaces(args.name, layers, options)
	const planned = ids.map((id): FamilyCustomizeEntry & { answer?: CustomizeArgs } => {
		const cardinality = lookup(id).value?.cardinality
		if (cardinality === 'many') {
			return { interface: id, outcome: 'skipped', reason: `${id} is a many interface, which has no single pick.` }
		}
		const each = { ...args, name: id }
		try {
			const plan = validateWrite({ command: 'customize', ...each }, layers, options)
			if (picks !== 'none' && plan.base.status !== 'found') {
				return { interface: id, outcome: 'kept', reason: `no step holds ${id}; it keeps what it had.` }
			}
		} catch (error) {
			if (error instanceof ReferenceFailure && error.code === 'step-invalid') {
				return { interface: id, outcome: 'kept', reason: `${error.message} It keeps what it had.` }
			}
			throw error
		}
		return { interface: id, outcome: 'written', answer: each }
	})
	const interfaces = planned.map(({ answer, ...entry }) =>
		answer === undefined ? entry : { ...entry, result: customizeSingle(layers, answer, options) },
	)
	return { family: args.name, scope: (args.scope ?? 'repo') as WriteScope, dryRun: Boolean(args.dryRun), interfaces }
}

/**
 * What customizing a name of type `Name` returns: the family's result for a `<prefix>.*` literal, a
 * single name's for any other literal, and either for a plain `string` (a name built at runtime),
 * which `'family' in result` tells apart.
 */
export type CustomizationOf<Name extends string> = string extends Name
	? CustomizeResult | FamilyCustomizeResult
	: Name extends FamilyName
		? FamilyCustomizeResult
		: CustomizeResult

/**
 * Customizes a name for the `repo`, `local`, or `user` tier or a folder's project section, running no model:
 * writes the picks (a selection), or a body the generator wrote with its record, or, with `base`,
 * returns what the generator reads and writes nothing. Every check runs first, in the order
 * `validateWrite` gives; a file a contribution above hides is written all the same, with a warning.
 */
export function customizeContribution<Name extends string>(
	layers: ReferenceLayers,
	args: CustomizeArgs & { name: Name },
	options?: ResolveOptions,
): CustomizationOf<Name>
export function customizeContribution(
	layers: ReferenceLayers,
	args: CustomizeArgs,
	options: ResolveOptions = {},
): CustomizeResult | FamilyCustomizeResult {
	if (isFamilyName(args.name) || args.name.includes('*')) return customizeFamily(layers, args, options)
	return customizeSingle(layers, args, options)
}

/** Customizes one name that is not a family. */
function customizeSingle(layers: ReferenceLayers, args: CustomizeArgs, options: ResolveOptions): CustomizeResult {
	const plan = validateWrite({ command: 'customize', ...args }, layers, options)
	const result: CustomizeResult = {
		name: plan.name.name,
		scope: plan.target.scope,
		action: 'base',
		path: plan.file,
		dryRun: Boolean(args.dryRun),
		hints: [],
		warnings: [],
	}
	if (plan.target.folder !== undefined) result.folder = plan.target.folder
	if (args.base) return { ...result, base: generatorBase(plan.base, plan.iface) }
	if (plan.request !== undefined) return writeGenerated(plan, layers, result, options)
	return writePicks(plan, layers, result, options)
}

export type CustomizeReferenceOptions = LoadReferenceOptions &
	Omit<PlaceOptions, 'pluginFolder'> & {
		/** The picks, bottom first: each `<plugin>`, `<plugin>:<merge>`, or `default`; `['none']` removes them. */
		extends?: readonly string[] | undefined
		/** A YAML file holding the whole `extends` list. */
		extendsFile?: string | undefined
		/** The file holding the customizer's request; pass it with `body`. */
		request?: string | undefined
		/** The file holding the body to write; pass it with `request`. */
		body?: string | undefined
		/** How a generated body applies over what is below: `patch` (default), `combine`, `replace`, or `remove`. */
		merge?: string | undefined
		/** An interface id: the body is a whole implementation of it. */
		implements?: string | undefined
		/** Return the generator's input (R84) and write nothing. */
		base?: boolean | undefined
	}

/**
 * Customizes a name the way `reference customize` does and returns its record: what was written,
 * its warnings (such as `reference-hidden`), and the name resolved after; with `base`, the
 * generator's input. Given a family (`<prefix>.*`, K39) it customizes every `one` interface under the
 * prefix with the same picks and returns a {@link FamilyCustomizeResult}; a name held in a
 * `string` is typed as either result; tell them apart with `'family' in result`.
 * A refused customization throws `ReferenceError` with its code, marked `usage`
 * for a wrong call.
 */
export async function customizeReference<Name extends string>(
	name: Name,
	options: CustomizeReferenceOptions,
): Promise<CustomizationOf<Name>>
export async function customizeReference(
	name: string,
	options: CustomizeReferenceOptions,
): Promise<CustomizeResult | FamilyCustomizeResult> {
	const { layers, args } = await prepareWrite('customize', name, options)
	return customizeContribution(layers, args)
}
