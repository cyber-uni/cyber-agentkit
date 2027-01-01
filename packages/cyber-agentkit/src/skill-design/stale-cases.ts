import type { EvalSet, ExpectedFile } from './expected-result.js'
import type { InputHashes, Reported } from './test-result.js'

/**
 * Which cases are stale (K12) and why, scope by scope (R177): a case is stale when it has no entry in the expected
 * result, or when its own definition, or an input of its scope, differs from what its entry was recorded against.
 */

/** Why one scope's cases were selected. Each list is left out when empty. */
export type ScopeSelection = {
	scope: string
	/** The scope's stale cases, in eval set order. */
	cases: string[]
	/** The cases with no entry. */
	noEntry?: string[]
	/** The cases whose own definition changed: its entry, files folder, setup script, stub files, or a rubric it tests (R180). */
	caseChanged?: string[]
	/** The scope's inputs that changed since its stale entries were recorded, each by name (R178). */
	inputsChanged?: string[]
	/** The cases whose entry records no inputs to compare, such as one written before inputs were hashed. */
	unrecorded?: string[]
}

/** The stale cases of a skill, per scope, and how many cases are current. */
export type Selection = {
	/** Every stale case, in eval set order. */
	stale: string[]
	/** The scopes with a stale case, in the order their first case comes. */
	scopes: ScopeSelection[]
	/** How many cases are current, so they do not run. */
	current: number
	/** The cases with an outside effect, which `skill test` never runs, so they are neither stale nor current; left out when none. */
	outside?: string[]
	/**
	 * The current cases of a scope taken by edges that are fresh only because the text edited since they were recorded
	 * lies outside their scope's inputs (R229), apart from those with nothing changed that they could read. Counted in
	 * `current`; left out when none.
	 */
	freshBySection?: string[]
	/** The edges of an opted-in skill that did not resolve (R227), one line each; left out when none. */
	unresolvedEdges?: string[]
	/** The states that changed since a current case ran, one line each (D14); a passing result stays current. */
	statesChanged?: string[]
	/**
	 * What changed since the expected result was written that is no input (R179), such as the built scripts: listed, and
	 * no case is selected for it.
	 */
	notSelecting?: string[]
	/** The command that prints what one of the stale cases reads (R240); left out when no recorded case went stale. */
	explain?: string
}

/**
 * The selection with the command that explains its first case that went stale since it was recorded (R240). A case with no
 * entry was never current, so nothing staled it. `file` is the skill's `SKILL.md`, as the author would type it.
 */
export function withExplain(selection: Selection, file: string): Selection {
	const scope = selection.scopes.find((item) => item.inputsChanged?.length || item.caseChanged?.length)
	const id = scope?.caseChanged?.[0] ?? scope?.cases.find((item) => !scope.noEntry?.includes(item))
	if (id === undefined) return selection
	const quoted = (word: string) => (/^[\w./@:-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`)
	return { ...selection, explain: `cyber-agentkit instruction explain ${quoted(file)} --case ${quoted(id)}` }
}

/**
 * The names of the inputs that differ between two lists, each changed one as is, an added or removed one marked. A
 * skill added to or removed from the plugin is said to be one, since it stales the trigger scope as a change to
 * triggering and is no drift in the skill itself (#526).
 */
export function changedInputs(before: Record<string, string>, after: Record<string, string>): string[] {
	const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()
	return names.flatMap((name) => {
		const sibling = name.startsWith('description of ')
		if (!(name in before))
			return [`${name} (added${sibling ? ': a new skill in the plugin, which can change triggering' : ''})`]
		if (!(name in after))
			return [`${name} (removed${sibling ? ': a skill left the plugin, which can change triggering' : ''})`]
		return before[name] === after[name] ? [] : [name]
	})
}

/** The states that differ between a recorded result and now, one line each; no states recorded means none (D14). */
export function changedStates(before: Record<string, string> = {}, after: Record<string, string> = {}): string[] {
	return [...new Set([...Object.keys(before), ...Object.keys(after)])]
		.sort()
		.filter((key) => before[key] !== after[key])
		.map((key) => `state of ${key}: ${before[key] ?? 'none'} → ${after[key] ?? 'none'}`)
}

/** What changed that selects no case (R179): the built scripts, the harness, and the Verification implementation. */
export function notSelecting(before: Reported | undefined, now: Reported | undefined): string[] {
	if (!before || !now) return []
	const out: string[] = []
	if (before.scripts !== now.scripts) out.push('built scripts changed')
	if (before.harness && now.harness && before.harness !== now.harness)
		out.push(`harness changed: ${before.harness} → ${now.harness}`)
	if (before.verification && now.verification && before.verification !== now.verification)
		out.push(`Verification implementation changed: ${before.verification} → ${now.verification}`)
	return out
}

const add = (list: string[] | undefined, value: string) => (list?.includes(value) ? list : [...(list ?? []), value])

/** The stale cases of an eval set against its expected result, from the inputs as they are now (K12, R177). */
export function selectStale(evalSet: EvalSet, inputs: InputHashes, file: ExpectedFile | undefined): Selection {
	const scopes = new Map<string, ScopeSelection>()
	const stale: string[] = []
	const bySection: string[] = []
	const outsideCases: string[] = []
	const statesChanged = new Set<string>()
	let current = 0
	for (const item of evalSet.cases) {
		if (item.outside) {
			outsideCases.push(item.id)
			continue
		}
		const scope = inputs.scopeOf?.[item.id] ?? item.scope
		const entry = file?.entries[item.id]
		const reasons: ('noEntry' | 'caseChanged' | 'unrecorded')[] = []
		let changed: string[] = []
		if (!entry || entry.status === 'not-run' || entry.status === 'not-tested') reasons.push('noEntry')
		else if (!entry.hashes) reasons.push('unrecorded')
		else {
			if (entry.hashes.case !== inputs.cases[item.id]) reasons.push('caseChanged')
			if (entry.scope !== scope) changed = [`the case moved from scope ${entry.scope}`]
			else if ((entry.hashes.basis ?? 'headings') !== (inputs.bases?.[scope] ?? 'headings'))
				changed = [
					`how the scope's inputs are taken changed: ${entry.hashes.basis ? 'edges' : 'headings'} to ${inputs.bases?.[scope] ? 'edges' : 'headings'}`,
				]
			else if (entry.hashes.scope !== inputs.scopes[scope]) {
				const before = file?.inputs?.[entry.hashes.scope]
				const after = inputs.inputs?.[scope]
				if (before && after) changed = changedInputs(before, after)
				// The scope hash differs, so some input did; with no list recorded, which one is unknown.
				if (!changed.length) reasons.push('unrecorded')
			}
			const states = changedStates(entry.hashes.states, inputs.states?.[scope])
			// A change of state alone leaves a passing result current; a failing one may be fixed by it (D14).
			if (entry.status === 'pass') for (const line of states) statesChanged.add(line)
			else changed = [...changed, ...states]
		}
		if (!reasons.length && !changed.length) {
			current++
			const outside = inputs.outside?.[scope]
			const recorded = entry?.hashes?.outside
			// A scope taken by headings has text outside its inputs only where a file it reads declares a short key (R257),
			// so one hash without the other is a change; one taken by edges lacks it only in an entry older than the hash.
			const comparable = inputs.bases?.[scope] === undefined || (recorded !== undefined && outside !== undefined)
			if (comparable && recorded !== outside) bySection.push(item.id)
			continue
		}
		stale.push(item.id)
		let selection = scopes.get(scope) ?? { scope, cases: [] }
		selection = { ...selection, cases: [...selection.cases, item.id] }
		for (const reason of reasons) selection[reason] = add(selection[reason], item.id)
		for (const name of changed) selection.inputsChanged = add(selection.inputsChanged, name)
		scopes.set(scope, selection)
	}
	const reported = notSelecting(file?.reported, inputs.reported)
	return {
		stale,
		scopes: [...scopes.values()],
		current,
		...(outsideCases.length ? { outside: outsideCases } : {}),
		...(bySection.length ? { freshBySection: bySection } : {}),
		...(inputs.unresolvedEdges?.length ? { unresolvedEdges: inputs.unresolvedEdges } : {}),
		...(statesChanged.size ? { statesChanged: [...statesChanged].sort() } : {}),
		...(reported.length ? { notSelecting: reported } : {}),
	}
}

