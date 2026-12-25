#!/usr/bin/env node
/**
 * Builds the package and runs its vitest suite with one temp folder of the run's own, then fails if
 * either left an entry in that folder, naming it, and removes the folder. Extra arguments are passed to
 * vitest.
 *
 * The folder is private to the run, so another process writing to the OS temp dir cannot fail it. Vitest's
 * global setup (`run-folder.mjs`) keeps the tests' temp files in a folder inside this one and removes it,
 * so an entry found here got past that (issues #298, #809, and #846).
 */

import { spawn } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import { constants } from 'node:os'
import { fileURLToPath } from 'node:url'
import { makeRunFolder, removeStaleRunFolders, removeWhileWritten } from './run-folder.mjs'

const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP']
// A broken global setup leaves thousands of entries, so the report names only the first of them.
const NAMED = 20

const commands = (args) => [
	['tsdown'],
	// `vitest run src`, plus what the caller added.
	['vitest', 'run', 'src', ...args],
]

/**
 * Runs each command in turn with `TMPDIR`, `TMP`, and `TEMP` set to one new folder, stopping at the
 * first that fails or at a signal. Resolves with the exit code and the entries left in the folder.
 */
export async function runInRunFolder(steps) {
	await removeStaleRunFolders()
	const folder = await makeRunFolder()
	const env = {
		...process.env,
		TMPDIR: folder,
		TMP: folder,
		TEMP: folder,
		// `tsdown` would otherwise leave Node's `node-compile-cache` in the temp dir.
		NODE_DISABLE_COMPILE_CACHE: '1',
	}
	let child
	let stoppedBy
	const onSignal = (signal) => {
		stoppedBy = signal
		child?.kill(signal)
	}
	for (const signal of SIGNALS) process.on(signal, onSignal)
	try {
		let code = 0
		for (const [command, ...args] of steps) {
			if (code || stoppedBy) break
			code = await new Promise((resolve, reject) => {
				child = spawn(command, args, { stdio: 'inherit', env })
				child.on('error', reject)
				child.on('exit', (status, signal) => resolve(signal ? 1 : (status ?? 1)))
			})
		}
		// A stopped run had no chance to clean up, so what it left is not a finding.
		if (stoppedBy) return { code: 128 + constants.signals[stoppedBy], left: [] }
		const left = await readdir(folder)
		return { code: left.length ? code || 1 : code, left }
	} finally {
		removeWhileWritten(folder)
		for (const signal of SIGNALS) process.off(signal, onSignal)
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { code, left } = await runInRunFolder(commands(process.argv.slice(2)))
	if (left.length) {
		const more = left.length > NAMED ? `, and ${left.length - NAMED} more` : ''
		const names = left.sort().slice(0, NAMED).join(', ')
		console.error(`the test run left ${left.length} entries in its temp folder: ${names}${more}`)
	}
	process.exitCode = code
}
