/**
 * The rounds a skill test runs in (#793): a few related cases at a time, so a failure stops the test before the rest is
 * paid for. A round holds at most `roundSize` cases of one scope and one category; only the probe round mixes scopes.
 */
import { categoryOf } from './test-phases.js'
import type { PlannedCase } from './test-plan.js'

/** The most cases one round holds, and the most scopes the probe round samples. */
export const roundSize = 4

/** The input name under which a part records the text of `SKILL.md` every part shares (`input-hashes.ts`). */
const sharedTextInput = 'SKILL.md shared text'
/** The input names under which the root scope records its text, which holds the shared text. */
const rootTextInputs: ReadonlySet<string> = new Set(['SKILL.md root text', 'SKILL.md body'])

/** Why a round comes where it does: its cases failed last time, it probes shared text, or it is one of the rest. */
export type RoundKind = 'failed-last' | 'probe' | 'scope'

export type TestRound = {
	kind: RoundKind
	cases: string[]
	/** The scope its cases share; left out for a probe round. */
	scope?: string
}

/**
 * Splits planned cases, already in run order (`orderCases`), into rounds (R241 to R243): the cases that failed in the
 * last result, then one probe round when scopes share a changed input, then the rest. Within each part, cases keep their
 * weight order and are grouped by scope, then category. `fits` says whether a list of cases stays under a batch's
 * ceiling, so a round never outgrows a batch.
 */
export function planRounds(
	cases: PlannedCase[],
	options: {
		scopeOf: (id: string) => string
		weightOf: (item: PlannedCase) => number
		failedLast?: ReadonlySet<string>
		/** The scopes whose cases went stale through an input they share (`sharedChangedScopes`). */
		probeScopes?: ReadonlySet<string>
		fits?: (cases: PlannedCase[]) => boolean
	},
): TestRound[] {
	const { scopeOf, weightOf, fits = () => true } = options
	const cut = (items: PlannedCase[], kind: RoundKind, scope?: string): TestRound[] => {
		const rounds: PlannedCase[][] = []
		for (const item of items) {
			const current = rounds.at(-1)
			if (current && current.length < roundSize && fits([...current, item])) current.push(item)
			else rounds.push([item])
		}
		return rounds.map((round) => ({
			kind,
			cases: round.map((item) => item.id),
			...(scope === undefined ? {} : { scope }),
		}))
	}
	const grouped = (items: PlannedCase[], kind: RoundKind): TestRound[] => {
		const groups = new Map<string, PlannedCase[]>()
		const weights = [...new Set(items.map(weightOf))].sort((a, b) => b - a)
		for (const weight of weights) {
			const level = items.filter((item) => weightOf(item) === weight)
			for (const scope of new Set(level.map((item) => scopeOf(item.id))))
				for (const item of level.filter((entry) => scopeOf(entry.id) === scope)) {
					const key = JSON.stringify([weight, scope, categoryOf(item)])
					groups.set(key, [...(groups.get(key) ?? []), item])
				}
		}
		return [...groups.values()].flatMap((group) => cut(group, kind, scopeOf((group[0] as PlannedCase).id)))
	}
	const failed = cases.filter((item) => options.failedLast?.has(item.id))
	let rest = cases.filter((item) => !failed.includes(item))
	const probe: PlannedCase[] = []
	for (const item of rest) {
		const scope = scopeOf(item.id)
		if (probe.length === roundSize) break
		if (!options.probeScopes?.has(scope) || probe.some((taken) => scopeOf(taken.id) === scope)) continue
		probe.push(item)
	}
	// One scope is no probe of text that several share.
	const probes = probe.length > 1 ? cut(probe, 'probe') : []
	if (probes.length) rest = rest.filter((item) => !probe.includes(item))
	return [...grouped(failed, 'failed-last'), ...probes, ...grouped(rest, 'scope')]
}

/**
 * The rounds a resume takes up (R163): those of the stopped test that still have runs left, in their order, each cut to
 * its cases with runs left. The first is the rest of the round the usage limit cut off.
 */
export function roundsLeft(rounds: string[][], left: { case: string }[]): string[][] {
	const cases = new Set(left.map((item) => item.case))
	return rounds.map((round) => round.filter((id) => cases.has(id))).filter((round) => round.length)
}

