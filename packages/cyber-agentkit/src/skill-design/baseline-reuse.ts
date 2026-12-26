import { createHash, type Hash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative, resolve, sep } from 'node:path'
import {
	type BaselineFileRecord,
	baselineFiles,
	cacheFolders,
	everyFile,
	isResultFile,
	isUnloadedFile,
	rootDocuments,
	rootFolders,
	runsOnLoad,
	seenManifest,
	skippedFolders,
} from './baseline-files.js'
import type { ExpectedFile } from './expected-result.js'
import { promptfooProviderVersion, stubReplyScriptVersion } from './promptfoo-provider-source.js'
import { readSkill } from './skill-files.js'
import { evalFolders, findSkillPlugin, pluginSkills } from './skill-plugin.js'
import { stubNeedsScript, stubReplies } from './stub-skill.js'
import {
	type BaselineRegrade,
	baselineRunsLeft,
	type PlannedCase,
	type ReusedBaseline,
	type TestPlan,
} from './test-plan.js'
import type { InputHashes, TestResult } from './test-result.js'
import type { SandboxSettings } from './test-sandbox.js'

/**
 * A case's baseline is its runs without the skill (#551). Those runs never read the skill, so they depend only on what
 * a run of the case sees (its prompt, files, setup, and stubs), the evals' shared settings, the plugin the skill
 * is developed in without the skill, the harness and how a run is made, the model, and the judge. Each outcome case's
 * key hashes those; while it matches the key its expected entry records, a test reuses that entry's baseline counts
 * instead of running the baseline again. The run count is no part of it (#568): each run is valid at any count, so a
 * test with more runs than the entry records makes only the rest, and one with fewer reuses them all. How the runs are
 * graded, each criterion's checks, is hashed apart too (#565): when only that changed, the saved runs are graded again
 * instead of run again.
 */

/**
 * The plugin's skills other than the one under test, each by the name a Skill call gives it (its front matter's `name`,
 * or its folder's name) to its folder.
 */
function otherSkills(root: string, skill: string): Map<string, string> {
	const found = new Map<string, string>()
	for (const folder of pluginSkills(root).map((folder) => resolve(folder))) {
		if (folder === skill) continue
		const name = readSkill(folder)?.frontmatter?.name
		found.set(typeof name === 'string' && name.trim() ? name.trim() : basename(folder), folder)
	}
	return found
}

/**
 * Hashes the files under `folder` that a run can load, as `pluginWithoutSkillHash` counts them, each named by its path
 * from the plugin root. A folder in `listed` is hashed by its skill's name and description alone (#566).
 */
function hashLoaded(root: string, folder: string, hash: Hash, skip: Set<string>, listed: Map<string, string>): void {
	if (!existsSync(folder)) return
	for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
		const path = join(folder, entry.name)
		if (skip.has(path) || skippedFolders.has(entry.name)) continue
		if (entry.isDirectory()) {
			const name = listed.get(path)
			if (name !== undefined) {
				const front = readSkill(path)?.frontmatter
				hash.update(`\0${relative(root, path).split(sep).join('/')}/\0`)
				hash.update(JSON.stringify({ name: front?.name ?? name, description: front?.description ?? null }))
				continue
			}
			const unloaded = cacheFolders.has(entry.name) || (folder === root && rootFolders.has(entry.name))
			if (!unloaded) hashLoaded(root, path, hash, skip, listed)
		} else if (entry.isFile()) {
			const name = relative(root, path).split(sep).join('/')
			if (isResultFile(name) || isUnloadedFile(entry.name)) continue
			if (folder === root && rootDocuments.test(entry.name)) continue
			hash.update(`\0${name}\0`)
			hash.update(seenManifest(entry.name, readFileSync(path)))
		}
	}
}

/** The folders a hash of the plugin leaves out: the skill under test and every skill's eval folder, which no run's copy holds (#574). */
const skippedIn = (root: string, skill: string) => new Set([skill, ...evalFolders(root)])

