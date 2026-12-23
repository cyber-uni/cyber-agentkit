import { readFileSync } from 'node:fs'
import { checkInstructionFile, type InstructionCheckProblem } from '../instruction-language/check-instruction-file.js'
import type { InstructionAssets } from './instruction-assets.js'
import { findInstructionPaths } from './instruction-paths.js'
import { lookupInstructionFile } from './lookup-instruction-file.js'

/** What the check says of one file of a run over several (instruction-check R37). */
export type CheckFileStatus = 'passed' | 'failed' | 'not-opted-in' | 'not-found' | 'unreadable'

/** One file's answer: the path as given, or under a folder as given; its problems; why a path failed. */
export type CheckFileResult = {
	file: string
	status: CheckFileStatus
	failing: InstructionCheckProblem[]
	warnings: InstructionCheckProblem[]
	reason?: string
}

/** The statuses that fail the run. */
export const failingCheckStatuses: readonly CheckFileStatus[] = ['failed', 'not-found', 'unreadable']

/**
 * Checks each file the paths name, walking a folder as `instruction format` does (instruction-check R36). Every path is
 * handled whatever another one gives (R37). It changes no file.
 */
export function checkInstructionPaths(
	paths: readonly string[],
	{ strict, assets }: { strict?: boolean | undefined; assets?: InstructionAssets | undefined } = {},
): CheckFileResult[] {
	return findInstructionPaths(paths).map((found): CheckFileResult => {
		const none = { failing: [], warnings: [] }
		if ('status' in found) return { ...found, ...none }
		const { file, path } = found
		let text: string
		try {
			text = readFileSync(path, 'utf8')
		} catch (error) {
			return { file, status: 'unreadable', reason: (error as Error).message, ...none }
		}
		const checked = checkInstructionFile(text, path, lookupInstructionFile, { strict, assets: assets?.(path) })
		if (!checked.optedIn) {
			const missed = checked.missed ? [checked.missed] : []
			return strict && missed.length > 0
				? { file, status: 'failed', failing: missed, warnings: [] }
				: { file, status: 'not-opted-in', failing: [], warnings: missed }
		}
		const { failing, warnings } = checked
		return { file, status: failing.length > 0 ? 'failed' : 'passed', failing, warnings }
	})
}
