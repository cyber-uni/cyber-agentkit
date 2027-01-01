import type { ExpectedEntry, ExpectedFile } from './expected-result.js'
import type { TestResult } from './test-result.js'

/**
 * Which model a case's runs ran on, and which of a case's expected entries is that model's (#575). An expected result
 * holds one entry per model for the same case: the one in `entries`, which decides whether the case is stale, and those of
 * the other models in `otherModels`. A file from before models were told apart has `entries` alone.
 */

/** What is recorded of where a case's runs ran: the harness, the name passed, and the model ID the harness reported. */
export type RanOn = {
	harness?: string | undefined
	model?: string | undefined
	actualModel?: string | undefined
}

/**
 * Whether two records are of one model: the model IDs when both name one, so a new model behind an alias is another
 * model, else the names passed, as an entry recorded before the IDs were gives only that. A name that is the other's ID is
 * that model. A record that names no model, as the oldest entries do, is taken for any. Runs on two harnesses are never one
 * model's, since a tier names another model on each.
 */
export function sameModel(a: RanOn, b: RanOn): boolean {
	if (a.harness && b.harness && a.harness !== b.harness) return false
	if (a.actualModel && b.actualModel) return a.actualModel === b.actualModel
	const [nameA, nameB] = [a.model ?? a.actualModel, b.model ?? b.actualModel]
	if (!nameA || !nameB) return true
	return nameA === nameB || a.actualModel === nameB || b.actualModel === nameA
}

/** The name a report gives the model: the one that ran when the harness reported it, else the name passed. */
export const modelName = (of: RanOn): string => of.actualModel ?? of.model ?? 'unknown'

/** Where one case's runs ran, as a result, or an expected result's view, records it. */
export function caseRanOn(result: TestResult, id: string): RanOn {
	const item = result.cases.find((found) => found.case === id)
	return {
		harness: item?.harness ?? result.inputs?.reported?.harness,
		model: item?.model ?? result.model,
		actualModel: item?.actualModel ?? result.actualModel,
	}
}

/** Every entry a case has, one per model, the one in `entries` first. */
export function caseEntries(file: ExpectedFile | undefined, id: string): ExpectedEntry[] {
	const main = file?.entries[id]
	return [...(main ? [main] : []), ...(file?.otherModels?.[id] ?? [])]
}

/** Every entry of a file, over every model. */
export function allEntries(file: Pick<ExpectedFile, 'entries' | 'otherModels'>): ExpectedEntry[] {
	return [...Object.values(file.entries), ...Object.values(file.otherModels ?? {}).flat()]
}

/** The entry of a case that was recorded on the model `ranOn` names, or undefined when it has none. */
export function modelEntry(file: ExpectedFile | undefined, id: string, ranOn: RanOn): ExpectedEntry | undefined {
	return caseEntries(file, id).find((entry) => sameModel(entry, ranOn))
}

/**
 * The file as a run on `ranOn` reads it: each case's entry is the one recorded on that model when it has one, and
 * otherwise the one in `entries`, which a comparison then tells is another model's.
 */
export function entriesForModel<T extends ExpectedFile | undefined>(file: T, ranOn: (id: string) => RanOn): T {
	if (!file?.otherModels) return file
	const { otherModels: _otherModels, ...rest } = file
	const entries = Object.fromEntries(
		Object.entries(file.entries).map(([id, entry]) => [id, modelEntry(file, id, ranOn(id)) ?? entry]),
	)
	return { ...rest, entries } as T
}