/**
 * The hash of the plugin as a whole (#551, #562, #566), which the key of an entry recorded before its runs' opened
 * files were (#869) covers: its
 * manifests, its other components, and each other skill's name and description, which the harness lists to every run.
 * Another skill's body, references, scripts, and assets a run sees only by calling it or opening its files, so they
 * count only in the key of a case whose baseline did (`calledSkillHashes`). Left out are the skill under test, every skill's eval
 * folder, the plugin's source and tests, its build and lint configs, its lockfiles, its own README and CHANGELOG, a
 * `package.json`'s fields other than those Node reads, and a `plugin.json`'s version. Anything else counts, so a file
 * nothing names here voids the baseline rather than leaving one that may not hold. `none` when the skill is in no
 * plugin.
 */
export function pluginWithoutSkillHash(skillFolder: string): string {
	const found = findSkillPlugin(skillFolder)
	if (!found) return 'none'
	const root = resolve(found.root)
	const skill = resolve(skillFolder)
	const listed = new Map([...otherSkills(root, skill)].map(([name, folder]) => [folder, name]))
	const hash = createHash('sha256')
	hashLoaded(root, root, hash, skippedIn(root, skill), listed)
	return `sha256:${hash.digest('hex')}`
}

/** The skill a Skill call names, without the plugin prefix a harness puts on a plugin's skill (`notes:other`). */
const calledName = (call: string) => call.split(':').pop()?.trim() ?? call

/** Stands among a case's `calls` for every other skill of the plugin: which ones its baseline opened cannot be told (#830). */
const everySkill = '*'

/** Starts an entry of a case's `calls` that is a skill's folder from the plugin root, opened by path (#830), not a name called. */
const openedPrefix = './'

/** Whether the plugin the skill is developed in holds another skill, which a baseline run could have opened (#830). */
function hasOtherSkills(skillFolder: string): boolean {
	const found = findSkillPlugin(skillFolder)
	return !!found && otherSkills(resolve(found.root), resolve(skillFolder)).size > 0
}

/**
 * Whether one of the other skills `names` lists runs a command or includes a file as it loads, with no tool call to
 * record what that read (#869).
 */
function loadsUnseen(skillFolder: string, names: readonly string[]): boolean {
	const found = findSkillPlugin(skillFolder)
	if (!found) return false
	const skills = otherSkills(resolve(found.root), resolve(skillFolder))
	return names.some((name) => {
		const folder = skills.get(name)
		return !!folder && runsOnLoad(join(folder, 'SKILL.md'))
	})
}

/**
 * The hash of the whole folder of each of the plugin's other skills that `calls` names (#566), by name: what a run that
 * called it, or opened its files (#830), could see of it. A name the plugin holds no other skill of hashes as `none`, so
 * a skill added under it later changes the key. Empty when the skill is in no plugin.
 */
export function calledSkillHashes(skillFolder: string, calls: readonly string[]): Record<string, string> {
	const found = findSkillPlugin(skillFolder)
	if (!found || !calls.length) return {}
	const root = resolve(found.root)
	const skill = resolve(skillFolder)
	const skills = otherSkills(root, skill)
	const skip = skippedIn(root, skill)
	const hashes: Record<string, string> = {}
	const names = calls.flatMap((call) => {
		if (call === everySkill) return [...skills.keys()]
		if (!call.startsWith(openedPrefix)) return [calledName(call)]
		// The skill under test is in no baseline's copy, so its folder names no other skill.
		return [...skills].flatMap(([name, folder]) => (folder === resolve(root, call) ? [name] : []))
	})
	for (const name of [...new Set(names)].sort()) {
		const folder = skills.get(name)
		if (!folder) {
			hashes[name] = 'none'
			continue
		}
		const hash = createHash('sha256')
		hashLoaded(root, folder, hash, skip, new Map())
		hashes[name] = `sha256:${hash.digest('hex')}`
	}
	return hashes
}

