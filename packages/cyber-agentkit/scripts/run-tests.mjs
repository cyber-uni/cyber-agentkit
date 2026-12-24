#!/usr/bin/env node
/**
 * Runs the package's vitest suite, then fails if the OS temp dir holds more entries than it did before
 * the run. Vitest's global setup (`run-folder.mjs`) keeps the run's temp files in one folder and removes
 * it (issues #298 and #809). Extra arguments are passed to vitest.
 */

import { spawn } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'

const VITEST_ARGS = ['run', 'src']

/** Counts the entries directly under the OS temp dir. */
export async function countTempEntries(dir = tmpdir()) {
	return (await readdir(dir)).length
}

/** Runs vitest, resolves with its exit code. */
export function runVitest(args) {
	return new Promise((resolve, reject) => {
		const child = spawn('vitest', [...VITEST_ARGS, ...args], { stdio: 'inherit' })
		const forward = (signal) => () => child.kill(signal)
		const onInt = forward('SIGINT')
		const onTerm = forward('SIGTERM')
		process.on('SIGINT', onInt)
		process.on('SIGTERM', onTerm)
		child.on('error', reject)
		child.on('exit', (code, signal) => {
			process.off('SIGINT', onInt)
			process.off('SIGTERM', onTerm)
			resolve(signal ? 1 : (code ?? 1))
		})
	})
}

async function main() {
	const before = await countTempEntries()
	const code = await runVitest(process.argv.slice(2))
	const after = await countTempEntries()
	if (after > before) {
		console.error(
			`tests left ${after - before} entries in the OS temp dir (${before} before, ${after} after); ` +
				'a test is writing outside the run folder or not cleaning up',
		)
		return code || 1
	}
	return code
}

if (import.meta.url === `file://${process.argv[1]}`) {
	process.exitCode = await main()
}
