import { readFileSync } from 'node:fs'
import { isRecord } from '../plugins/json-file.js'
import { aliasIndex } from './reference-aliases.js'
import {
	type BlueprintFacts,
	type CapabilityLookup,
	checkBlueprint,
	checkBlueprintInterface,
	isBlueprintInterface,
} from './reference-blueprints.js'
import {
	capabilitiesInterfaceWarning,
	capabilitiesSuffix,
	capabilitySystemOf,
	checkCapability,
} from './reference-capabilities.js'
import { catalogNames } from './reference-catalog.js'
import {
	baseMovedWarnings,
	hiddenWarnings,
	noticeWarnings,
	splitComposeWarnings,
	unpinnedWarnings,
} from './reference-check-warnings.js'
import type { ReferenceStatusCode, ReferenceWarning } from './reference-codes.js'
import {
	type ContractCheck,
	checkContract,
	checkContractVersion,
	checkCustomized,
	contractIdOf,
} from './reference-contract.js'
import {
	checkImplementation,
	documentSections,
	type InterfaceCheck,
	interfaceIdOf,
	interfaceSuffix,
	type ReferenceInterface,
	readImplements,
	readInterface,
	supportLevelProblems,
} from './reference-interface.js'
import type { ReferenceLayer, ReferenceLayers } from './reference-layers.js'
import { heldPlugins } from './reference-package-plugins.js'
import { projectQualifiedNames, projectSectionNames } from './reference-project-sections.js'
import {
	parseReferenceName,
	type ReferenceStatus,
	type ResolvedReference,
	type ResolveOptions,
	resolveReference,
} from './resolve-reference.js'
import { skillHoldings, withDefault } from './skill-defaults.js'

/** `capability`: a capability reference, named `<system>.capabilities` (K40). */
/** `contract`: a document whose `contract:` is a mapping, or named `<id>.contract` (#474). */
export type ReferenceCheckKind = 'interface' | 'implementation' | 'capability' | 'contract' | 'none'

/** A failed check, named by the check; a name not `found` fails with its status code. */
export type ReferenceCheckFailure = {
	check: InterfaceCheck | ContractCheck | ReferenceStatusCode
	/** The interface id the failure is about, when the document names one. */
	interface?: string
	message: string
}

export type ReferenceCheckEntry = {
	name: string
	kind: ReferenceCheckKind
	/**
	 * `passed` and `failed` are about the composed document; the others mean none was composed. A name
	 * a `remove` turned off is `missing` with no failures: it is off on purpose (R117).
	 */
	status: 'passed' | 'failed' | 'missing' | 'ambiguous' | 'invalid'
	/** Empty when the entry passes. */
	failures: ReferenceCheckFailure[]
	/** For an implementation: the optional listed sections it marks `**Unsupported.**` or leaves out. */
	unsupported: string[]
	/** For an implementation: the listed sections it marks `**Partial.**`, in the interface's order (R142). */
	partial: string[]
	/**
	 * What is passed on and never fails a check: a warning composing raised that depends on what is
	 * installed or chosen (UC6.8), every warning a project section raised (R118), an interface's older
	 * id (R96), a moved base (R86), a hidden file (R112).
	 */
	warnings: ReferenceWarning[]
	/** Checked as this skill loads the name, its default joined. */
	loadedBy?: string
}

export type CheckOptions = ResolveOptions & {
	/** The references to check; every name found when omitted. */
	names?: readonly string[] | undefined
	/**
	 * The version guard (#474): each contract file is compared with its copy at a baseline, and fails when its text
	 * changed while its version did not go up. `baseline` gives a file's text there, or `undefined` when it has none.
	 */
	since?: { label: string; baseline: (path: string) => string | undefined } | undefined
}

type Source = ReferenceLayers | readonly ReferenceLayer[]

/**
 * An interface, resolved once per id within one run. `renamed` is set when `id` is an older id an
 * interface document lists in its `aliases` (R96): the interface is that document's.
 */