export type BaselineContext = {
	/** The harness the runs drive. */
	harness: string
	/** The sandbox settings each run takes. */
	sandbox: SandboxSettings
	/** The skill's folder, to find the plugin it is developed in. */
	skillFolder: string
	/**
	 * The model ID each name passed to the harness stands for, as the harness says (#567): `sonnet` or `default` by
	 * the model it runs on. A name it leaves out, as a harness that reports no model does, keys by the name passed.
	 */
	models?: Record<string, string> | undefined
	/** The model each case's runs reported they ran on (#567), by case ID, which keys the case over `models`. */
	ranOn?: Record<string, string> | undefined
}

/**
 * The model a case's baseline key names (#567): the model ID its runs ran on, or the harness says its name stands for,
 * so a new model behind an alias or `default` changes the key; the name passed when the harness reports none.
 */
export function keyedModel(
	item: PlannedCase,
	plan: TestPlan,
	context: Pick<BaselineContext, 'models' | 'ranOn'>,
): string | null {
	const name = item.model ?? plan.model ?? null
	return context.ranOn?.[item.id] ?? (name !== null ? context.models?.[name] : undefined) ?? name
}

/** The parts of a baseline key (#562), in the order a report names them. */
export const baselineKeyParts = [
	'case',
	'settings',
	'timeout',
	'harness',
	'provider',
	'sandbox',
	'model',
	'judge',
	'plugin',
	'skills',
] as const

/** Each part of a case's baseline key, hashed (#562), so a key that no longer matches names the part that changed. */
export type BaselineParts = Partial<Record<(typeof baselineKeyParts)[number], string>>

/**
 * Each outcome case's baseline key, by case ID, the hash of each part of it, the hash of each other skill its
 * baseline called or opened the files of (#566, #830), which its `skills` part hashes, and the hash of each criterion's checks (#565), which the key
 * leaves out.
 */
export type BaselineKeys = {
	/** What each case's key covers of the plugin's own files (#869); a case left out is keyed on the plugin as a whole. */
	files?: Record<string, BaselineFileRecord>
	keys: Record<string, string>
	parts: Record<string, BaselineParts>
	/**
	 * Each key and its parts with the model named by the name passed, not the model ID (#567), for an entry recorded
	 * before entries recorded the model their runs ran on: its baseline is reused as it is. Left out when they are the same.
	 */
	named?: { keys: Record<string, string>; parts: Record<string, BaselineParts> }
	skills: Record<string, Record<string, string>>
	grading?: Record<string, Record<string, string>>
}

const keyOf = (parts: BaselineParts) => `sha256:${createHash('sha256').update(JSON.stringify(parts)).digest('hex')}`

/**
 * The key, and its parts, a case's entry is compared with (#567): the one that names the model ID its runs ran on, or,
 * for an entry recorded before entries recorded that ID, the one that names the model by the name passed, so its
 * baseline is reused as it is (Council decision O11 on cyber-agentkit#578).
 */
export function entryKey(
	id: string,
	keys: BaselineKeys,
	file: ExpectedFile | undefined,
): { key?: string; parts?: BaselineParts } {
	const entry = file?.entries[id]
	const legacy = keys.named && entry && !entry.actualModel
	const key = legacy ? keys.named?.keys[id] : keys.keys[id]
	const parts = legacy ? keys.named?.parts[id] : keys.parts[id]
	return { ...(key ? { key } : {}), ...(parts ? { parts } : {}) }
}

/**
 * How a case's runs are made: the provider's version, with the reply script's beside it for a case with a stub that runs
 * the script (#727). Any other case's value is the provider's version alone, as its recorded key holds it.
 */
function providerPart(item: PlannedCase): number | string {
	// Whether a stub runs the script rests on which keys it has, not on what its files hold, so none is read.
	const scripted = Object.values(item.stubs ?? {}).some((stub) => stubNeedsScript(stubReplies(stub, () => '')))
	return scripted ? `${promptfooProviderVersion}+stub-reply-${stubReplyScriptVersion}` : promptfooProviderVersion
}

