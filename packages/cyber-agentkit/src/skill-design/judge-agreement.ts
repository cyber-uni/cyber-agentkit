import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { judgeProvider } from './promptfoo-config.js'
import type { SkillTestHarness } from './skill-test-harness.js'
import type { TestPlan } from './test-plan.js'

/** The least share of labeled replies the judge may match before its verdicts are too weak to trust. */
export const minAgreement = 0.8
/** The fewest labeled replies a criterion needs before its agreement says much. */
export const minLabeled = 4

export type Verdict = 'pass' | 'fail'

/** One reply a person labeled for a criterion, in `evals/labels.yaml`. */
export type Label = { id: string; reply: string; label: Verdict; note?: string }

/** The labeled replies by criterion ID. */
export type LabelSet = Record<string, Label[]>

/** How often the judge matched the person's labels for one criterion. */
export type Agreement = {
	labeled: number
	agreed: number
	/** `agreed` over `labeled`, to two places. */
	rate: number
	/** The judge's verdict on each label that was graded, by label ID. */
	verdicts: Record<string, Verdict>
	/** Each label whose verdict differs from the person's. */
	disagreements: { label: string; person: Verdict; judge: Verdict }[]
	/** Labels the judge could not grade (an error), left out of the rate. */
	ungraded?: string[]
	/** What graded them: a hash of the rubric, and the judge that read it. */
	rubric: string
	judge: string
	/** Set when the rate is under `minAgreement`. */
	low?: true
	/** Set when fewer than `minLabeled` labels were graded. */
	few?: true
	/** Against the last result's labeled set: the labels whose verdict moved, and whether the rubric or judge did. */
	moved?: { labels: { label: string; from: Verdict; to: Verdict }[]; rubricChanged: boolean; judgeChanged: boolean }
}

export type AgreementSet = Record<string, Agreement>

