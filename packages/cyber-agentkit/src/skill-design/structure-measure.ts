import type { InputHashes } from './test-result.js'

/**
 * The structure of a skill's evals as numbers (#537), worked out from the inputs each scope already records (R178) and
 * from a list of commits, with no model in the loop, so two runs on the same files give the same numbers.
 *
 * - A part is one named input of a scope: a file, a `##` section of one, a named reference or one of its sections, the
 *   front matter, the router row of an instructions file.
 * - Coupling: the scopes that depend on a part, and the parts a scope depends on.
 * - Blast radius: the scopes and cases an edit to a part makes stale.
 * - Cohesion: of a part, the mean overlap of the other parts the scopes sharing it depend on (1 when one scope uses it);
 *   low means the part serves scopes that have little else in common.
 * - Isolation: of a scope, the share of its files no other scope reads (#543). It counts files, not parts, so splitting
 *   a file into `##` sections never changes it: a section counts as its file, and a router row as the file it routes
 *   to. It leaves out what every routed skill must have, which no layout can make private: the front matter, the
 *   shared text of `SKILL.md` and its `## Done when` section, and the settings of the root `evals/evals.yaml`.
 * - Co-change: which files changed together in the history, set against the scopes each file belongs to.
 */

export type PartMeasure = {
	part: string
	/** The scopes that depend on the part, sorted. */
	scopes: string[]
	/** How many cases an edit to the part makes stale. */
	cases: number
	/** True when every scope depends on the part, such as the settings every case shares. */
	global: boolean
	/** True for a part every routed skill must have, which no layout can make private (#543). */
	required: boolean
	/** Mean pairwise overlap (Jaccard) of the other, non-global parts of the scopes that share it; 1 for one scope. */
	cohesion: number
}

export type ScopeMeasure = {
	scope: string
	cases: number
	/** How many parts the scope depends on. */
	parts: number
	/** The files isolation counts for the scope: its parts by file, without the required and the global ones. */
	files: number
	/** Of those files, the ones no other scope reads. */
	private: number
	/** The share of its files no other scope reads (`private / files`); 1 when it has none. */
	isolation: number
	/** The other scopes an edit to any of its non-global parts makes stale, with the number of parts each shares. */
	sharedWith: Record<string, number>
}

export type StructureMeasure = {
	cases: number
	scopes: ScopeMeasure[]
	/** Every part, widest blast radius first, then by name. */
	parts: PartMeasure[]
}

const round = (value: number) => Math.round(value * 1000) / 1000

const jaccard = (a: Set<string>, b: Set<string>) => {
	let both = 0
	for (const item of a) if (b.has(item)) both++
	const union = a.size + b.size - both
	return union === 0 ? 1 : both / union
}

/** The parts every routed skill must have, which isolation leaves out (#543). */
const requiredParts = new Set([
	'SKILL.md front matter',
	'SKILL.md shared text',
	'SKILL.md body',
	'SKILL.md ## Done when',
	'evals/evals.yaml settings',
])

/** The file a part belongs to: a section counts as its file, a router row as the file it routes to (#543). */
export function fileOf(part: string): string {
	const row = /^SKILL\.md router row for (.+)$/.exec(part)
	if (row) return row[1] as string
	const section = /^(.+?) ## /.exec(part)
	return section ? (section[1] as string) : part
}

/** How the measured inputs were taken (#663). */
export type StructureSource = 'declared edges' | 'guessed headings and links'

export type StructureSources = {
	source: StructureSource | 'mixed'
	/** Per scope when some scopes used declared edges and some did not. */
	sources?: Record<string, StructureSource>
}

const guessed: StructureSource = 'guessed headings and links'
const declared: StructureSource = 'declared edges'

/**
 * Names the source of a structure measure from the bases hashing recorded (#663). The trigger scope is left out of
 * the all-edges check: it keeps the description-only inputs of a skill that does not opt in.
 */