const partHash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16)

/**
 * The `skills` part of a key in a plugin with other skills (#830). An entry recorded before a run's opened files were
 * holds the hash of the called skills alone, so its part never equals this one and it is never taken for one that does.
 */
const openedPart = (skills: Record<string, string>) => partHash({ opened: skills })

/**
 * Each outcome case's baseline key (#551), by case ID, with the hash of each of its parts (#562); a case whose
 * definition was not hashed gets none. `calls` lists, by case ID, the other skills its baseline runs called (#566) or
 * opened the files of (#830), as `baselineCalls` and `recordedCalls` give them, whose whole folders its key covers; a
 * case with an empty list covers only every skill's name and description. A case `calls` leaves out gets no key when
 * the plugin holds another skill, since a run could have opened it. `opened` lists, by case ID, the plugin's other
 * paths those runs opened (#869), as `baselineOpenedPaths` and `recordedOpenedPaths` give them: the key then covers
 * the files under them and those every run loads. A case `opened` leaves out is keyed on the plugin as a whole. The
 * key hashes the parts' hashes, so it holds exactly while every part does.
 */
export function baselineKeys(
	plan: TestPlan,
	inputs: InputHashes,
	context: BaselineContext,
	calls: Record<string, readonly string[]> = {},
	opened: Record<string, readonly string[]> = {},
): BaselineKeys {
	const files: Record<string, BaselineFileRecord> = {}
	const found = findSkillPlugin(context.skillFolder)
	const plugin = pluginWithoutSkillHash(context.skillFolder)
	const others = hasOtherSkills(context.skillFolder)
	const keys: Record<string, string> = {}
	const parts: Record<string, BaselineParts> = {}
	const named = { keys: {} as Record<string, string>, parts: {} as Record<string, BaselineParts> }
	const skills: Record<string, Record<string, string>> = {}
	const grading: Record<string, Record<string, string>> = {}
	for (const item of plan.cases) {
		const definition = inputs.cases[item.id]
		if (item.kind !== 'outcome' || !definition) continue
		const scope = inputs.scopeOf?.[item.id]
		grading[item.id] = gradingHashes(item)
		if (others && !calls[item.id]) continue
		const called = calledSkillHashes(context.skillFolder, calls[item.id] ?? [])
		if (Object.keys(called).length) skills[item.id] = called
		const paths = opened[item.id]
		if (paths && found) {
			const root = resolve(found.root)
			const skill = resolve(context.skillFolder)
			const unseen = loadsUnseen(context.skillFolder, Object.keys(called))
			files[item.id] = baselineFiles(root, skill, otherSkills(root, skill), unseen ? [...paths, everyFile] : paths)
		}
		const values: Record<(typeof baselineKeyParts)[number], unknown> = {
			// What a run of the case sees, not how it is graded (#565); a result hashed before that has only the whole definition.
			case: inputs.caseRuns?.[item.id] ?? definition,
			settings: (scope && inputs.inputs?.[scope]?.['evals/evals.yaml settings']) ?? null,
			timeout: plan.timeout,
			harness: context.harness,
			provider: providerPart(item),
			sandbox: context.sandbox,
			model: keyedModel(item, plan, context),
			judge: Object.keys(item.judged).length ? (plan.judge ?? null) : null,
			plugin: files[item.id]?.files ?? plugin,
			skills: called,
		}
		const hashed = Object.fromEntries(baselineKeyParts.map((part) => [part, partHash(values[part])])) as BaselineParts
		if (others) hashed.skills = openedPart(called)
		parts[item.id] = hashed
		keys[item.id] = keyOf(hashed)
		const byName = { ...hashed, model: partHash(item.model ?? plan.model ?? null) }
		named.parts[item.id] = byName
		named.keys[item.id] = keyOf(byName)
	}
	const differs = Object.keys(keys).some((id) => named.keys[id] !== keys[id])
	return {
		keys,
		parts,
		...(differs ? { named } : {}),
		skills,
		grading,
		...(Object.keys(files).length ? { files } : {}),
	}
}

