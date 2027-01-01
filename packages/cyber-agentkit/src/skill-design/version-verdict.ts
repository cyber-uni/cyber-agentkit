/**
 * Whether one version of a skill did better than another, taking chance into account (#906). A single case at 3 runs
 * can never show a change, so the decision is made over cases: an exact two-sided sign test over those where the two
 * versions disagree. The functions take the cases to decide over, so a verdict on some of a suite's cases, such as held-out
 * ones, is a call with those cases.
 */

export type Count = { passed: number; ran: number }

/** One case both versions ran on the same model: its rate in the version compared with, and in the version under test. */
export type ComparedCase = { case: string; model: string; from: Count; to: Count }

export type Verdict = 'improved' | 'worsened' | 'inconclusive'

export type VersionVerdict = {
	/** The model every case of the verdict ran on. */
	model: string
	verdict: Verdict
	/** How many cases both versions ran. */
	compared: number
	/** The cases whose pass rate rose, and those whose pass rate fell. */
	better: string[]
	worse: string[]
	/** The two-sided p of the sign test; left out when too few cases disagree for a verdict. */
	p?: number
	/** Set when fewer cases disagree than any verdict needs: how many it needs. */
	needs?: number
}

/** A comparison of two versions: the cases counted, why others were not, and the verdict for each model. */
export type VersionComparison = {
	/**
	 * Set when both versions ran in this session, their runs mixed (#907): what the other version is. Without it the
	 * comparison is with the result saved earlier.
	 */
	against?: string
	cases: ComparedCase[]
	leftOut?: { case: string; reason: string }[]
	verdicts: VersionVerdict[]
}

/** A p below this is a verdict (#906). */
export const verdictLevel = 0.05

/** The fewest disagreeing cases a verdict can rest on: 5 that all agree still have a p of 0.0625 (#906). */
export const verdictNeeds = 6

/** How a case's rate moved: 1 up, -1 down, 0 the same, over any two run counts. */
export function direction({ from, to }: { from: Count; to: Count }): -1 | 0 | 1 {
	return Math.sign(to.passed * from.ran - from.passed * to.ran) as -1 | 0 | 1
}

/** `n` choose `k`. */
function choose(n: number, k: number): number {
	let value = 1
	for (let i = 1; i <= k; i++) value = (value * (n - k + i)) / i
	return value
}

/** The exact two-sided p of a sign test: how often chance alone splits `better + worse` cases at least this unevenly. */
export function signTest(better: number, worse: number): number {
	const n = better + worse
	let tail = 0
	for (let k = 0; k <= Math.min(better, worse); k++) tail += choose(n, k) / 2 ** n
	return Math.min(1, 2 * tail)
}

/** The exact two-sided p (Fisher) that two counts come from one pass rate: what one case's own runs can show. */
export function rateTest(a: Count, b: Count): number {
	const passed = a.passed + b.passed
	const all = choose(a.ran + b.ran, passed)
	const chance = (k: number) => (choose(a.ran, k) * choose(b.ran, passed - k)) / all
	const seen = chance(a.passed)
	let p = 0
	for (let k = Math.max(0, passed - b.ran); k <= Math.min(a.ran, passed); k++)
		if (chance(k) <= seen * (1 + 1e-9)) p += chance(k)
	return Math.min(1, p)
}

/** The verdict on `cases`, one for each model they ran on: cases of different models are never counted together. */
export function versionVerdicts(cases: readonly ComparedCase[]): VersionVerdict[] {
	return [...new Set(cases.map((item) => item.model))].map((model) => {
		const mine = cases.filter((item) => item.model === model)
		const moved = (way: 1 | -1) => mine.filter((item) => direction(item) === way).map((item) => item.case)
		const better = moved(1)
		const worse = moved(-1)
		const base = { model, compared: mine.length, better, worse }
		if (better.length + worse.length < verdictNeeds) return { ...base, verdict: 'inconclusive', needs: verdictNeeds }
		const p = signTest(better.length, worse.length)
		const verdict = p >= verdictLevel ? 'inconclusive' : better.length > worse.length ? 'improved' : 'worsened'
		return { ...base, verdict, p: Number(p.toPrecision(3)) }
	})
}

/**
 * The report's lines on a comparison: each model's verdict and why, the rates of each case that differs when both versions
 * ran in this session, and the cases no verdict counts.
 */
export function verdictLines(comparison: VersionComparison, against: string): string[] {
	const cases = (count: number) => `${count} ${count === 1 ? 'case' : 'cases'}`
	const lines = comparison.verdicts.map((item) => {
		const split = `${item.better.length} better, ${item.worse.length} worse, of ${cases(item.compared)} compared`
		const why =
			item.needs === undefined
				? `${split}; two-sided sign test, p = ${item.p}`
				: item.compared < item.needs
					? `${split}; a verdict needs at least ${item.needs} cases that differ, so this few cases cannot show a change`
					: `${split}; too few differ: a verdict needs at least ${item.needs}`
		return `verdict against ${against}, on ${item.model}: ${item.verdict} (${why})`
	})
	if (comparison.against)
		for (const item of comparison.cases)
			if (direction(item))
				lines.push(
					`${direction(item) > 0 ? 'better' : 'worse'}: ${item.case} — ${item.to.passed} of ${item.to.ran}, was ${item.from.passed} of ${item.from.ran}`,
				)
	const reasons = new Map<string, string[]>()
	for (const item of comparison.leftOut ?? [])
		reasons.set(item.reason, [...(reasons.get(item.reason) ?? []), item.case])
	for (const [reason, ids] of reasons) lines.push(`in no verdict against ${against}: ${ids.join(', ')} — ${reason}`)
	return lines
}
