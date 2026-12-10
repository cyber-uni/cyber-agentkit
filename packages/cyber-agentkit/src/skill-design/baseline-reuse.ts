import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import type { ExpectedFile } from './expected-result.js'
import { promptfooProviderVersion } from './promptfoo-provider-source.js'
import { findSkillPlugin, pluginSkills } from './skill-plugin.js'
import type { PlannedCase, ReusedBaseline, TestPlan } from './test-plan.js'
import type { InputHashes } from './test-result.js'
import type { SandboxSettings } from './test-sandbox.js'

/**
 * A case's baseline is its runs without the skill (#551). Those runs never read the skill, so they depend only on the
 * case's own definition (its entry, rubrics, files, setup, and stubs), the evals' shared settings, the plugin the skill
 * is developed in without the skill, the harness and how a run is made, the model, and the judge. Each outcome case's
 * key hashes those; while it matches the key its expected entry records, a test reuses that entry's baseline counts
 * instead of running the baseline again.
 */

/** The folders a plugin copy leaves out, as `copyPlugin` does. */
const skippedFolders = new Set(['node_modules', '.git'])

/** The results an eval folder keeps, which a run of any skill writes and no run reads. */
const isResultFile = (path: string) =>
	/(^|\/)evals\/(.*\/)?(expected\.json|labels\.yaml)$/.test(path) || /(^|\/)evals\/(.*\/)?accepted\//.test(path)

/** Folders at the plugin root that hold what builds or tests it, never what a run loads (#562). */
const rootFolders = new Set(['src', 'test', 'tests', '__tests__', 'coverage'])

/** Folders, at any depth, of build caches and tests (#562). */
const cacheFolders = new Set(['.turbo', '.changeset', '__tests__'])

/** Files, at any depth, that build, test, or lock a plugin, never what a run loads (#562). */
const isUnloadedFile = (name: string) =>
	/\.(test|spec)\.[cm]?[jt]sx?$/.test(name) ||
	/^(pnpm-lock\.yaml|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|bun\.lockb?)$/.test(name) ||
	/^tsconfig(\..*)?\.json$/.test(name) ||
	/^(vitest|vite|tsdown|tsup|rollup|esbuild|eslint|prettier)\.config\.[cm]?[jt]s$/.test(name) ||
	/^(biome\.jsonc?|turbo\.json|\.npmignore|\.gitignore)$/.test(name)

/** The plugin root's own documents, which no harness loads into a run (#562). */
const rootDocuments = /^(readme|changelog|contributing)(\.[a-z]+)?$/i

/** The `package.json` fields Node reads when a run's script loads a module from the plugin (#562). */
const packageFields = ['name', 'type', 'main', 'exports', 'imports']

/**
 * What the run sees of a JSON manifest (#562): a `package.json` keeps the fields Node reads, and a `plugin.json` all
 * but its `version`, which a release bumps and no run reads. A file that does not parse is taken whole.
 */
function seenManifest(name: string, bytes: Buffer): Buffer | string {
	if (name !== 'package.json' && name !== 'plugin.json') return bytes
	try {
		const json = JSON.parse(bytes.toString('utf8')) as Record<string, unknown>
		const kept =
			name === 'package.json'
				? Object.fromEntries(packageFields.filter((field) => field in json).map((field) => [field, json[field]]))
				: Object.fromEntries(Object.entries(json).filter(([field]) => field !== 'version'))
		return JSON.stringify(kept)
	} catch {
		return bytes
	}
}

/**
 * The hash of what the plugin the skill is developed in shows a run without the skill (#551, #562): the files the
 * baseline's copy of the plugin holds that a harness or a script can load, which are its manifests, its other skills'
 * folders, and its other components. Left out are the skill under test, every skill's eval folder, the plugin's
 * source and tests, its build and lint configs, its lockfiles, its own README and CHANGELOG, a `package.json`'s fields
 * other than those Node reads, and a `plugin.json`'s version. Anything else counts, so a file nothing names here voids
 * the baseline rather than leaving one that may not hold. `none` when the skill is in no plugin.
 */