/** The hash of each criterion's checks in a planned case (#565): those a run decides, and the judge's rubric. */
export function gradingHashes(item: PlannedCase): Record<string, string> {
	const ids = [...new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])].sort()
	return Object.fromEntries(
		ids.map((id) => [id, partHash({ checks: item.rubrics[id] ?? null, judge: item.judged[id] ?? null })]),
	)
}

/** Whether a criterion's checks can grade a saved reply again (#565): a judge alone decides it, as `skill rescore` grades. */
const gradedByJudgeAlone = (item: PlannedCase, id: string) => id in item.judged && !(id in item.rubrics)

/**
 * What a case whose baseline key matches does with its entry's baseline (#565): reuse it when every criterion's checks
 * are as recorded, grade its saved runs again when only `judge` checks changed, or run it again, with why, when a
 * changed criterion has a check that needs the run itself, such as a shell, `script`, or file check, or what a run does.
 */
function sameKeyBaseline(
	item: PlannedCase,
	key: string,
	keys: BaselineKeys | undefined,
	file: ExpectedFile | undefined,
): { reuse: ReusedBaseline } | { regrade: BaselineRegrade } | { rerun: string } | undefined {
	const entry = file?.entries[item.id]
	if (!entry || entry.hashes?.baseline !== key) return undefined
	if (entry.status === 'not-run' || entry.status === 'not-tested') return undefined
	const ids = [...new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])]
	if (!ids.length) return undefined
	const now = keys?.grading?.[item.id] ?? gradingHashes(item)
	const recorded = entry.hashes?.baselineGrading
	const kept: Record<string, { passed: number; ran: number }> = {}
	const changed: string[] = []
	const uncounted: string[] = []
	for (const id of ids) {
		const baseline = entry.criteria?.[id]?.baseline
		if (!baseline) uncounted.push(id)
		else if (!recorded || recorded[id] !== now[id]) changed.push(id)
		else kept[id] = { passed: baseline.passed, ran: baseline.ran }
	}
	const at = entry.baselineAt ?? entry.at
	// The runs the counts are over (#568); an entry recorded before they were holds as many as each count ran.
	const counts = Object.values(entry.criteria ?? {}).flatMap((criterion) =>
		criterion.baseline ? [criterion.baseline.ran] : [],
	)
	const runs = entry.baselineRuns ?? Math.max(0, ...counts)
	const cost = entry.cost?.baseline ? { cost: entry.cost.baseline } : {}
	const regrade = [...changed, ...uncounted]
	if (!regrade.length) {
		if (item.guard && !entry.baseline) return { rerun: 'its entry does not count every criterion the case tests' }
		return {
			reuse: {
				at,
				runs,
				criteria: kept,
				...(item.guard && entry.baseline ? { baseline: { ...entry.baseline } } : {}),
				...cost,
			},
		}
	}
	const why = [
		...(changed.length ? [`the checks of ${changed.join(', ')} changed`] : []),
		...(uncounted.length
			? [`${uncounted.join(', ')} ${uncounted.length === 1 ? 'has' : 'have'} no baseline count`]
			: []),
	].join(', and ')
	const needRun = regrade.filter((id) => !gradedByJudgeAlone(item, id))
	if (needRun.length)
		return {
			rerun: `${why}, and ${needRun.join(', ')} ${needRun.length === 1 ? 'has' : 'have'} a check other than \`judge\`, which needs the run itself, not its saved reply`,
		}
	if (!runs) return { rerun: `${why}, and its entry records no baseline run to grade again` }
	return { regrade: { at, runs, results: [...new Set([entry.at, at])], criteria: regrade, kept, ...cost, reason: why } }
}

/**
 * The other skills each case's recorded baseline called (#566) or opened the files of (#830), by case ID, as its
 * expected entry records them. An entry recorded before the opened ones were is left out: it cannot show there were none.
 */
