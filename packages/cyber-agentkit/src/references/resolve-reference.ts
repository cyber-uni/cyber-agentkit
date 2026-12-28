import { dirname, sep } from 'node:path'
import { canonicalComposedText } from './canonical-composed-text.js'
import {
	type AliasIndex,
	aliasIndex,
	movedOwner,
	movedPin,
	olderNames,
	resolveAlias,
	warnMisplacedAliases,
} from './reference-aliases.js'
import { guideText } from './reference-citations.js'
import type { ReferenceStatusCode, ReferenceWarning, WarnFn, WarningOrigin } from './reference-codes.js'
import {
	composedMetadata,
	composeOrder,
	type OrderedContribution,
	trimLeadingBlank,
	withNewline,
} from './reference-compose.js'
import { type Contribution, layerNames, readContribution } from './reference-contribution.js'
import {
	type MergeOperation,
	renderComposed,
	type SectionSource,
	type StatementSource,
	stripMergeMarkers,
	traceSections,
} from './reference-document.js'
import type { ReferenceFormat } from './reference-format.js'
import { interfaceIdOf, interfaceSuffix } from './reference-interface.js'
import { isCustomizerTier, type ReferenceLayer, type ReferenceLayers, type ReferenceTier } from './reference-layers.js'
import { parseReferenceName, type ReferenceName } from './reference-name.js'
import { type InterfaceHolding, isSkillsOwn, onePerPlugin } from './reference-owner.js'
import { heldPlugins } from './reference-package-plugins.js'
import {
	type ProjectSections,
	type ReferenceTraceProjectSection,
	type ResolvedProjectSection,
	readProjectSections,
	type SectionLaying,
} from './reference-project-sections.js'
import { renameTable } from './reference-renames.js'
import { checkGenerated, type ReferenceTraceSource, sourceCatalog, staleMessage } from './reference-sources.js'
import {
	entryLabel,
	type Lookup,
	namesDefault,
	ownershipOf,
	type Plan,
	pickValues,
	plan,
	readDeclined,
} from './reference-stack.js'
import type { Overridden } from './reference-statements.js'

export { candidateFiles, contributionLabel, layerNames } from './reference-contribution.js'
export type { ReferenceName } from './reference-name.js'
export { parseReferenceName } from './reference-name.js'
export type { ReferenceTraceProjectSection, ResolvedProjectSection } from './reference-project-sections.js'
export type { ReferenceSource, ReferenceTraceSource } from './reference-sources.js'
export type { ExtendsStep } from './reference-stack.js'
export { readExtends } from './reference-stack.js'

export type ReferenceStatus = 'found' | 'missing' | 'ambiguous' | 'invalid'

/** Why an ambiguous name's contributions cannot be put in one order. */
export type AmbiguousCause = 'unordered' | 'cycle' | 'repeat' | 'alias'

/** Where a contribution's operation came from: its own `merge`, a step's key, or the default `patch`. */
export type OperationSource = 'contribution' | 'step' | 'default'

/** One layer checked, as the trace reports it. */
export type ReferenceTraceLayer = {
	tier: ReferenceTier
	plugin?: string
	skill?: string
	/** The file matched, or the folder checked when none matched. */
	path: string
	/** The file that answered, relative to the folder: `<name>.md`, `<name>/README.md`, `<name>.default.md`, or the same with a data extension. */
	file?: string
	/** Its frontmatter as written. */
	frontmatter?: Record<string, unknown>
	operation?: MergeOperation
	operationFrom?: OperationSource
	/** `used`; `stale`; `shadowed by ...`; `not used (...)`; `not read (...)`; `ambiguous`; or `missing`. */
	outcome: string
	/** A generated `repo`, `local`, or `user` document: each recorded source with its recorded and installed versions (R9). */
	sources?: ReferenceTraceSource[]
	/** A generated `repo`, `local`, or `user` document: the request it records. */
	request?: string
	/** Set when its `extends` was written but did not build the stack, and why. */
	extendsOutcome?: string
	description?: string
	/** A contribution with `extends` and no body: it picks the stack and changes nothing else. */
	selection?: boolean
	/** A contribution with no body, which changes nothing unless it is a `remove`. */
	empty?: boolean
	/** A file filed under an older name of the name (R97): that older name. */
	alias?: string
	/** Set on a plugin's file for another reference that a `<plugin>/<reference>` step brought in: that reference. */
	name?: string
}