export type InterfaceLookup = ((id: string) => {
	value?: ReferenceInterface
	failure?: ReferenceCheckFailure
	renamed?: string
}) & {
	/** A blueprint's capability reference, resolved once per system with the lookup's own options (R147). */
	capability: CapabilityLookup
}

export function interfaceLookup(source: Source, options: ResolveOptions = {}): InterfaceLookup {
	const cache = new Map<string, ReturnType<InterfaceLookup>>()
	const capabilities = new Map<string, ResolvedReference>()
	const lookup = (id: string) => {
		const cached = cache.get(id)
		if (cached) return cached
		const answer = lookUp(id, source, options)
		cache.set(id, answer)
		return answer
	}
	const capability: CapabilityLookup = (system) => {
		const cached = capabilities.get(system)
		if (cached) return cached
		const resolved = resolveReference(`${system}${capabilitiesSuffix}`, source, options)
		capabilities.set(system, resolved)
		return resolved
	}
	return Object.assign(lookup, { capability })
}

function lookUp(id: string, source: Source, options: ResolveOptions): ReturnType<InterfaceLookup> {
	const name = `${id}${interfaceSuffix}`
	const resolved = resolveReference(name, source, options)
	// `<old id>.interface` resolves the renamed interface's document (R128).
	const owner = interfaceIdOf(resolved.trace.alias?.resolvedAs ?? '')
	if (owner !== undefined) {
		const found = readFound(owner, resolved)
		return found.value ? { ...found, renamed: owner } : found
	}
	if (resolved.status === 'missing') {
		const owners = [...aliasIndex(source).interfaces]
			.filter(([, aliases]) => aliases.some(({ alias }) => alias === id))
			.map(([owner]) => owner)
		if (owners.length > 1) {
			return lookupFailure(id, `${id} is an older id of ${owners.join(' and ')}; implement one of them by its own id`)
		}
		if (owners.length === 1) {
			const owner = owners[0] as string
			const found = readFound(owner, resolveReference(`${owner}${interfaceSuffix}`, source, options))
			return found.value ? { ...found, renamed: owner } : found
		}
	}
	return readFound(id, resolved)
}

function lookupFailure(id: string, message: string): ReturnType<InterfaceLookup> {
	return { failure: { check: 'interface-found', interface: id, message } }
}

function readFound(id: string, resolved: ResolvedReference): ReturnType<InterfaceLookup> {
	const name = `${id}${interfaceSuffix}`
	if (resolved.status === 'invalid') return lookupFailure(id, `${id} is not an interface id`)
	if (resolved.status === 'missing') return lookupFailure(id, `no interface document ${name}`)
	if (resolved.status === 'ambiguous') {
		return lookupFailure(id, `${name} is ambiguous between ${(resolved.options ?? []).join(' and ')}`)
	}
	const { value, problems } = readInterface(id, resolved.metadata ?? {})
	return value ? { value } : lookupFailure(id, `${name} is malformed: ${problems.join('; ')}`)
}

/** The bare name a document answers as: the name an older one asked for resolves as (R96, R128), or the name itself. */
function bareName(resolved: ResolvedReference): string {
	const name = resolved.trace.alias?.resolvedAs ?? resolved.name
	return name.slice(name.lastIndexOf('/') + 1)
}

/**
 * Whether a `<system>.capabilities` name is the implementation of a `one` interface of that same id,
 * the form an interface named the old way takes (repobuddy's `project-tracker.capabilities`): it is
 * checked as an implementation, with a warning, until the rename ships.
 */
function implementsOwnName(name: string, metadata: Record<string, unknown>): boolean {
	return readImplements(metadata).entry?.id === name
}