export function recordedCalls(file: ExpectedFile | undefined): Record<string, string[]> {
	return Object.fromEntries(
		Object.entries(file?.entries ?? {}).flatMap(([id, entry]) => {
			const skills = entry.hashes?.baselineSkills ?? {}
			return entry.hashes?.baselineParts?.skills === openedPart(skills) ? [[id, Object.keys(skills)]] : []
		}),
	)
}

/**
 * The other skills each outcome case's baseline called (#566) or opened the files of (#830), by case ID, for
 * `baselineKeys`: those of its fresh runs, and, for a case that reused its baseline, those the entry it reused records.
 * Fresh runs that do not say what they opened count every skill. A reused entry that does not say is left out.
 */
export function baselineCalls(
	plan: TestPlan,
	ran: Pick<TestResult, 'baselineCalls' | 'baselineOpened'>,
	file: ExpectedFile | undefined,
): Record<string, readonly string[]> {
	const recorded = recordedCalls(file)
	const fresh = (id: string) => [
		...(ran.baselineCalls?.[id] ?? []),
		...(ran.baselineOpened?.[id]?.map((folder) => openedPrefix + folder) ?? [everySkill]),
	]
	return Object.fromEntries(
		plan.cases.flatMap((item): [string, readonly string[]][] => {
			if (item.kind !== 'outcome') return []
			if (!item.baselineFrom) return [[item.id, fresh(item.id)]]
			const reused = recorded[item.id]
			if (!reused) return []
			// The runs that topped the reused ones up (#568) count beside them.
			return [[item.id, baselineRunsLeft(plan, item) ? [...reused, ...fresh(item.id)] : reused]]
		}),
	)
}

/**
 * The paths each case's recorded baseline opened (#869), by case ID, for `baselineKeys`. An entry recorded before they
 * were is left out, so it is keyed on the plugin as a whole, as it was recorded.
 */
export function recordedOpenedPaths(file: ExpectedFile | undefined): Record<string, string[]> {
	return Object.fromEntries(
		Object.entries(file?.entries ?? {}).flatMap(([id, entry]) => {
			const { baselineOpened, baselineFiles: recorded, baselineParts } = entry.hashes ?? {}
			return baselineOpened && recorded && baselineParts?.plugin === partHash(recorded) ? [[id, baselineOpened]] : []
		}),
	)
}

/**
 * The paths each outcome case's baseline opened (#869), by case ID, as `baselineCalls` gives the skills: those of its
 * fresh runs, every file when they do not say, with those the entry it reused records. A reused entry that does not
 * say is left out.
 */
export function baselineOpenedPaths(
	plan: TestPlan,
	ran: Pick<TestResult, 'baselineOpenedFiles'>,
	file: ExpectedFile | undefined,
): Record<string, readonly string[]> {
	const recorded = recordedOpenedPaths(file)
	const fresh = (id: string) => ran.baselineOpenedFiles?.[id] ?? [everyFile]
	return Object.fromEntries(
		plan.cases.flatMap((item): [string, readonly string[]][] => {
			if (item.kind !== 'outcome') return []
			if (!item.baselineFrom) return [[item.id, fresh(item.id)]]
			const reused = recorded[item.id]
			if (!reused) return []
			const all = baselineRunsLeft(plan, item) ? [...reused, ...fresh(item.id)] : reused
			return [[item.id, [...new Set(all)].sort()]]
		}),
	)
}

/** The files that differ between two records, each named for a rerun's reason, the first few of many. */
function changedFiles(was: Record<string, string>, is: Record<string, string>): string[] {
	const names = [...new Set([...Object.keys(was), ...Object.keys(is)])].sort().filter((name) => was[name] !== is[name])
	const shown = names.slice(0, 3).map((name) => `file ${name}`)
	return names.length > shown.length ? [...shown, `${names.length - shown.length} more files`] : shown
}

/**
 * The parts of a key that changed, with `skills` named as each called or opened skill that changed (#566, #830), and
 * `plugin` as each file that did (#869) when both sides record files.
 */