export type ReferenceTraceContribution = {
	tier: ReferenceTier
	plugin?: string
	skill?: string
	path: string
	operation: MergeOperation
}

export type ReferenceTraceSection = {
	/** The heading path, such as `Review > Checklist`. */
	path: string
	/** The contributions that supplied its text, bottom first, each with the operation it applied. */
	contributions: SectionSource[]
	/** When a file that opted in supplied it: each labelled statement, in order, with the contribution it came from. */
	statements?: StatementSource[]
	/** Set on a section a `remove` dropped: the contribution that dropped it. */
	removedBy?: string
}

/** A labelled statement an override's `remove` took out of a section, and the contribution that did. */
export type ReferenceTraceRemovedStatement = { path: string; id: string; removedBy: string }

export type ReferenceTrace = {
	/** The plugins and `default` the name builds on, bottom first. */
	stack: string[]
	/** What built the stack: the contribution whose `extends` was used, a plugin's own `extends`, or `none`. */
	builtBy: string
	/** The contributions whose text the document holds, bottom first. */
	contributions: ReferenceTraceContribution[]
	sections: ReferenceTraceSection[]
	/** The labelled statements an override removed, when there are any. */
	removedStatements?: ReferenceTraceRemovedStatement[]
	/** Every layer checked, highest first. */
	layers: ReferenceTraceLayer[]
	/** The harnesses detected, whose managed folders and enabled plugins were read. */
	harnesses: string[]
	/** When a `remove` turned the whole name off (`reference-removed`): that contribution. */
	removedBy?: string
	/** Each project section found, in path order, delivered or not, and each one in a folder git ignores. */
	projectSections: ReferenceTraceProjectSection[]
	/** An older name asked for: the alias followed to the name resolved (R98). */
	alias?: { name: string; resolvedAs: string }
}

/** A name resolved, with every field: the command prints a subset. A bad name is a status, never thrown. */
export type ResolvedReference = {
	name: string
	status: ReferenceStatus
	/** Set when not `found`. */
	code?: ReferenceStatusCode
	/** Why it is not `found`, for a person. */
	message?: string
	content?: string
	/** Set when `found`: `markdown`, or the format of the data file that answered whole. */
	format?: ReferenceFormat
	/** The composed frontmatter, key by key with the higher contribution winning, without `merge`, `extends`, `sources`, and `request`. */
	metadata?: Record<string, unknown>
	/** When `found`: what each folder below the root adds after the main document, in path order (R99). */
	projectSections: ResolvedProjectSection[]
	/** When `ambiguous`: each `<plugin>/<name>`, and `default` when the skill has one. */
	options?: string[]
	cause?: AmbiguousCause
	warnings: ReferenceWarning[]
	/** For a warning about an override: whose file is wrong, and whether it is so whatever the files below hold. */
	origins?: ReadonlyMap<ReferenceWarning, WarningOrigin>
	/** The statements of the author's an override replaces or removes, and what each file says it was written over. */
	overridden?: (Overridden & { layer: ReferenceLayer })[]
	trace: ReferenceTrace
}

export type ResolveOptions = {
	/** How a path is shown in a label or a warning — the command collapses the home directory. */
	display?: (path: string) => string
	/** A file read as absent, so `delete --dry-run` can report what answers once it is gone. */
	without?: string | undefined
	/** A file read as holding this text, so `customize` can tell what one it is about to write does. */
	written?: { path: string; text: string } | undefined
	/** Read only the layers below this folder, so `where` can report the document below a file it would write. */
	below?: string | undefined
	/** `false` reads no project section, so `check` checks the main document alone (R118). */
	projectSections?: boolean | undefined
	/**
	 * The plugins whose own copy may answer a name with no written `extends` choosing it. Every other plugin is still
	 * read for a step that names it, so a managed, local, repo, or user `extends` can take its file, but it never answers alone.
	 */
	answeringPlugins?: ReadonlySet<string> | undefined
}

type Source = ReferenceLayers | readonly ReferenceLayer[]

function layersOf(source: Source): ReferenceLayers {
	return Array.isArray(source)
		? { layers: [...(source as readonly ReferenceLayer[])], harnesses: [] }
		: (source as ReferenceLayers)
}

function emptyTrace(harnesses: readonly string[]): ReferenceTrace {
	return {
		stack: [],
		builtBy: 'none',
		contributions: [],
		sections: [],
		layers: [],
		harnesses: [...harnesses],
		projectSections: [],
	}
}