/** What a composed document declares: an interface, a capability reference, an implementation, or neither. */
export function kindOf(resolved: ResolvedReference): ReferenceCheckKind {
	const metadata = resolved.metadata ?? {}
	const name = bareName(resolved)
	if (interfaceIdOf(name) !== undefined || metadata['interface'] !== undefined) return 'interface'
	if (contractIdOf(name) !== undefined || isRecord(metadata['contract'])) return 'contract'
	if (capabilitySystemOf(name) !== undefined && !implementsOwnName(name, metadata)) return 'capability'
	return metadata['implements'] === undefined ? 'none' : 'implementation'
}

export type CheckResult = {
	failures: ReferenceCheckFailure[]
	unsupported: string[]
	partial: string[]
	/**
	 * What the check itself raises and passes on: an `implements` naming an interface's older id (R96),
	 * a needed feature the capability reference marks unsupported (R147).
	 */
	warnings: ReferenceWarning[]
	/** For a blueprint whose capability reference is `found`: its system and that reference's Verified entries (R146). */
	blueprint?: BlueprintFacts
}

/** The `compose` failure for the defects composing a document raised (UC6.8), if any. */
function composeFailure(resolved: ResolvedReference): ReferenceCheckFailure | undefined {
	const { defects } = splitComposeWarnings(resolved)
	if (!defects.length) return undefined
	return {
		check: 'compose',
		message: `composing it raised ${defects.length === 1 ? 'a warning' : `${defects.length} warnings`}: ${defects.map(({ code, message }) => `${code}: ${message}`).join('; ')}`,
	}
}

/**
 * Checks a composed document against the interface it declares, or an interface document against
 * its own shape; a plain document, which is neither, gets only the `compose` check. `accept`
 * replaces the versions accepted for one interface id. The `compose` check fails when composing the
 * document raised a warning that is a defect in the document itself (UC6.8, R116).
 */
export function checkResolved(
	resolved: ResolvedReference,
	lookup: InterfaceLookup,
	accept?: { id: string; versions: readonly number[] },
): CheckResult {
	const result: CheckResult = { failures: [], unsupported: [], partial: [], warnings: [] }
	if (resolved.status !== 'found') return result
	const { failures, warnings } = result
	const name = bareName(resolved)
	const metadata = resolved.metadata ?? {}
	const kind = kindOf(resolved)
	const sections = documentSections(resolved.content ?? '')
	if (kind === 'capability') {
		failures.push(...checkCapability(name, metadata, sections))
	} else if (kind === 'contract') {
		failures.push(...checkContract(name, metadata, resolved.content ?? ''), ...checkCustomized(resolved))
	} else if (kind === 'interface') {
		const id = interfaceIdOf(name)
		if (id === undefined) {
			failures.push({
				check: 'interface',
				message: `${name} has an \`interface:\` block; an interface document is named <id>${interfaceSuffix}`,
			})
		} else {
			const read = readInterface(id, metadata)
			for (const problem of read.problems) {
				failures.push({ check: 'interface', interface: id, message: problem })
			}
			const blueprint = read.value && checkBlueprintInterface(read.value)
			if (blueprint) failures.push(blueprint)
			const renamed = capabilitiesInterfaceWarning(id)
			if (renamed) warnings.push(renamed)
		}
	} else {
		const { entry, problems } = readImplements(metadata)
		for (const problem of problems) failures.push({ check: 'interface-found', message: problem })
		if (entry) {
			const iface = lookup(entry.id)
			if (iface.value) {
				const id = iface.value.id
				if (iface.renamed !== undefined) {
					warnings.push({
						code: 'reference-renamed',
						message: `implements names ${entry.id}@${entry.version}, an older id of ${id}; declare implements: ${id}@${entry.version}`,
					})
				}
				const checked = checkImplementation(iface.value, {
					name,
					version: entry.version,
					content: resolved.content ?? '',
					metadata,
					accept: accept?.id === id ? accept.versions : undefined,
					declaredId: entry.id,
				})
				failures.push(...checked.failures)
				result.unsupported = checked.unsupported
				result.partial = checked.partial
				if (isBlueprintInterface(id)) {
					const ids = [...new Set([id, entry.id])]
					const blueprint = checkBlueprint(name, resolved.content ?? '', iface.value, ids, lookup.capability)
					failures.push(...blueprint.failures)
					warnings.push(...blueprint.warnings)
					if (blueprint.blueprint) result.blueprint = blueprint.blueprint
				}
				if (capabilitySystemOf(name) !== undefined) {
					const renamed = capabilitiesInterfaceWarning(id)
					if (renamed) warnings.push(renamed)
				}
			} else failures.push(iface.failure as ReferenceCheckFailure)
		}
	}
	for (const problem of supportLevelProblems(sections)) failures.push({ check: 'support-level', message: problem })
	const compose = composeFailure(resolved)
	if (compose) failures.push(compose)
	return result
}

