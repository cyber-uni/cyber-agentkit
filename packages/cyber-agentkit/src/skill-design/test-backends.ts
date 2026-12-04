import type { TestPlan } from './test-plan.js'

/**
 * What runs the cases of `skill test`, and what each can do (#484, R198).
 * `pluginPerRun`: each run gets a plugin copy of its own, so a case can have a skill it calls replaced by a stub
 * and cases can still run at once. A backend that declares nothing counts as not per run.
 */
export type TestBackend = { id: string; pluginPerRun?: boolean }

export const testBackends: readonly TestBackend[] = [
	{ id: 'promptfoo', pluginPerRun: true },
	// claude plugin eval runs a whole suite on one plugin copy shared by every case.
	{ id: 'plugin-eval', pluginPerRun: false },
]

/** The backend with this ID, or `undefined` when none is. */
export const testBackend = (id: string): TestBackend | undefined => testBackends.find((item) => item.id === id)

/** Whether each run of the backend gets its own plugin copy. */
export const runsPluginPerRun = (id: string): boolean => testBackend(id)?.pluginPerRun === true

/** `--sequential` on a backend that copies the plugin per run: one run at a time. Other backends place stubs by group instead. */
export function sequentialPlan(backend: string, plan: TestPlan, sequential: boolean | undefined): TestPlan {
	return sequential && runsPluginPerRun(backend) ? { ...plan, concurrency: 1 } : plan
}