/**
 * The trace's layers in R9 order: the tiers as read (managed, local, repo, user), then the stack from its
 * top, then every other plugin and `default` layer as read.
 */
function stackOrder(layers: readonly ReferenceTraceLayer[], stack: readonly string[]): ReferenceTraceLayer[] {
	const rank = (layer: ReferenceTraceLayer) => {
		if (layer.tier !== 'plugin' && layer.tier !== 'default') return -1
		const at = stack.indexOf(
			layer.tier === 'default'
				? 'default'
				: layer.name === undefined
					? (layer.plugin ?? '')
					: `${layer.plugin}/${layer.name}`,
		)
		return at === -1 ? stack.length : stack.length - 1 - at
	}
	return layers
		.map((layer, index) => ({ layer, index, rank: rank(layer) }))
		.sort((a, b) => a.rank - b.rank || a.index - b.index)
		.map(({ layer }) => layer)
}

/**
 * Changes what one layer contributes before the stack is built, for the generator's input (R84):
 * the returned contribution takes the read one's place, and `undefined` leaves the layer out.
 */
export type ContributionAdjust = (
	layer: ReferenceLayer,
	read: Contribution | undefined,
	entry: ReferenceTraceLayer,
) => Contribution | undefined

/**
 * Resolves one name: reads each layer, puts the contributions in one order (the stack under the
 * user, repo, local, and managed tiers), and composes them bottom first, each with its operation.
 */
export function resolveReference(
	input: string | ReferenceName,
	source: Source,
	options: ResolveOptions = {},
): ResolvedReference {
	return resolveAdjusted(input, source, options, undefined)
}

