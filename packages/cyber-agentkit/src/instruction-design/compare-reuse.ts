import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { caseDefinitionHash } from '../skill-design/input-hashes.js'
import { changedRunParts, type RunContext, type RunParts, runParts } from '../skill-design/run-reuse.js'
import { isSavedResultName } from '../skill-design/skill-test.js'
import type { ReusedRuns, TestPlan } from '../skill-design/test-plan.js'
import type { InstructionCasesFile } from './instruction-cases.js'
import type { ArmLabel, CompareResult } from './instruction-compare.js'
import { textHash, type Wording } from './wording.js'

/**
 * A comparison asked for more runs keeps each case's saved runs and makes only the rest (#923), for both wordings or
 * neither: runs are never added to one alone. A saved record stands for a wording only while its parts are the same, so
 * an edit to either wording runs both afresh.
 */

/** One wording's runs of one case, as a saved comparison keeps them: what they rest on, and their counts. */
export type ArmRecord = { record: RunParts } & Omit<ReusedRuns, 'at'>

/** Each case's runs in both wordings, by case ID. */
export type CaseRecords = Record<string, Record<ArmLabel, ArmRecord>>

export type CompareReuse = {
	/** By case ID, the saved runs each wording keeps. */
	kept: Record<string, Record<ArmLabel, ReusedRuns>>
	/** The cases asked for more runs than they have saved that run them all again, each with why. */
	rerun: { case: string; reason: string }[]
}

/** Each planned case's parts for each wording, by case ID. */
export function compareRecords(
	plan: TestPlan,
	read: { cases: InstructionCasesFile; path: string },
	wordings: Record<ArmLabel, Wording>,
	context: RunContext & { model: string },
): Record<string, Record<ArmLabel, RunParts>> {
	const criteria = Object.keys(read.cases.criteria)
	return Object.fromEntries(
		plan.cases.flatMap((item): [string, Record<ArmLabel, RunParts>][] => {
			const raw = read.cases.outcome?.find((entry) => entry.id === item.id)
			if (!raw) return []
			const definition = caseDefinitionHash(raw, dirname(read.path), read.cases.rubrics ?? {}, criteria)
			const parts = (label: ArmLabel) =>
				runParts({ ...plan, model: context.model }, item, context, {
					case: definition,
					skill: textHash(wordings[label].text),
				})
			return [[item.id, { A: parts('A'), B: parts('B') }]]
		}),
	)
}

/** Every comparison saved in a results folder, the newest first. */
export function savedComparisons(folder: string): CompareResult[] {
	let names: string[]
	try {
		names = readdirSync(folder)
	} catch {
		return []
	}
	return names
		.filter(isSavedResultName)
		.flatMap((name): CompareResult[] => {
			try {
				const result = JSON.parse(readFileSync(join(folder, name), 'utf8')) as CompareResult
				return typeof result?.at === 'string' ? [result] : []
			} catch {
				return []
			}
		})
		.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
}

const same = (a: RunParts, b: RunParts) => !changedRunParts(a, b).length

/** The saved record's arm that stands for each wording now, the two distinct, whichever order they were named in. */
function matched(
	saved: Record<ArmLabel, ArmRecord>,
	now: Record<ArmLabel, RunParts>,
): Record<ArmLabel, ArmRecord> | undefined {
	for (const [a, b] of [
		['A', 'B'],
		['B', 'A'],
	] as const)
		if (saved[a] && saved[b] && same(saved[a].record, now.A) && same(saved[b].record, now.B))
			return { A: saved[a], B: saved[b] }
	return undefined
}

/**
 * The runs each case keeps: those of the newest saved comparison that matches both wordings, when the plan asks for more
 * runs than it planned. A case that asks for more and matches none says why.
 */
export function compareReuse(
	plan: TestPlan,
	records: Record<string, Record<ArmLabel, RunParts>>,
	saved: CompareResult[],
): CompareReuse {
	const kept: CompareReuse['kept'] = {}
	const rerun: CompareReuse['rerun'] = []
	for (const item of plan.cases) {
		const now = records[item.id]
		if (!now) continue
		const holding = saved.filter((result) => result.caseRecords?.[item.id])
		const match = holding.find((result) => matched(result.caseRecords?.[item.id] as CaseRecords[string], now))
		if (match) {
			if (match.runs >= plan.runs) continue
			const arms = matched(match.caseRecords?.[item.id] as CaseRecords[string], now) as CaseRecords[string]
			if (arms.A.runs >= plan.runs || arms.B.runs >= plan.runs) continue
			const reused = ({ record: _record, ...counts }: ArmRecord): ReusedRuns => ({ ...counts, at: match.at })
			kept[item.id] = { A: reused(arms.A), B: reused(arms.B) }
			continue
		}
		const latest = saved[0]
		if (!latest || latest.runs >= plan.runs) continue
		const was = holding[0]?.caseRecords?.[item.id]
		const changed = was
			? [...new Set([...changedRunParts(was.A.record, now.A), ...changedRunParts(was.B.record, now.B)])]
			: []
		rerun.push({
			case: item.id,
			reason: changed.length
				? `${changed.map((part) => (part === 'skill' ? 'wording' : part)).join(', ')} changed`
				: 'the saved comparison records nothing to compare with',
		})
	}
	return { kept, rerun }
}

/** The runs a comparison makes: each case's, in each wording, less those it keeps. */
export function compareRuns(plan: TestPlan, kept: CompareReuse['kept'] = {}): number {
	return plan.cases.reduce(
		(sum, item) => sum + 2 * plan.runs - (kept[item.id]?.A.runs ?? 0) - (kept[item.id]?.B.runs ?? 0),
		0,
	)
}

/** The plan as one wording's arm reads it: each case with the runs that wording keeps. */
export function armPlan(plan: TestPlan, kept: CompareReuse['kept'], label: ArmLabel): TestPlan {
	return {
		...plan,
		cases: plan.cases.map((item) => {
			const reused = kept[item.id]?.[label]
			return reused ? { ...item, reused } : item
		}),
	}
}
