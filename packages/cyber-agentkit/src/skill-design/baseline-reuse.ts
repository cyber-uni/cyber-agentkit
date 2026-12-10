import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import type { ExpectedFile } from './expected-result.js'
import { promptfooProviderSource } from './promptfoo-provider-source.js'
import { findSkillPlugin } from './skill-plugin.js'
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

/**
 * The hash of the plugin the skill is developed in without the skill (#551): every file the baseline's copy of the
 * plugin holds but the eval results of its skills. `none` when the skill is in no plugin.
 */
export function pluginWithoutSkillHash(skillFolder: string): string {
	const found = findSkillPlugin(skillFolder)
	if (!found) return 'none'
	const root = resolve(found.root)
	const skill = resolve(skillFolder)
	const hash = createHash('sha256')
	const walk = (folder: string) => {
		if (!existsSync(folder)) return
		for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
			const path = join(folder, entry.name)
			if (path === skill || skippedFolders.has(entry.name)) continue
			if (entry.isDirectory()) walk(path)
			else if (entry.isFile()) {
				const name = relative(root, path).split(sep).join('/')
				if (isResultFile(name)) continue
				hash.update(`\0${name}\0`)
				hash.update(readFileSync(path))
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

/** Each outcome case's baseline key (#551), by case ID; a case whose definition was not hashed gets none. */
export function baselineKeys(plan: TestPlan, inputs: InputHashes, context: BaselineContext): Record<string, string> {
	const plugin = pluginWithoutSkillHash(context.skillFolder)
	const provider = createHash('sha256').update(promptfooProviderSource).digest('hex')
	const keys: Record<string, string> = {}
	for (const item of plan.cases) {
		const definition = inputs.cases[item.id]
		if (item.kind !== 'outcome' || !definition) continue
		const scope = inputs.scopeOf?.[item.id]
		const parts = {
			case: definition,
			settings: (scope && inputs.inputs?.[scope]?.['evals/evals.yaml settings']) ?? null,
			runs: plan.runs,
			timeout: plan.timeout,
			harness: context.harness,
			provider,
			sandbox: context.sandbox,
			model: item.model ?? plan.model ?? null,
			judge: Object.keys(item.judged).length ? (plan.judge ?? null) : null,
			plugin,
		}
		keys[item.id] = `sha256:${createHash('sha256').update(JSON.stringify(parts)).digest('hex')}`
	}
	return keys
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

/** The plan with each outcome case whose expected entry holds a baseline it can reuse marked to reuse it (#551). */
export function withReusedBaselines(
	plan: TestPlan,
	keys: Record<string, string>,
	file: ExpectedFile | undefined,
): TestPlan {
	if (plan.noBaseline) return plan
	let reused = false
	const cases = plan.cases.map((item) => {
		if (item.kind !== 'outcome') return item
		const baselineFrom = reusableBaseline(item, keys[item.id], file)
		if (!baselineFrom) return item
		reused = true
		return { ...item, baselineFrom }
	})
	return reused ? { ...plan, cases } : plan
}