/** `resolveReference`, with each layer's contribution passed through `adjust` first (`customize --base`). */
export function resolveAdjusted(
	input: string | ReferenceName,
	source: Source,
	{ display = (path) => path, without, written, below, projectSections = true, answeringPlugins }: ResolveOptions,
	adjust: ContributionAdjust | undefined,
): ResolvedReference {
	const asked = typeof input === 'string' ? parseReferenceName(input) : input
	const { layers: all, harnesses, root, projects } = layersOf(source)
	const trace = emptyTrace(harnesses)
	const warnings: ReferenceWarning[] = []
	const origins = new Map<ReferenceWarning, WarningOrigin>()
	const result: ResolvedReference = {
		name: asked.raw,
		status: 'missing',
		projectSections: [],
		warnings,
		origins,
		trace,
	}
	if (asked.invalid) return { ...result, status: 'invalid', code: 'reference-invalid', message: asked.invalid }
	const seen = new Set<string>()
	const warnAt =
		(where: string): WarnFn =>
		(code, message, origin) => {
			const text = where ? `${where}: ${message}` : message
			if (seen.has(`${code} ${text}`)) return
			seen.add(`${code} ${text}`)
			const warning = { code, message: text }
			warnings.push(warning)
			if (origin) origins.set(warning, origin)
		}
	const warn = warnAt('')

	// Aliases are followed before any layer is read (R96): an older name resolves as the name listing it.
	const aliases = aliasIndex(source)
	const followed = resolveAlias(asked, aliases, warn)
	if (followed.kind === 'ambiguous') {
		return {
			...result,
			status: 'ambiguous',
			code: 'reference-ambiguous',
			message: followed.message,
			cause: 'alias',
			options: followed.names,
		}
	}
	const ref = followed.kind === 'renamed' ? followed.ref : asked
	if (followed.kind === 'renamed') trace.alias = { name: followed.alias, resolvedAs: ref.name }
	const older = olderNames(ref.name, aliases, warn)
	if (followed.kind === 'own') warnTableRename(ref, source, aliases, warn)

	const cut = below === undefined ? -1 : all.findIndex((layer) => layer.dir === below)
	const layers = cut === -1 ? all : all.slice(cut + 1)
	const contributions: Contribution[] = []
	for (const layer of layers) {
		if (layer.warning) warn(layer.warning.code, layer.warning.message)
		const entry: ReferenceTraceLayer = { tier: layer.tier, path: layer.dir, outcome: 'missing' }
		if (layer.plugin !== undefined) entry.plugin = layer.plugin
		if (layer.skill !== undefined) entry.skill = layer.skill
		trace.layers.push(entry)
		if (layer.skipped) {
			entry.outcome = `not read (${layer.skipped})`
			continue
		}
		const read = readContribution(layer, ref.name, entry, { display, without, written, warnAt, older })
		const contribution = adjust ? adjust(layer, read, entry) : read
		if (contribution) contributions.push(contribution)
		else if (layer.tier === 'default') entry.outcome = 'not read (no default)'
	}

	warnMisplacedAliases(contributions, warnAt)

	const defaultContribution = contributions.find(({ layer }) => layer.tier === 'default')
	const skillLayer = layers.find(({ tier }) => tier === 'default')
	const skillRoot = skillLayer?.ownerRoot
	const { holders, shared, ambiguous } = onePerPlugin(
		ref.name,
		contributions.filter(({ layer }) => layer.tier === 'plugin'),
		layers,
		{ skillPlugin: skillLayer?.ownerPlugin, skillRoot },
		defaultContribution,
		display,
	)
	for (const message of shared) warn('plugin-name-shared', message)
	// The layers a second lookup of a plugin reads first: the skill's own plugin, then the running one.
	const trust = (layer: ReferenceLayer) => (isSkillsOwn(layer, skillRoot) ? 0 : layer.origin === 'host' ? 1 : 2)
	const preferred = [...layers].sort((a, b) => trust(a) - trust(b))
	const tiered = contributions.filter(({ layer }) => layer.tier !== 'plugin' && layer.tier !== 'default')
	const readable = new Set(layers.flatMap(({ plugin, skipped }) => (plugin && !skipped ? [plugin] : [])))
	// A step that names another reference reads that plugin's file for it, once, from the plugin tier alone.
	const foreign = new Map<string, Contribution | undefined>()
	/** Why a plugin answers no `name`: with where the name moved to, when another plugin took it over (R154). */
	const absent = (target: string, name: string): { reason: string } => {
		const reason = readable.has(target) ? `holds no ${name}` : 'is not installed'
		const owner = movedOwner(target, name, aliases)
		if (!owner) return { reason }
		const pin = movedPin(owner)
		warn(
			'reference-renamed',
			`"${target}/${name}" moved to "${pin}": run \`reference migrate\` to point each extends that names ${target} for "${name}" at it`,
		)
		return { reason: `${reason}; it moved to ${pin}` }
	}
	const lookup: Lookup = (target, name) => {
		if (target === 'default') return defaultContribution ?? { reason: 'has no default' }
		if (name === ref.name) return holders.get(target) ?? absent(target, name)
		const key = `${target}/${name}`
		if (!foreign.has(key)) {
			let read: Contribution | undefined
			for (const layer of preferred) {
				if (layer.tier !== 'plugin' || layer.plugin !== target || layer.skipped) continue
				const entry: ReferenceTraceLayer = { tier: 'plugin', plugin: target, path: layer.dir, outcome: 'missing', name }
				read = readContribution(layer, name, entry, { display, without, written, warnAt, resolving: ref.name })
				if (read) {
					trace.layers.push(entry)
					break
				}
			}
			foreign.set(key, read)
		}
		return foreign.get(key) ?? absent(target, name)
	}
	const options = () => [
		...[...holders.keys()].map((plugin) => `${plugin}/${ref.name}`),
		...(defaultContribution ? ['default'] : []),
	]
	if (ambiguous && asked.plugin === undefined) {
		for (const { entry } of contributions) if (entry.outcome === '') entry.outcome = 'ambiguous'
		return {
			...result,
			status: 'ambiguous',
			code: 'reference-ambiguous',
			message: ambiguous,
			cause: 'unordered',
			options: options(),
		}
	}

	if (interfaceIdOf(ref.name) !== undefined) {
		return resolveInterface(ref, contributions, holders, defaultContribution, result, warn, options)
	}

	const ownership = {
		skillPlugin: skillLayer?.ownerPlugin,
		skillFolder: skillLayer && display(dirname(skillLayer.dir)),
		ifaces: interfaceHoldings(ref.name, preferred, { display, without, trusted: (layer) => trust(layer) < 2 }),
	}
	// Only `true` locks, so any other value is reported: its author may believe the name is locked.
	const locking = [...contributions, ...ownership.ifaces.flatMap(({ holders: held }) => [...held.values()])]
	for (const { metadata, path } of locking) {
		const locked = metadata['locked']
		if (locked === undefined || typeof locked === 'boolean') continue
		warn(
			'reference-lock-invalid',
			`"locked" in ${display(path)} is ${JSON.stringify(locked)}, which locks nothing; only "locked: true" does`,
		)
	}
	// A package plugin reaches a folder only through its project section, which a lock holds too.
	const ownedSections = (found: ProjectSections): ProjectSections => {
		const added = found.sections.filter(({ plugin }) => plugin !== undefined)
		if (!added.length) return found
		const { owner, locked } = ownershipOf(holders, lookup, defaultContribution, ownership, ref.name)
		if (owner === undefined && !locked) return found
		const who = owner ?? (skillLayer?.skill as string)
		const others = added.filter(
			({ plugin, path }) => plugin !== owner || (skillRoot !== undefined && !path.startsWith(`${skillRoot}${sep}`)),
		)
		if (!others.length) return found
		const chosen = tiered.some(({ steps }) => steps)
		for (const { plugin, folder } of others) {
			if (locked) {
				warn(
					'reference-locked',
					`${who} locks "${ref.name}", so the plugin ${plugin}, which ${folder}/package.json declares, adds no project section to it`,
				)
			} else if (!chosen) {
				warn(
					'plugin-changed',
					`the plugin ${plugin} changes "${ref.name}" in ${folder}, which ${who} owns; it comes from ${folder}/package.json, so remove it there to keep ${who}'s version`,
				)
			}
		}
		if (!locked) return found
		const held = new Set(others.map(({ path }) => path))
		return {
			sections: found.sections.filter(({ path }) => !held.has(path)),
			trace: found.trace.map((row) =>
				held.has(row.path) ? { ...row, outcome: `not used (${who} locks the name)` } : row,
			),
		}
	}

	// `where` reads only the layers below a file, which no project section is part of.
	const sectionsOver = (format: ReferenceFormat | undefined, laying: SectionLaying | undefined): ProjectSections => {
		if (root === undefined || below !== undefined || !projectSections) return { sections: [], trace: [] }
		const managed = tiered.find(({ layer }) => layer.tier === 'managed')
		const catalog = sourceCatalog(source, { tier: 'project' })
		const found = readProjectSections(ref.name, {
			root,
			cache: projects,
			managed,
			laying,
			format,
			display,
			without,
			warnAt,
			catalog,
			older,
			held: heldPlugins(layersOf(source)),
		})
		const kept = ownedSections(found)
		trace.projectSections = kept.trace
		return kept
	}

	const answering = answeringPlugins
		? new Map([...holders].filter(([plugin]) => answeringPlugins.has(plugin)))
		: holders
	const decided = plan(ref, tiered, answering, lookup, defaultContribution, ownership, warn)
	if ('status' in decided) {
		if (decided.status === 'ambiguous') {
			for (const { entry } of contributions) if (entry.outcome === '') entry.outcome = 'ambiguous'
			return {
				...result,
				status: 'ambiguous',
				code: 'reference-ambiguous',
				message: decided.message,
				cause: decided.cause as AmbiguousCause,
				options: options(),
			}
		}
		for (const { entry } of contributions) if (entry.outcome === '') entry.outcome = 'not used (qualified name)'
		return { ...result, status: 'missing', code: 'reference-missing', message: decided.message }
	}

	if (!layers.some(({ tier }) => tier === 'default') && contributions.some(({ steps }) => namesDefault(steps))) {
		trace.layers.push({ tier: 'default', path: '(no skill folder given)', outcome: 'not read (no default)' })
	}
	trace.stack = decided.entries.map((entry) => entryLabel(entry, ref.name))
	trace.builtBy = decided.builtBy
	trace.layers = stackOrder(trace.layers, trace.stack)
	const inStack = new Set(trace.stack)
	for (const [target, contribution] of [
		...holders.entries(),
		...(defaultContribution ? [['default', defaultContribution] as const] : []),
	]) {
		if (inStack.has(target)) continue
		const replaced = decided.replaced.find((item) => item.target === target)
		contribution.entry.outcome =
			ref.plugin !== undefined
				? 'not used (qualified name)'
				: decided.idle?.includes(target)
					? 'not used (adds nothing)'
					: replaced
						? `not used (${replaced.step}'s extends replaced by ${decided.replacedBy})`
						: 'not used (not in extends)'
	}
	if (ref.plugin === undefined)
		warnUndecided(ref.name, decided, answering, new Set([...inStack, ...(decided.idle ?? [])]), warnAt)

	const order: OrderedContribution[] = [
		...decided.entries,
		...[...tiered].reverse().map((contribution) => ({
			contribution,
			operation: contribution.merge ?? 'patch',
			from: (contribution.merge ? 'contribution' : 'default') as OperationSource,
		})),
	]
	const { composed, applied, removedBy, used, whole, citations, cited, laid } = composeOrder(order, warnAt)
	markStale(ref.name, used, source, warnAt)
	trace.sections = composed.removed.map(({ path, by }) => ({ path, contributions: [], removedBy: by }))
	if (!applied.length) {
		const none = guideText(ref.name, [], { text: '', metadata: {} }, [])
		const only = sectionsOver(undefined, { citations, guide: none, managed: undefined }).sections
		if (only.length) {
			// No main document, but project sections answer (UC1.16).
			return { ...result, status: 'found', content: '', format: 'markdown', metadata: {}, projectSections: only }
		}
		if (removedBy) {
			trace.removedBy = removedBy.label
			return {
				...result,
				status: 'missing',
				code: 'reference-removed',
				message: `"${ref.name}" is turned off by ${removedBy.label} (remove)`,
			}
		}
		const message =
			ref.plugin !== undefined
				? `the plugin ${ref.plugin} holds no document for "${ref.name}"`
				: `no tier holds a document for "${ref.name}"`
		return { ...result, status: 'missing', code: 'reference-missing', message }
	}

	// A stale document is still used (R101).
	const shown = used.filter(({ entry }) => entry.outcome === 'used' || entry.outcome === 'stale')
	trace.contributions = applied.map(({ layer, entry }) => {
		const row: ReferenceTraceContribution = {
			tier: layer.tier,
			path: entry.path,
			operation: entry.operation as MergeOperation,
		}
		if (entry.plugin !== undefined) row.plugin = entry.plugin
		if (entry.skill !== undefined) row.skill = entry.skill
		return row
	})
	trace.sections = [...traceSections(composed), ...trace.sections]
	const layerOf = new Map(order.map(({ contribution }) => [contribution.label, contribution.layer]))
	const removals = composed.removedStatements.map((one) => ({ ...one, layer: layerOf.get(one.by) }))
	if (removals.length) trace.removedStatements = removals.map(({ path, id, by }) => ({ path, id, removedBy: by }))
	if (composed.overridden.length)
		result.overridden = composed.overridden.map((one) => ({ ...one, layer: layerOf.get(one.by) as ReferenceLayer }))
	/** The text for the agent: each citation written as the guide it is part of has what it names. */
	const settle = (text: string, front: Record<string, unknown>) => {
		const guide = guideText(ref.name, cited, { text, metadata: front }, removals)
		return { guide, ...(citations.isEmpty ? { text, metadata: front } : citations.settle(text, front, guide, warnAt)) }
	}
	if (whole) {
		sectionsOver(whole.format, undefined)
		return {
			...result,
			status: 'found',
			content: whole.body,
			format: whole.format,
			// A data file's metadata is its metadata file's (R70), and a selection's above it.
			metadata: settle('', composedMetadata(shown, warnAt)).metadata,
		}
	}
	// One contribution with no marker reads as written; anything composed is rendered from its sections.
	const single = applied.length === 1 && !composed.removed.length ? (applied[0] as Contribution).body : undefined
	const isWhole = single !== undefined && stripMergeMarkers(single) === single
	const { text, metadata, guide } = settle(
		isWhole ? trimLeadingBlank(single) : renderComposed(composed),
		composedMetadata(shown, warnAt),
	)
	return {
		...result,
		status: 'found',
		content: isWhole ? withNewline(text) : canonicalComposedText(text, metadata),
		format: 'markdown',
		metadata,
		projectSections: sectionsOver('markdown', {
			citations,
			guide,
			managed: laid.find(({ file }) => file.layer?.tier === 'managed'),
		}).sections,
	}
}