export function structureSource(hashes: Pick<InputHashes, 'inputs' | 'bases'>): StructureSources {
	const scopes = Object.keys(hashes.inputs ?? {}).filter((scope) => scope !== 'trigger')
	const of = (scope: string): StructureSource => (hashes.bases?.[scope] === 'edges' ? declared : guessed)
	const named = scopes.length ? scopes : Object.keys(hashes.inputs ?? {})
	const sources = Object.fromEntries(named.map((scope) => [scope, of(scope)]))
	const values = Object.values(sources)
	if (values.length && values.every((value) => value === declared)) return { source: declared }
	if (values.every((value) => value === guessed)) return { source: guessed }
	return { source: 'mixed', sources }
}

/**
 * Measures the structure a skill's recorded scope inputs make. Empty when they are absent. `neverRun` are the cases
 * `skill test` never runs, which no edit makes stale, so a part's blast radius leaves them out.
 */
export function measureStructure(
	hashes: Pick<InputHashes, 'inputs' | 'scopeOf'>,
	neverRun: ReadonlySet<string> = new Set(),
): StructureMeasure {
	const inputs = hashes.inputs ?? {}
	const scopeNames = Object.keys(inputs).sort()
	const casesOf: Record<string, number> = Object.fromEntries(scopeNames.map((scope) => [scope, 0]))
	const runnableOf: Record<string, number> = {}
	for (const [id, scope] of Object.entries(hashes.scopeOf ?? {})) {
		casesOf[scope] = (casesOf[scope] ?? 0) + 1
		if (!neverRun.has(id)) runnableOf[scope] = (runnableOf[scope] ?? 0) + 1
	}

	const users = new Map<string, string[]>()
	for (const scope of scopeNames)
		for (const part of Object.keys(inputs[scope] ?? {})) users.set(part, [...(users.get(part) ?? []), scope])
	const isGlobal = (part: string) => (users.get(part)?.length ?? 0) === scopeNames.length && scopeNames.length > 1
	const ownParts = (scope: string) => new Set(Object.keys(inputs[scope] ?? {}).filter((part) => !isGlobal(part)))
	const readersOf = new Map<string, Set<string>>()
	for (const [part, scopes] of users)
		if (!requiredParts.has(part))
			for (const scope of scopes) readersOf.set(fileOf(part), (readersOf.get(fileOf(part)) ?? new Set()).add(scope))

	const parts: PartMeasure[] = [...users.entries()].map(([part, scopes]) => {
		let sum = 0
		let pairs = 0
		for (let i = 0; i < scopes.length; i++)
			for (let j = i + 1; j < scopes.length; j++) {
				const a = new Set(ownParts(scopes[i] as string))
				const b = new Set(ownParts(scopes[j] as string))
				a.delete(part)
				b.delete(part)
				sum += jaccard(a, b)
				pairs++
			}
		return {
			part,
			scopes,
			cases: scopes.reduce((total, scope) => total + (runnableOf[scope] ?? 0), 0),
			global: isGlobal(part),
			required: requiredParts.has(part),
			cohesion: pairs ? round(sum / pairs) : 1,
		}
	})
	parts.sort((a, b) => b.cases - a.cases || a.part.localeCompare(b.part))

	const scopes: ScopeMeasure[] = scopeNames.map((scope) => {
		const mine = ownParts(scope)
		const sharedWith: Record<string, number> = {}
		for (const part of mine)
			for (const other of users.get(part) ?? []) if (other !== scope) sharedWith[other] = (sharedWith[other] ?? 0) + 1
		const files = new Set([...mine].filter((part) => !requiredParts.has(part)).map(fileOf))
		let own = 0
		for (const file of files) if ((readersOf.get(file)?.size ?? 0) === 1) own++
		return {
			scope,
			cases: casesOf[scope] ?? 0,
			parts: Object.keys(inputs[scope] ?? {}).length,
			files: files.size,
			private: own,
			isolation: files.size ? round(own / files.size) : 1,
			sharedWith: Object.fromEntries(Object.entries(sharedWith).sort(([a], [b]) => a.localeCompare(b))),
		}
	})
	return { cases: Object.values(casesOf).reduce((a, b) => a + b, 0), scopes, parts }
}