function dedupe(warnings: readonly ReferenceWarning[]): ReferenceWarning[] {
	const seen = new Set<string>()
	return warnings.filter(({ code, message }) => {
		const key = `${code} ${message}`
		if (seen.has(key)) return false
		seen.add(key)
		return true
	})
}

/** A key for a warning, to tell one raised twice. */
const warningKey = ({ code, message }: ReferenceWarning) => `${code} ${message}`

/**
 * A name resolved twice: `main` is the main document alone, the one checked; `full` adds its project
 * sections, whose warnings are passed on and never checked (R118). They are the same object when the
 * name has no project section.
 */
export type Answer = { main: ResolvedReference; full: ResolvedReference }

/** The warnings the project sections raised: the ones `full` has and `main` does not. */
function sectionWarnings({ main, full }: Answer): ReferenceWarning[] {
	if (full === main) return []
	const own = new Set(main.warnings.map(warningKey))
	return full.warnings.filter((warning) => !own.has(warningKey(warning)))
}

/**
 * One name's entry: every warning `load` raises for it is reported (R116). A defect in the main
 * document fails it; everything else is passed on. A name not `found` fails with its status code,
 * except one a `remove` turned off (R117), and one only project sections answer (UC1.16) is plain.
 */
export function entryOf(
	answer: Answer,
	lookup: InterfaceLookup,
	extra: readonly ReferenceWarning[] = [],
): ReferenceCheckEntry {
	const { main, full } = answer
	const found = main.status === 'found' || full.status === 'found'
	const checked: CheckResult =
		main.status === 'found' ? checkResolved(main, lookup) : { failures: [], unsupported: [], partial: [], warnings: [] }
	const failures = [...checked.failures]
	if (main.status !== 'found') {
		if (!found && main.code !== 'reference-removed') {
			failures.push({ check: main.code as ReferenceStatusCode, message: main.message ?? main.status })
		}
		const compose = composeFailure(main)
		if (compose) failures.push(compose)
	}
	return {
		name: main.name,
		kind: main.status === 'found' ? kindOf(main) : 'none',
		status: found ? (failures.length ? 'failed' : 'passed') : (main.status as Exclude<ReferenceStatus, 'found'>),
		failures,
		unsupported: checked.unsupported,
		partial: checked.partial,
		warnings: dedupe([
			...checked.warnings,
			...splitComposeWarnings(main).passed,
			...unpinnedWarnings(main),
			...sectionWarnings(answer),
			...extra,
		]),
	}
}

/**
 * Adds the version guard's failures to a contract's entry: each file the contract was composed from, compared with its
 * copy at the baseline (#474). A file the baseline cannot give, such as one outside the repository, is not compared.
 */
function guard(
	entry: ReferenceCheckEntry,
	resolved: ResolvedReference,
	since: CheckOptions['since'],
): ReferenceCheckEntry {
	if (!since || entry.kind !== 'contract') return entry
	const failures = resolved.trace.layers
		.filter(({ outcome, file }) => outcome === 'used' && file !== undefined)
		.flatMap(({ path }) => {
			let current: string
			try {
				current = readFileSync(path, 'utf8')
			} catch {
				return []
			}
			return checkContractVersion(path, current, since.baseline(path), since.label)
		})
	if (!failures.length) return entry
	return { ...entry, status: 'failed', failures: [...entry.failures, ...failures] }
}