/**
 * The interfaces a name may implement, each with the plugins holding its document: `<name>.interface`,
 * and the document of a `many` interface whose namespace holds the name.
 */
function interfaceHoldings(
	name: string,
	layers: readonly ReferenceLayer[],
	{
		display,
		without,
		trusted,
	}: {
		display: (path: string) => string
		without: string | undefined
		trusted: (layer: ReferenceLayer) => boolean
	},
): InterfaceHolding[] {
	const found: InterfaceHolding[] = []
	const dot = name.lastIndexOf('.')
	for (const id of dot === -1 ? [name] : [name, name.slice(0, dot)]) {
		const holders = new Map<string, Contribution>()
		for (const layer of layers) {
			if (layer.tier !== 'plugin' || layer.skipped) continue
			// Two plugins of one name: the trusted one, read first, keeps its document; else a lock on either counts.
			const held = holders.get(layer.plugin as string)
			if (held && (held.metadata['locked'] === true || trusted(held.layer))) continue
			const entry: ReferenceTraceLayer = { tier: 'plugin', path: layer.dir, outcome: 'missing' }
			const read = readContribution(layer, `${id}${interfaceSuffix}`, entry, {
				display,
				without,
				warnAt: () => () => {},
			})
			if (!read) continue
			const declared = read.metadata['interface']
			const many = (declared as { cardinality?: unknown } | undefined)?.cardinality === 'many'
			if ((id === name || many) && (!held || read.metadata['locked'] === true))
				holders.set(layer.plugin as string, read)
		}
		if (holders.size) found.push({ id, holders })
	}
	return found
}