function changedParts(
	before: BaselineParts,
	now: BaselineParts,
	was: Record<string, string>,
	is: Record<string, string>,
	files: { was?: Record<string, string> | undefined; is?: Record<string, string> | undefined },
) {
	return baselineKeyParts.flatMap((part) => {
		if (before[part] === now[part]) return []
		if (part === 'plugin' && files.was && files.is) {
			const names = changedFiles(files.was, files.is)
			return names.length ? names : [part]
		}
		if (part !== 'skills') return [part]
		const names = [...new Set([...Object.keys(was), ...Object.keys(is)])]
			.sort()
			.filter((name) => was[name] !== is[name])
		return names.length ? names.map((name) => `skill ${name}`) : [part]
	})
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
	const { key, parts: now } = entryKey(item.id, keys, file)
	const recorded = entry.hashes?.baseline
	if (!recorded) return 'its entry records no baseline key'
	if (!key)
		return keys.grading?.[item.id]
			? "its entry does not record which other skills' files its runs opened"
			: 'its definition was not hashed'
	if (recorded !== key) {
		const before = entry.hashes?.baselineParts
		if (!before || !now) return 'its entry records a key from before the key named its parts'
		const changed = changedParts(before, now, entry.hashes?.baselineSkills ?? {}, keys.skills[item.id] ?? {}, {
			was: entry.hashes?.baselineFiles,
			is: keys.files?.[item.id]?.files,
		})
		return changed.length ? `${changed.join(', ')} changed` : 'its key changed'
	}
	const decided = sameKeyBaseline(item, key, keys, file)
	return decided && 'rerun' in decided ? decided.rerun : undefined
}

/**
 * The baseline a case can reuse from its expected entry (#551): its key matches, it counts every criterion the case
 * tests, and each criterion's checks are as recorded (#565).
 */
export function reusableBaseline(
	item: PlannedCase,
	key: string | undefined,
	file: ExpectedFile | undefined,
	keys?: BaselineKeys,
): ReusedBaseline | undefined {
	if (!key) return undefined
	const decided = sameKeyBaseline(item, key, keys, file)
	return decided && 'reuse' in decided ? decided.reuse : undefined
}

/**
 * The plan with each outcome case whose expected entry holds a baseline it can reuse marked to reuse it (#551), each
 * whose saved baseline runs need only grading again marked to grade them (#565), and each whose entry holds one it
 * cannot use marked with the reason (#562).
 */
export function withReusedBaselines(plan: TestPlan, keys: BaselineKeys, file: ExpectedFile | undefined): TestPlan {
	if (plan.noBaseline) return plan
	let marked = false
	const cases = plan.cases.map((item) => {
		if (item.kind !== 'outcome') return item
		const { key } = entryKey(item.id, keys, file)
		const decided = key ? sameKeyBaseline(item, key, keys, file) : undefined
		if (decided && 'reuse' in decided) {
			marked = true
			return { ...item, baselineFrom: decided.reuse }
		}
		if (decided && 'regrade' in decided) {
			marked = true
			return { ...item, baselineRegrade: decided.regrade }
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

/** The cases of a plan whose saved baseline runs are graded again instead of run (#565), each with why. */
export function regradeBaselines(plan: TestPlan): { case: string; reason: string }[] {
	return plan.cases.flatMap((item) =>
		item.baselineRegrade ? [{ case: item.id, reason: item.baselineRegrade.reason }] : [],
	)
}

/** One line per reason a baseline is graded again (#565), naming the cases it holds for, as the estimate prints it. */
export function baselineRegradeLines(items: { case: string; reason: string }[]): string[] {
	const byReason = new Map<string, string[]>()
	for (const item of items) byReason.set(item.reason, [...(byReason.get(item.reason) ?? []), item.case])
	return [...byReason].map(
		([reason, cases]) =>
			`baseline regrade: ${cases.join(', ')} — ${reason}; the saved runs without the skill are graded again, with judge calls only`,
	)
}