/** Reads `evals/labels.yaml`: criterion ID to a list of `{ id?, reply, label: pass|fail, note? }`. Entries that are not one are dropped. */
export function readLabels(skillFolder: string): LabelSet {
	const path = join(skillFolder, 'evals', 'labels.yaml')
	if (!existsSync(path)) return {}
	let parsed: unknown
	try {
		parsed = parse(readFileSync(path, 'utf8'))
	} catch {
		return {}
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
	const set: LabelSet = {}
	for (const [criterion, list] of Object.entries(parsed)) {
		if (!Array.isArray(list)) continue
		const labels = list.flatMap((entry, index): Label[] => {
			const item = entry as Partial<Label> | null
			if (!item || typeof item.reply !== 'string' || (item.label !== 'pass' && item.label !== 'fail')) return []
			return [
				{
					id: typeof item.id === 'string' && item.id ? item.id : String(index + 1),
					reply: item.reply,
					label: item.label,
					...(typeof item.note === 'string' ? { note: item.note } : {}),
				},
			]
		})
		if (labels.length) set[criterion] = labels
	}
	return set
}

/** The rubric the judge grades a criterion with: the first `judge` check the planned cases hold for it, with how many differ. */
export function judgeRubrics(plan: TestPlan): Record<string, { rubric: string; others: number }> {
	const found: Record<string, string[]> = {}
	for (const item of plan.cases)
		for (const [id, rubric] of Object.entries(item.judged)) found[id] = [...(found[id] ?? []), rubric]
	return Object.fromEntries(
		Object.entries(found).map(([id, list]) => [id, { rubric: list[0] as string, others: new Set(list).size - 1 }]),
	)
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 12)

/** The promptfoo config that grades the labeled replies: each is echoed to the judge as the output and read against its criterion's rubric. */
export function labelsConfig(
	labels: LabelSet,
	rubrics: Record<string, { rubric: string }>,
	options: { harness: SkillTestHarness; judge: string; provider: string; timeout: number; skillName: string },
): Record<string, unknown> {
	const judge = judgeProvider(options, options.timeout)
	return {
		description: `skill test labels: ${options.skillName}`,
		prompts: ['{{reply}}'],
		providers: [{ id: 'echo', label: 'labels' }],
		evaluateOptions: { maxConcurrency: 4 },
		tests: Object.entries(labels).flatMap(([criterion, list]) => {
			const rubric = rubrics[criterion]?.rubric
			if (rubric === undefined) return []
			return list.map((label) => ({
				description: `${criterion}\u0000${label.id}`,
				vars: { reply: label.reply },
				assert: [{ type: 'llm-rubric', value: rubric, metric: criterion, provider: judge }],
			}))
		}),
	}
}

type LabelRow = {
	testCase?: { description?: string }
	success?: boolean
	error?: string | null
	gradingResult?: { pass?: boolean; componentResults?: { pass: boolean }[] }
}

/** The agreement per criterion from what promptfoo wrote for `labelsConfig`. */
export function readAgreement(
	output: unknown,
	labels: LabelSet,
	rubrics: Record<string, { rubric: string }>,
	judge: string,
): AgreementSet {
	const rows = ((output as { results?: { results?: LabelRow[] } } | undefined)?.results?.results ?? []) as LabelRow[]
	const judged = new Map<string, Verdict | undefined>()
	for (const row of rows) {
		const key = row.testCase?.description
		if (!key) continue
		const pass = row.gradingResult?.pass ?? row.gradingResult?.componentResults?.[0]?.pass ?? row.success
		judged.set(key, row.error || pass === undefined ? undefined : pass ? 'pass' : 'fail')
	}
	const set: AgreementSet = {}
	for (const [criterion, list] of Object.entries(labels)) {
		const rubric = rubrics[criterion]?.rubric
		if (rubric === undefined) continue
		const verdicts: Record<string, Verdict> = {}
		const ungraded: string[] = []
		const disagreements: Agreement['disagreements'] = []
		let agreed = 0
		for (const label of list) {
			const verdict = judged.get(`${criterion}\u0000${label.id}`)
			if (!verdict) {
				ungraded.push(label.id)
				continue
			}
			verdicts[label.id] = verdict
			if (verdict === label.label) agreed++
			else disagreements.push({ label: label.id, person: label.label, judge: verdict })
		}
		const labeled = Object.keys(verdicts).length
		if (!labeled) continue
		const rate = Math.round((agreed / labeled) * 100) / 100
		set[criterion] = {
			labeled,
			agreed,
			rate,
			verdicts,
			disagreements,
			...(ungraded.length ? { ungraded } : {}),
			rubric: hash(rubric),
			judge,
			...(rate < minAgreement ? { low: true as const } : {}),
			...(labeled < minLabeled ? { few: true as const } : {}),
		}
	}
	return set
}

/** Marks, in each criterion's agreement, how its verdicts moved on the labels both results graded; unchanged ones get no mark. */
export function withMovement(now: AgreementSet, before: AgreementSet | undefined): AgreementSet {
	if (!before) return now
	return Object.fromEntries(
		Object.entries(now).map(([criterion, item]) => {
			const old = before[criterion]
			if (!old) return [criterion, item]
			const labels = Object.entries(item.verdicts).flatMap(([label, to]) => {
				const from = old.verdicts[label]
				return from && from !== to ? [{ label, from, to }] : []
			})
			const rubricChanged = old.rubric !== item.rubric
			const judgeChanged = old.judge !== item.judge
			if (!labels.length && !rubricChanged && !judgeChanged) return [criterion, item]
			return [criterion, { ...item, moved: { labels, rubricChanged, judgeChanged } }]
		}),
	)
}

/** The lines `skill test` prints for each criterion's agreement: the rate, the warning when it is low, and what moved. */
export function agreementLines(set: AgreementSet): string[] {
	return Object.entries(set).flatMap(([criterion, item]) => {
		const lines = [
			`agreement ${criterion}: the judge matched a person on ${item.agreed} of ${item.labeled} labeled replies (${Math.round(item.rate * 100)}%)`,
		]
		if (item.low)
			lines.push(
				`warning: low-agreement: ${criterion}: the judge differs from the labels on ${item.disagreements.map((d) => `${d.label} (person ${d.person}, judge ${d.judge})`).join(', ')}; trust the pass rate of ${criterion} only after the rubric is fixed, since the rubric is the likelier fault, not the skill`,
			)
		else if (item.disagreements.length)
			lines.push(
				`disagrees ${criterion}: ${item.disagreements.map((d) => `${d.label} (person ${d.person}, judge ${d.judge})`).join(', ')}`,
			)
		if (item.few)
			lines.push(
				`warning: few-labels: ${criterion}: ${item.labeled} labeled ${item.labeled === 1 ? 'reply is' : 'replies are'} too few to trust the rate; label at least ${minLabeled}, with passes and fails both`,
			)
		if (item.ungraded)
			lines.push(`warning: ungraded-labels: ${criterion}: the judge returned no verdict on ${item.ungraded.join(', ')}`)
		const moved = item.moved
		if (moved) {
			const cause = [moved.rubricChanged ? 'the rubric changed' : '', moved.judgeChanged ? 'the judge changed' : '']
				.filter(Boolean)
				.join(' and ')
			lines.push(
				`moved ${criterion}: ${cause ? `${cause}; ` : ''}${
					moved.labels.length
						? `verdicts moved on ${moved.labels.map((m) => `${m.label} (${m.from} to ${m.to})`).join(', ')}`
						: 'no verdict moved on the labeled replies'
				}`,
			)
		}
		return lines
	})
}
