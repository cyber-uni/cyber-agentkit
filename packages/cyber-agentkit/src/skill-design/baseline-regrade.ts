import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { RescoreItem } from './promptfoo-config.js'
import { gradedVerdict, gradeReplies } from './skill-rescore.js'
import type { PromptfooRun } from './skill-test.js'
import type { SkillTestHarness } from './skill-test-harness.js'
import type { PlannedCase, TestPlan } from './test-plan.js'
import type { Reply } from './test-result.js'

/**
 * When only how a case's baseline runs are graded changed (#565), `skill test` grades the runs' saved replies again
 * with the current `judge` checks, as `skill rescore` does, instead of running them again. A case whose saved runs
 * cannot be graded, because their replies are gone or the judge gave no verdict, runs its baseline again, and says why.
 */

/** The file name of the replies of the result saved at `at`, as `saveResult` names it. */
const repliesFile = (at: string) => `${at.replace(/[:]/g, '-')}.replies.json`

/**
 * The finished baseline runs of a case, gathered from the replies of each result of `results` in turn until `runs` are
 * found: a baseline topped up with more runs (#568) keeps its first runs in one result and those it added in a later one.
 */
function savedBaselineReplies(folder: string, id: string, results: string[], runs: number): Reply[] {
	const found: Reply[] = []
	for (const at of results) {
		if (found.length >= runs) break
		const path = join(folder, repliesFile(at))
		if (!existsSync(path)) continue
		try {
			found.push(
				...(JSON.parse(readFileSync(path, 'utf8')) as Reply[]).filter(
					(reply) =>
						reply.case === id && reply.arm === 'baseline' && (reply.outcome === 'pass' || reply.outcome === 'fail'),
				),
			)
		} catch {}
	}
	return found.slice(0, runs)
}

/**
 * The replies a result keeps (#565): the run's own, then each baseline reply graded again, numbered after the baseline
 * runs the test made for its case, so no two baseline replies of a case share a run number.
 */
export function withRegradedReplies(replies: Reply[], regraded: Reply[]): Reply[] {
	if (!regraded.length) return replies
	const last = new Map<string, number>()
	for (const reply of replies)
		if (reply.arm === 'baseline') last.set(reply.case, Math.max(last.get(reply.case) ?? 0, reply.run))
	return [
		...replies,
		...regraded.map((reply) => {
			const run = (last.get(reply.case) ?? 0) + 1
			last.set(reply.case, run)
			return { ...reply, run }
		}),
	]
}

/** Saved runs from two results can share a run number, so each is graded under its place in the list. */
const keyOf = (id: string, index: number) => `${id}|baseline|${index + 1}`

export type BaselineRegradeOutcome = {
	/** The plan with each case graded again reusing its baseline, and each that could not be running it again. */
	plan: TestPlan
	/** The baseline replies graded again, with their verdicts now, for the new result to keep beside its own. */
	replies: Reply[]
}

/**
 * Grades the saved baseline runs of each case the plan marks to grade again (#565) with the current `judge` checks of
 * the criteria that changed, and keeps every other criterion's recorded count. `folder` is the skill's results folder.
 */
export async function regradePlanBaselines(options: {
	plan: TestPlan
	folder: string
	judge: string | undefined
	harness: SkillTestHarness
	run: PromptfooRun
}): Promise<BaselineRegradeOutcome> {
	const { plan } = options
	const marked = plan.cases.filter((item) => item.baselineRegrade)
	if (!marked.length) return { plan, replies: [] }
	const saved = new Map(
		marked.map((item) => [
			item.id,
			savedBaselineReplies(
				options.folder,
				item.id,
				item.baselineRegrade?.results ?? [],
				item.baselineRegrade?.runs ?? 0,
			),
		]),
	)
	const items: RescoreItem[] = marked.flatMap((item) => {
		const criteria = item.baselineRegrade?.criteria ?? []
		const judged = Object.fromEntries(criteria.map((id) => [id, item.judged[id] as string]))
		return (saved.get(item.id) ?? []).map((reply, index) => ({
			key: keyOf(item.id, index),
			reply: reply.reply,
			judged,
		}))
	})
	const rows =
		items.length && options.judge
			? await gradeReplies(items, {
					judge: options.judge,
					harness: options.harness,
					timeout: plan.timeout,
					run: options.run,
				})
			: []
	const replies: Reply[] = []
	const rerun = (item: PlannedCase, why: string): PlannedCase => {
		const { baselineRegrade, ...rest } = item
		return { ...rest, baselineRerun: `${baselineRegrade?.reason}, but ${why}` }
	}
	const cases = plan.cases.map((item): PlannedCase => {
		const regrade = item.baselineRegrade
		if (!regrade) return item
		const runs = saved.get(item.id) ?? []
		if (!runs.length) return rerun(item, 'its saved runs without the skill are not here to grade again')
		if (runs.length < regrade.runs)
			return rerun(
				item,
				`only ${runs.length} of its ${regrade.runs} saved runs without the skill are here to grade again`,
			)
		if (!options.judge) return rerun(item, 'no judge was named to grade its saved runs again')
		if ('problem' in rows) return rerun(item, `grading its saved runs again failed: ${rows.problem}`)
		const now: Reply[] = []
		for (const [index, reply] of runs.entries()) {
			const row = rows.find((candidate) => candidate.testCase?.description === keyOf(item.id, index))
			const criteria = { ...reply.criteria }
			for (const id of regrade.criteria) {
				const verdict = gradedVerdict(row, id)
				if ('error' in verdict) return rerun(item, `the judge could not grade run ${reply.run} again: ${verdict.error}`)
				criteria[id] = verdict
			}
			now.push({ ...reply, criteria })
		}
		const ids = [...new Set([...Object.keys(item.rubrics), ...Object.keys(item.judged)])]
		// A guard's own count is the runs in which every criterion it tests passed, so each run needs every verdict.
		if (item.guard && now.some((reply) => ids.some((id) => !reply.criteria?.[id])))
			return rerun(item, 'its saved runs do not hold a verdict of every criterion the guard counts')
		const counts = Object.fromEntries(
			regrade.criteria.map((id) => [
				id,
				{ passed: now.filter((reply) => reply.criteria?.[id]?.pass).length, ran: now.length },
			]),
		)
		const allPassed = (reply: Reply) => ids.every((id) => reply.criteria?.[id]?.pass)
		replies.push(
			...now.map((reply) => ({ ...reply, outcome: allPassed(reply) ? ('pass' as const) : ('fail' as const) })),
		)
		const { baselineRegrade: _regrade, ...rest } = item
		return {
			...rest,
			baselineFrom: {
				at: regrade.at,
				runs: now.length,
				criteria: { ...regrade.kept, ...counts },
				...(item.guard ? { baseline: { passed: now.filter(allPassed).length, ran: now.length } } : {}),
				...(regrade.cost ? { cost: regrade.cost } : {}),
				regraded: { criteria: regrade.criteria },
			},
		}
	})
	return { plan: { ...plan, cases }, replies }
}