/**
 * The numbers a report on the structure gives, one line each, so a reader need not find them among every scope and
 * part: each scope's isolation, then the blast radius and cohesion of the widest shared part. A part every routed
 * skill must have is named only when no other part is shared, since no layout can change it.
 */
export function structureSummary(measure: StructureMeasure): string[] {
	const isolation = measure.scopes.map(({ scope, isolation }) => `${scope} ${isolation}`).join(', ')
	const shared = measure.parts.filter((part) => part.scopes.length > 1)
	const widest = shared.find((part) => !part.required) ?? shared[0]
	return [
		`isolation: ${isolation || 'no scope'}`,
		widest
			? `widest shared part: ${widest.part}, blast radius ${widest.cases} cases in ${widest.scopes.length} scopes (${widest.scopes.join(', ')}), cohesion ${widest.cohesion}${widest.required ? '; every routed skill has this part, so it is no reason to restructure' : ''}`
			: 'widest shared part: none, so no blast radius or cohesion to report',
	]
}

/** What an edit to the parts makes stale, by the measure: the scopes depending on any of them, and their cases. */
export function predictStale(
	measure: StructureMeasure,
	changed: Iterable<string>,
): { scopes: string[]; cases: number } {
	const hit = new Set<string>()
	const byPart = new Map(measure.parts.map((part) => [part.part, part]))
	for (const name of changed) for (const scope of byPart.get(name)?.scopes ?? []) hit.add(scope)
	const casesOf = new Map(measure.scopes.map((scope) => [scope.scope, scope.cases]))
	return {
		scopes: [...hit].sort(),
		cases: [...hit].reduce((total, scope) => total + (casesOf.get(scope) ?? 0), 0),
	}
}

export type Commit = { id: string; files: string[] }

export type CoChangePair = {
	a: string
	b: string
	/** How many commits changed both. */
	commits: number
	/** True when the two files are inputs of a common scope, so a boundary holds them together. */
	sameScope: boolean
}

export type CoChange = {
	/** Pairs of files that changed together in at least `min` commits, most often first. */
	pairs: CoChangePair[]
	/** Per commit, the scopes its files are inputs of. */
	commits: { id: string; files: number; scopes: string[] }[]
	/** The share of commits touching a scope that touched more than one. */
	acrossScopes: number
}

/**
 * Which files change together, against the scopes they belong to. `scopesOf` answers the scopes a file is an input of
 * (none for a file no scope reads, which a pair then ignores).
 */
export function coChange(commits: Commit[], scopesOf: (file: string) => string[], min = 2): CoChange {
	const counts = new Map<string, number>()
	const perCommit = commits.map((commit) => {
		const files = [...new Set(commit.files)].filter((file) => scopesOf(file).length).sort()
		for (let i = 0; i < files.length; i++)
			for (let j = i + 1; j < files.length; j++) {
				const key = `${files[i]}\0${files[j]}`
				counts.set(key, (counts.get(key) ?? 0) + 1)
			}
		return {
			id: commit.id,
			files: files.length,
			scopes: [...new Set(files.flatMap(scopesOf))].sort(),
		}
	})
	const pairs = [...counts.entries()]
		.filter(([, count]) => count >= min)
		.map(([key, count]): CoChangePair => {
			const [a, b] = key.split('\0') as [string, string]
			const left = new Set(scopesOf(a))
			return { a, b, commits: count, sameScope: scopesOf(b).some((scope) => left.has(scope)) }
		})
		.sort((x, y) => y.commits - x.commits || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
	const touching = perCommit.filter((commit) => commit.scopes.length)
	return {
		pairs,
		commits: perCommit,
		acrossScopes: touching.length
			? round(touching.filter((commit) => commit.scopes.length > 1).length / touching.length)
			: 0,
	}
}