/**
 * A generated `repo`, `local`, or `user` document load uses is `stale` when a recorded source's plugin version
 * differs from the installed one, or a recorded source is gone (R101): still used, with a
 * `reference-stale` warning naming each one. A plugin's or a default's own file is compared only by
 * `check`, and a contribution recording no sources is never stale.
 */
function markStale(
	name: string,
	used: readonly Contribution[],
	source: Source,
	warnAt: (where: string) => WarnFn,
): void {
	for (const contribution of used) {
		const { layer, entry } = contribution
		if (entry.outcome !== 'used' || !isCustomizerTier(layer.tier)) continue
		const warn = warnAt(contribution.label)
		const check = checkGenerated(contribution.metadata, sourceCatalog(source, { tier: layer.tier }), warn)
		if (!check) continue
		if (check.sources.length) entry.sources = check.sources
		if (check.request !== undefined) entry.request = check.request
		if (!check.stale) continue
		entry.outcome = 'stale'
		warn('reference-stale', staleMessage(name, check.sources))
	}
}

/**
 * A plugin holding the name that a `repo`, `local`, or `user` `extends` neither places nor declines (R113): a
 * customizer has not decided about it, so it warns with how to add it or leave it out. A declined
 * plugin is `not used` silently, and a managed `extends` never warns, since no customizer changes it.
 */