export function pluginWithoutSkillHash(skillFolder: string): string {
	const found = findSkillPlugin(skillFolder)
	if (!found) return 'none'
	const root = resolve(found.root)
	const skill = resolve(skillFolder)
	const evals = new Set(pluginSkills(root).map((folder) => join(resolve(folder), 'evals')))
	const hash = createHash('sha256')
	const walk = (folder: string) => {
		if (!existsSync(folder)) return
		for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
			const path = join(folder, entry.name)
			if (path === skill || skippedFolders.has(entry.name)) continue
			if (entry.isDirectory()) {
				const unloaded = cacheFolders.has(entry.name) || (folder === root && rootFolders.has(entry.name))
				if (!unloaded && !evals.has(path)) walk(path)
			} else if (entry.isFile()) {
				const name = relative(root, path).split(sep).join('/')
				if (isResultFile(name) || isUnloadedFile(entry.name)) continue
				if (folder === root && rootDocuments.test(entry.name)) continue
				hash.update(`\0${name}\0`)
				hash.update(seenManifest(entry.name, readFileSync(path)))
			}
		}
	}
	walk(root)
	return `sha256:${hash.digest('hex')}`
}

export type BaselineContext = {
	/** The harness the runs drive. */
	harness: string
	/** The sandbox settings each run takes. */
	sandbox: SandboxSettings
	/** The skill's folder, to find the plugin it is developed in. */
	skillFolder: string
}

/** The parts of a baseline key (#562), in the order a report names them. */
export const baselineKeyParts = [
	'case',
	'settings',
	'runs',
	'timeout',
	'harness',
	'provider',
	'sandbox',
	'model',
	'judge',
	'plugin',
] as const

/** Each part of a case's baseline key, hashed (#562), so a key that no longer matches names the part that changed. */
export type BaselineParts = Partial<Record<(typeof baselineKeyParts)[number], string>>

/** Each outcome case's baseline key, by case ID, and the hash of each part of it. */
export type BaselineKeys = { keys: Record<string, string>; parts: Record<string, BaselineParts> }

const partHash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16)

/**
 * Each outcome case's baseline key (#551), by case ID, with the hash of each of its parts (#562); a case whose
 * definition was not hashed gets none. The key hashes the parts' hashes, so it holds exactly while every part does.
 */
export function baselineKeys(plan: TestPlan, inputs: InputHashes, context: BaselineContext): BaselineKeys {
	const plugin = pluginWithoutSkillHash(context.skillFolder)
	const keys: Record<string, string> = {}
	const parts: Record<string, BaselineParts> = {}
	for (const item of plan.cases) {
		const definition = inputs.cases[item.id]
		if (item.kind !== 'outcome' || !definition) continue
		const scope = inputs.scopeOf?.[item.id]
		const values: Record<(typeof baselineKeyParts)[number], unknown> = {
			case: definition,
			settings: (scope && inputs.inputs?.[scope]?.['evals/evals.yaml settings']) ?? null,
			runs: plan.runs,
			timeout: plan.timeout,
			harness: context.harness,
			provider: promptfooProviderVersion,
			sandbox: context.sandbox,
			model: item.model ?? plan.model ?? null,
			judge: Object.keys(item.judged).length ? (plan.judge ?? null) : null,
			plugin,
		}
		const hashed = Object.fromEntries(baselineKeyParts.map((part) => [part, partHash(values[part])])) as BaselineParts
		parts[item.id] = hashed
		keys[item.id] = `sha256:${createHash('sha256').update(JSON.stringify(hashed)).digest('hex')}`
	}
	return { keys, parts }
}