/** The line that leads the author from a stale case to what it reads (R240). */
export const explainLine = (command: string) => `why a case is stale: run \`${command}\` to see everything it reads`

/** One line per scope selected, for a text report: the scope, its cases, and why (R177). */
export function selectionLines(selection: Selection): string[] {
	const lines = selection.scopes.map((item) => {
		const why = [
			...(item.inputsChanged?.length ? [`changed: ${item.inputsChanged.join(', ')}`] : []),
			...(item.caseChanged?.length ? [`case changed: ${item.caseChanged.join(', ')}`] : []),
			...(item.noEntry?.length ? [`no entry: ${item.noEntry.join(', ')}`] : []),
			...(item.unrecorded?.length ? [`inputs not recorded: ${item.unrecorded.join(', ')}`] : []),
		]
		return `stale: scope ${item.scope}, ${item.cases.length} case${item.cases.length === 1 ? '' : 's'} (${why.join('; ')})`
	})
	const bySection = selection.freshBySection ?? []
	const plain = selection.current - bySection.length
	if (plain) lines.push(`current: ${plain} case${plain === 1 ? '' : 's'} not run`)
	if (bySection.length)
		lines.push(
			`fresh by section: ${bySection.length} case${bySection.length === 1 ? '' : 's'} not run, since the text edited lies outside their scope's inputs (${bySection.join(', ')})`,
		)
	for (const line of selection.statesChanged ?? []) lines.push(`changed since it passed: ${line}; still current`)
	for (const edge of selection.unresolvedEdges ?? []) lines.push(`unresolved edge: ${edge}`)
	for (const item of selection.notSelecting ?? []) lines.push(`not selecting: ${item}; no case is stale for it`)
	if (selection.explain) lines.push(explainLine(selection.explain))
	return lines
}

/**
 * The hint `skill test --estimate` adds when one input stales every scope (#417): an edit to a shared input re-runs the
 * whole suite, which is what SHP-22 warns of before the edit. `scopes` is every scope that has cases. A hint only: it
 * names the input and never changes what is selected.
 */
export function sharedInputHint(selection: Selection, scopes: string[]): string | undefined {
	if (selection.scopes.length < 2 || !scopes.every((scope) => selection.scopes.some((item) => item.scope === scope)))
		return undefined
	const [first, ...rest] = selection.scopes
	const every = (first?.inputsChanged ?? []).filter((name) => rest.every((item) => item.inputsChanged?.includes(name)))
	if (!every.length) return undefined
	const shown = every.slice(0, 3).map((name) => `\`${name}\``)
	const more = every.length > shown.length ? ` and ${every.length - shown.length} more` : ''
	return `${shown.join(', ')}${more} changed in every scope, so the change re-runs all ${selection.stale.length} stale cases; when only some parts use an input, move it into the parts that use it (SHP-22 of \`skill check\` warns of it before an edit)`
}