function warnUndecided(
	name: string,
	decided: Plan,
	holders: ReadonlyMap<string, Contribution>,
	inStack: ReadonlySet<string>,
	warnAt: (where: string) => WarnFn,
): void {
	const builder = decided.builder
	if (!builder || !isCustomizerTier(builder.layer.tier)) return
	const declined = new Set(readDeclined(builder.metadata['declined'], warnAt(builder.label)))
	const undecided: string[] = []
	for (const [plugin, contribution] of holders) {
		if (inStack.has(plugin)) continue
		// A `user` document picks only from the enabled plugins (R84), so it cannot decide about the others.
		if (builder.layer.tier === 'user' && contribution.layer.origin === 'dependency') continue
		if (declined.has(plugin)) contribution.entry.outcome = `not used (declined by ${builder.label})`
		else undecided.push(plugin)
	}
	if (!undecided.length) return
	const scope = builder.layer.tier === 'repo' ? '' : ` --scope ${builder.layer.tier}`
	const values = pickValues(builder.steps ?? [])
	const how = values
		? `run "reference customize ${name}${scope} --extends ${[...values, ...undecided].join(' ')}" to add ${undecided.length > 1 ? 'them' : 'it'}, or "reference customize ${name}${scope} --extends ${values.join(' ')}" to leave ${undecided.length > 1 ? 'them' : 'it'} out`
		: `add ${undecided.length > 1 ? 'them' : 'it'} to the extends with "reference customize ${name}${scope} --extends-file <file>", or write the same extends again to leave ${undecided.length > 1 ? 'them' : 'it'} out`
	const plugins = undecided.join(', ')
	warnAt(builder.label)(
		'plugin-not-selected',
		`${undecided.length > 1 ? 'the plugins' : 'the plugin'} ${plugins} ${undecided.length > 1 ? 'hold' : 'holds'} "${name}" but ${undecided.length > 1 ? 'are' : 'is'} neither in its extends nor declined, so ${undecided.length > 1 ? 'they are' : 'it is'} not used; ${how}`,
	)
}

/**
 * An interface document is never composed: the lowest contribution answers, and a higher one, an
 * `extends`, or a `merge` on it is ignored with a warning, since it would change the contract under
 * every consumer without telling it.
 */