/** The scopes with stale cases that a changed input shared with another such scope made stale (R243). */
export function sharedChangedScopes(scopes: { scope: string; inputsChanged?: string[] }[]): Set<string> {
	const holders = new Map<string, Set<string>>()
	const hold = (input: string, scope: string) => holders.set(input, (holders.get(input) ?? new Set()).add(scope))
	for (const item of scopes) for (const input of item.inputsChanged ?? []) hold(input, item.scope)
	// The root scope reads the parts' shared text too, inside an input with a name of its own.
	if (holders.has(sharedTextInput))
		for (const item of scopes)
			if (item.inputsChanged?.some((input) => rootTextInputs.has(input))) hold(sharedTextInput, item.scope)
	return new Set([...holders.values()].filter((held) => held.size > 1).flatMap((held) => [...held]))
}

/** How a test's rounds went: how many ran, out of how many, and what was left when it stopped early (R246). */
export type RoundsRun = {
	ran: number
	of: number
	/** The cases with an unmarked failure. */
	failed?: string[]
	/** The cases of the rounds a failure or a problem kept from running: they have no result. */
	notReached?: string[]
	/** What broke a later round before it could run, when that, not a failed case, stopped the test. */
	problem?: string
}

/**
 * Runs rounds one after another (R241, R244): each starts when the one before has ended, and none starts after a round
 * with a failed case unless `keepGoing`. `run` answers what the round's end means for the ones after it.
 */
export async function runRounds(
	rounds: string[][],
	run: (cases: string[], number: number) => Promise<{ failed: string[]; stop?: boolean }>,
	keepGoing = false,
): Promise<{ ran: number; failed: string[] }> {
	const failed: string[] = []
	let ran = 0
	for (const cases of rounds) {
		ran++
		const ended = await run(cases, ran)
		failed.push(...ended.failed)
		if (ended.stop || (ended.failed.length && !keepGoing)) break
	}
	return { ran, failed }
}

/**
 * A batch's rounds with those of the batches after it, when a failure or a round that could not run stops them all
 * (R246); nothing when the later batches still run.
 */
export function withLaterRounds(
	result: { rounds?: RoundsRun; cases: { case: string; status: string }[] },
	later: string[][],
	keepGoing: boolean,
): RoundsRun | undefined {
	const failed = result.cases.filter((item) => item.status === 'fail').map((item) => item.case)
	if (!later.length || !(result.rounds?.problem || (failed.length && !keepGoing))) return undefined
	const own = result.rounds ?? { ran: 1, of: 1 }
	return {
		...own,
		of: own.of + later.length,
		...(failed.length ? { failed } : {}),
		notReached: [...(own.notReached ?? []), ...later.flat()],
	}
}

/** The text report's lines for the rounds (R246): how many ran, and what stopped them with what was left. */
export function roundsText(rounds: RoundsRun | undefined): string[] {
	if (!rounds) return []
	const lines = [`rounds: ran ${rounds.ran} of ${rounds.of}`]
	if (rounds.problem) lines.push(`stopped: a round could not run: ${rounds.problem}`)
	if (rounds.failed) lines.push(`failed: ${rounds.failed.join(', ')}`)
	if (rounds.notReached) lines.push(`not reached: ${rounds.notReached.join(', ')}`)
	return lines
}

/**
 * Why a failed case stopped the rounds, how many cases did not run, and what runs them (R278). Nothing when no case was
 * left, or when a round that could not run stopped them, which running every round does not help (R279).
 */
export function stopHint(
	rounds: RoundsRun | undefined,
	test: { split?: boolean; resumed?: boolean } = {},
): string | undefined {
	if (!rounds?.failed || !rounds.notReached || rounds.problem) return undefined
	const failed = rounds.failed.map((id) => `\`${id}\``).join(', ')
	const left = rounds.notReached.length
	// A split test runs one batch without `--batches all` (R281), and a resume refuses `--keep-going` (R282).
	const add = test.resumed
		? 'Run the test again without `--resume` and with `--keep-going`'
		: test.split
			? 'Add `--batches all --keep-going`'
			: 'Add `--keep-going`'
	return `Stopped after round ${rounds.ran} of ${rounds.of}: ${failed} failed. ${left} ${left === 1 ? 'case' : 'cases'} did not run. ${add} to run every round.`
}
