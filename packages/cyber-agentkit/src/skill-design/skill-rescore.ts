import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stringify } from 'yaml'
import { type RescoreItem, rescoreConfig } from './promptfoo-config.js'
import { promptfooProviderSource } from './promptfoo-provider-source.js'
import type { PromptfooRun } from './skill-test.js'
import type { SkillTestHarness } from './skill-test-harness.js'
import type { TestPlan } from './test-plan.js'
import type { Reply, Row } from './test-result.js'

/** A verdict that differs from the saved one: a run, a criterion, and what the judge says now. */
export type RescoreChange = {
	case: string
	arm: string
	run: number
	criterion: string
	saved: 'pass' | 'fail'
	now: 'pass' | 'fail'
	/** The judge's reason, kept for a run that now fails. */
	detail?: string
}

/** A saved verdict the judge could not grade again, with why. */
export type RescoreSkipped = { case: string; arm: string; run: number; criterion: string; reason: string }

/** What `skill rescore` found: the saved replies graded with the current rubrics and judge, and which verdicts moved. */
export type RescoreReport = {
	skill: string
	/** When the saved result was made. */
	of: string
	/** The saved result file the replies were read from, when the command names one. */
	result?: string
	/** The model that graded again. */
	judge: string
	/** How many verdicts were graded again, how many came out as saved, and the ones that did not. */
	graded: number
	unchanged: number
	changed: RescoreChange[]
	skipped: RescoreSkipped[]
}

const keyOf = (reply: Pick<Reply, 'case' | 'arm' | 'run'>) => `${reply.case}|${reply.arm}|${reply.run}`

/**
 * The saved replies to grade again: those of an outcome case that finished, for each criterion the case's checks decide
 * with a judge alone. A criterion with a shell or script check too has a verdict that mixes in what the run did, which
 * the reply cannot show, so it is left as saved. A criterion the saved run did not decide has nothing to compare with.
 */
export function rescoreItems(plan: TestPlan, replies: Reply[]): RescoreItem[] {
	const items: RescoreItem[] = []
	for (const reply of replies) {
		if (reply.outcome !== 'pass' && reply.outcome !== 'fail') continue
		const planned = plan.cases.find((item) => item.id === reply.case)
		if (!planned) continue
		const judged = Object.fromEntries(
			Object.entries(planned.judged).filter(([id]) => !(id in planned.rubrics) && reply.criteria?.[id] !== undefined),
		)
		if (Object.keys(judged).length) items.push({ key: keyOf(reply), reply: reply.reply, judged })
	}
	return items
}

/** Compares what the judge said now with the replies' saved verdicts. */
export function readRescore(
	rows: Row[],
	replies: Reply[],
	meta: Pick<RescoreReport, 'skill' | 'of' | 'judge'>,
	items: RescoreItem[],
): RescoreReport {
	const byKey = new Map(replies.map((reply) => [keyOf(reply), reply]))
	const report: RescoreReport = { ...meta, graded: 0, unchanged: 0, changed: [], skipped: [] }
	for (const item of items) {
		const reply = byKey.get(item.key) as Reply
		const row = rows.find((candidate) => candidate.testCase?.description === item.key)
		for (const id of Object.keys(item.judged)) {
			const at = { case: reply.case, arm: reply.arm, run: reply.run, criterion: id }
			const verdict = gradedVerdict(row, id)
			if ('error' in verdict) {
				report.skipped.push({ ...at, reason: verdict.error })
				continue
			}
			const now = verdict.pass ? 'pass' : 'fail'
			const saved = (reply.criteria as NonNullable<Reply['criteria']>)[id]?.pass ? 'pass' : 'fail'
			report.graded++
			if (now === saved) report.unchanged++
			else report.changed.push({ ...at, saved, now, ...(verdict.detail ? { detail: verdict.detail } : {}) })
		}
	}
	return report
}

/**
 * Grades saved replies with the given `judge` rubrics through promptfoo's `echo` provider, so no skill runs, and
 * answers promptfoo's rows, each described by its item's key.
 */
export async function gradeReplies(
	items: RescoreItem[],
	options: { judge: string; harness: SkillTestHarness; timeout: number; run: PromptfooRun },
): Promise<Row[] | { problem: string }> {
	const folder = mkdtempSync(join(tmpdir(), 'skill-rescore-'))
	try {
		writeFileSync(join(folder, 'provider.mjs'), promptfooProviderSource)
		const config = rescoreConfig(items, {
			harness: options.harness,
			judge: options.judge,
			provider: './provider.mjs',
			timeout: options.timeout,
		})
		writeFileSync(join(folder, 'promptfooconfig.yaml'), stringify(config))
		const ran = await options.run(folder, 'promptfooconfig.yaml', 'output.json')
		if ('problem' in ran) return { problem: `promptfoo did not run: ${ran.problem}` }
		return ((ran.output as { results?: { results?: Row[] } })?.results?.results ?? []) as Row[]
	} finally {
		rmSync(folder, { recursive: true, force: true })
	}
}

/** What the judge said of one criterion in a graded row: its verdict, or why it gave none. */
export function gradedVerdict(
	row: Row | undefined,
	id: string,
): { pass: boolean; detail?: string } | { error: string } {
	const parts = row?.gradingResult?.componentResults?.filter((part) => part.assertion?.metric === id) ?? []
	if (!row || row.response?.error || !parts.length)
		return { error: row?.response?.error ?? row?.error ?? 'the judge gave no verdict' }
	const pass = parts.every((part) => part.pass)
	const detail = parts.find((part) => !part.pass)?.reason
	return { pass, ...(detail ? { detail } : {}) }
}

/**
 * Grades a saved result's replies again with the current rubrics and `judge`, through promptfoo's `echo` provider so no
 * skill runs, and says which verdicts changed. It writes no result and no expected entry.
 */
export async function runRescore(options: {
	plan: TestPlan
	replies: Reply[]
	skill: string
	of: string
	judge: string
	harness: SkillTestHarness
	run: PromptfooRun
}): Promise<RescoreReport | { problem: string }> {
	const items = rescoreItems(options.plan, options.replies)
	const meta = { skill: options.skill, of: options.of, judge: options.judge }
	if (!items.length) return readRescore([], options.replies, meta, [])
	const rows = await gradeReplies(items, { ...options, timeout: options.plan.timeout })
	if ('problem' in rows) return rows
	return readRescore(rows, options.replies, meta, items)
}

/** The text of a rescore report. */
export function rescoreText(report: RescoreReport): string {
	const from = report.result ? `${report.result} (${report.of})` : `the test at ${report.of}`
	const lines = [
		`${report.skill}: graded ${report.graded} saved verdicts of ${from} again with the current rubrics, judge ${report.judge}; ${report.changed.length} changed, ${report.unchanged} as saved`,
	]
	for (const item of report.changed)
		lines.push(
			`changed: ${item.case} ${item.arm} run ${item.run}, ${item.criterion}: ${item.saved} → ${item.now}${item.detail ? ` (${item.detail})` : ''}`,
		)
	for (const item of report.skipped)
		lines.push(`not graded: ${item.case} ${item.arm} run ${item.run}, ${item.criterion}: ${item.reason}`)
	lines.push('nothing was run or saved; run `skill test` to record a new result')
	return `${lines.join('\n')}\n`
}