function resolveInterface(
	ref: ReferenceName,
	contributions: readonly Contribution[],
	holders: ReadonlyMap<string, Contribution>,
	defaultContribution: Contribution | undefined,
	result: ResolvedReference,
	warn: WarnFn,
	options: () => string[],
): ResolvedReference {
	for (const contribution of contributions) {
		if (contribution.merge !== undefined || contribution.steps !== undefined) {
			warn(
				'interface-not-composed',
				`${contribution.label}: merge and extends on an interface document are ignored; an interface is never composed`,
			)
		}
	}
	if (ref.plugin === undefined && holders.size > 1) {
		for (const { entry } of contributions) if (entry.outcome === '') entry.outcome = 'ambiguous'
		return {
			...result,
			status: 'ambiguous',
			code: 'reference-ambiguous',
			message: `the plugins ${[...holders.keys()].join(', ')} each hold the interface document`,
			cause: 'unordered',
			options: options(),
		}
	}
	const plugins =
		ref.plugin === undefined
			? [...holders.values()]
			: holders.has(ref.plugin)
				? [holders.get(ref.plugin) as Contribution]
				: []
	if (ref.plugin !== undefined) {
		for (const [plugin, contribution] of holders)
			if (plugin !== ref.plugin) contribution.entry.outcome = 'not used (qualified name)'
		if (!plugins.length) {
			return {
				...result,
				status: 'missing',
				code: 'reference-missing',
				message: `the plugin ${ref.plugin} holds no "${ref.name}"`,
			}
		}
	}
	const tiered = contributions.filter(({ layer }) => layer.tier !== 'plugin' && layer.tier !== 'default')
	const held = [...plugins, ...[...tiered].reverse()]
	// A skill's default of an interface answers only when no plugin and no other tier holds it (R14).
	const bottomFirst = [
		...(ref.plugin === undefined && defaultContribution && !held.length ? [defaultContribution] : []),
		...held,
	]
	const [lowest, ...higher] = bottomFirst
	if (!lowest) {
		return {
			...result,
			status: 'missing',
			code: 'reference-missing',
			message: `no tier holds a document for "${ref.name}"`,
		}
	}
	for (const contribution of higher) {
		contribution.entry.outcome = 'not used (an interface document is never composed)'
		warn(
			'interface-not-composed',
			`${contribution.label} is ignored: an interface document is never composed; define a new interface id instead`,
		)
	}
	if (defaultContribution && defaultContribution !== lowest)
		defaultContribution.entry.outcome =
			ref.plugin === undefined ? 'not used (a plugin or tier holds the interface)' : 'not used (qualified name)'
	lowest.entry.outcome = 'used'
	lowest.entry.operation = 'replace'
	lowest.entry.operationFrom = 'default'
	const { trace } = result
	if (lowest.layer.tier === 'plugin') trace.stack = [lowest.layer.plugin as string]
	if (lowest.layer.tier === 'default') trace.stack = ['default']
	trace.contributions = [
		{
			tier: lowest.layer.tier,
			...(lowest.entry.plugin ? { plugin: lowest.entry.plugin } : {}),
			...(lowest.entry.skill ? { skill: lowest.entry.skill } : {}),
			path: lowest.path,
			operation: 'replace',
		},
	]
	return {
		...result,
		status: 'found',
		content: withNewline(trimLeadingBlank(stripMergeMarkers(lowest.body))),
		metadata: composedMetadata([lowest]),
	}
}

export function referenceNames(source: Source): string[] {
	return [...new Set(layersOf(source).layers.flatMap(layerNames))].sort((a, b) => a.localeCompare(b))
}

/**
 * A load of a name a plugin's rename table lists as older (R120) answers as itself, with a warning
 * naming the new name. A name a plugin or a default still holds as its own is not renamed.
 */
function warnTableRename(ref: ReferenceName, source: Source, aliases: AliasIndex, warn: WarnFn): void {
	if (aliases.owned.has(ref.name)) return
	const entries = (renameTable(source).byOld.get(ref.name) ?? []).filter(
		(entry) => ref.plugin === undefined || entry.plugin === ref.plugin,
	)
	if (!entries.length) return
	const by = [...new Set(entries.map(({ plugin }) => `plugin ${plugin}`))].join(' and ')
	const targets = [...new Set(entries.map(({ to }) => `"${to}"`))].join(' or ')
	warn(
		'reference-renamed',
		`${by} renamed "${ref.name}" to ${targets}: load ${targets} instead, and run \`reference migrate\` to rename the files filed under "${ref.name}"`,
	)
}