/** The plugins holding a name, as qualified names, when more than one does. */
function pluginCopies(name: string, resolved: ResolvedReference): string[] {
	const plugins = [
		...new Set(resolved.trace.layers.flatMap(({ plugin, file }) => (plugin !== undefined && file ? [plugin] : []))),
	]
	return plugins.length > 1 ? plugins.map((plugin) => `${plugin}/${name}`) : []
}

/**
 * Checks each named reference, or, with no names, every name found, reporting every warning `load`
 * raises for each (R116). A name several plugins hold is also checked as each `<plugin>/<name>`, so
 * each author sees their own result, and each skill's default as its skill loads it. Beside what
 * `load` raises, a hidden `repo`, `local`, `user`, or project-section file (J2, R112) and a plugin's or
 * default's file whose base moved (R86) are passed on. A warning never fails a check.
 */
export function checkReferences(source: Source, options: CheckOptions = {}): ReferenceCheckEntry[] {
	const { names, since, ...rest } = options
	const display = rest.display ?? ((path: string) => path)
	// The main document is checked alone: a project section is not checked against an interface (R118).
	const resolveOptions: ResolveOptions = { ...rest, projectSections: false }
	const lookup = interfaceLookup(source, rest)
	const layers = Array.isArray(source) ? undefined : (source as ReferenceLayers)
	// A name a project folder holds a qualified-name override of is checked with its sections, which warn on it.
	const sectionNames = new Set(
		layers?.root === undefined
			? []
			: [
					...projectSectionNames(layers.root, layers.projects, heldPlugins(layers)),
					...projectQualifiedNames(layers.root, layers.projects),
				],
	)
	const resolve = (name: string): Answer => {
		const ref = parseReferenceName(name)
		const main = resolveReference(ref, source, resolveOptions)
		const full = ref.plugin === undefined && sectionNames.has(ref.name) ? resolveReference(ref, source, rest) : main
		return { main, full }
	}
	/** What a checked name's files raise beside `load`: each hidden file, and each moved base. */
	const fileWarnings = ({ main, full }: Answer) => [
		...hiddenWarnings(full, display),
		...baseMovedWarnings(main, source),
		...noticeWarnings(full, display),
	]
	if (names?.length) {
		return names.map((name) => {
			const answer = resolve(name)
			return guard(entryOf(answer, lookup, fileWarnings(answer)), answer.main, since)
		})
	}
	const entries: ReferenceCheckEntry[] = []
	const plain = new Map<string, string | undefined>()
	for (const name of catalogNames(source)) {
		const answer = resolve(name)
		plain.set(name, answer.main.content)
		entries.push(guard(entryOf(answer, lookup, fileWarnings(answer)), answer.main, since))
		for (const copy of pluginCopies(name, answer.main).map(resolve)) {
			entries.push(entryOf(copy, lookup, baseMovedWarnings(copy.main, source)))
		}
	}
	// Each skill's default as its skill loads it, where the default changes what the name composes to.
	for (const { name, skill } of skillHoldings(source)) {
		const loadedSource = withDefault(source, skill.folder)
		const loaded = resolveReference(name, loadedSource, resolveOptions)
		const used = loaded.trace.layers.some(({ tier, outcome }) => tier === 'default' && outcome === 'used')
		if (loaded.status !== 'found' || !used) continue
		const moved = [...baseMovedWarnings(loaded, loadedSource), ...noticeWarnings(loaded, display)]
		if (loaded.content === plain.get(name) && !moved.length) continue
		entries.push({ ...entryOf({ main: loaded, full: loaded }, lookup, moved), loadedBy: skill.name })
	}
	return entries
}