/**
 * Why a case whose expected entry holds baseline counts runs its baseline again (#562): the parts of its key that
 * changed, or what else keeps the counts from being reused. Undefined when the entry holds no baseline to reuse.
 */
export function baselineRerunReason(
	item: PlannedCase,
	keys: BaselineKeys,
	file: ExpectedFile | undefined,
): string | undefined {
	const entry = file?.entries[item.id]
	if (!entry || entry.status === 'not-run' || entry.status === 'not-tested') return undefined
	const counted = Object.values(entry.criteria ?? {}).some((criterion) => criterion.baseline)
	if (!counted) return undefined
	const key = keys.keys[item.id]
	const recorded = entry.hashes?.baseline
	if (!key) return 'its definition was not hashed'
	if (!recorded) return 'its entry records no baseline key'
	if (recorded !== key) {
		const before = entry.hashes?.baselineParts
		const now = keys.parts[item.id]
		if (!before || !now) return 'its entry records a key from before the key named its parts'
		const changed = baselineKeyParts.filter((part) => before[part] !== now[part])
		return changed.length ? `${changed.join(', ')} changed` : 'its key changed'
	}
	return reusableBaseline(item, key, file) ? undefined : 'its entry does not count every criterion the case tests'
}

/** The baseline a case can reuse from its expected entry (#551): its key matches, and it counts every criterion the case tests. */
export function reusableBaseline(
	item: PlannedCase,
	key: string | undefined,
	file: ExpectedFile | undefined,
): ReusedBaseline | undefined {
	const entry = file?.entries[item.id]
	if (!key || !entry || entry.hashes?.baseline !== key) return undefined
	if (entry.status === 'not-run' || entry.status === 'not-tested') return undefined
	const ids = [...new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])]
	if (!ids.length) return undefined
	const criteria: ReusedBaseline['criteria'] = {}
	for (const id of ids) {
		const baseline = entry.criteria?.[id]?.baseline
		if (!baseline) return undefined
		criteria[id] = { passed: baseline.passed, ran: baseline.ran }
	}
	if (item.guard && !entry.baseline) return undefined
	return {
		at: entry.baselineAt ?? entry.at,
		criteria,
		...(item.guard && entry.baseline ? { baseline: { ...entry.baseline } } : {}),
		...(entry.cost?.baseline ? { cost: entry.cost.baseline } : {}),
	}
}

/**
 * The plan with each outcome case whose expected entry holds a baseline it can reuse marked to reuse it (#551), and each
 * whose entry holds one it cannot marked with the reason (#562).
 */
export function withReusedBaselines(plan: TestPlan, keys: BaselineKeys, file: ExpectedFile | undefined): TestPlan {
	if (plan.noBaseline) return plan
	let marked = false
	const cases = plan.cases.map((item) => {
		if (item.kind !== 'outcome') return item
		const baselineFrom = reusableBaseline(item, keys.keys[item.id], file)
		if (baselineFrom) {
			marked = true
			return { ...item, baselineFrom }
		}
		const baselineRerun = baselineRerunReason(item, keys, file)
		if (!baselineRerun) return item
		marked = true
		return { ...item, baselineRerun }
	})
	return marked ? { ...plan, cases } : plan
}

/** The cases of a plan whose baseline runs again though their entry holds one, each with why (#562). */
export function rerunBaselines(plan: TestPlan): { case: string; reason: string }[] {
	return plan.cases.flatMap((item) => (item.baselineRerun ? [{ case: item.id, reason: item.baselineRerun }] : []))
}

/** One line per reason a baseline runs again (#562), naming the cases it holds for, as the estimate and report print it. */
export function baselineRerunLines(items: { case: string; reason: string }[]): string[] {
	const byReason = new Map<string, string[]>()
	for (const item of items) byReason.set(item.reason, [...(byReason.get(item.reason) ?? []), item.case])
	return [...byReason].map(([reason, cases]) => `baseline rerun: ${cases.join(', ')} — ${reason}`)
}
