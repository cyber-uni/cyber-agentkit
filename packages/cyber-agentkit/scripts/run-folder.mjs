/**
 * Confines every temp file of a test run to one folder of that run, and removes it at the end.
 *
 * Fixtures call `mkdtemp(join(tmpdir(), ...))` and never remove what they make. Left alone, runs fill
 * the OS temp dir until it runs out of inodes (issues #298 and #809).
 *
 * This is vitest's global setup, so it applies however the run starts: the full command, `vitest`
 * run directly, and watch mode, where the folder lasts until vitest closes. It points `TMPDIR`, `TMP`
 * and `TEMP` at a fresh folder before the workers start, and removes only the folder it made.
 */

import { existsSync, rmSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const VARS = ['TMPDIR', 'TMP', 'TEMP']
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP']

/**
 * Removes a folder that the signalled workers may still be writing to for a moment. `rmSync` can stop
 * early then without saying so, so wait and remove again until the folder stays away.
 */
function removeWhileWritten(folder) {
	const pause = new Int32Array(new SharedArrayBuffer(4))
	for (let attempt = 0; attempt < 20; attempt++) {
		rmSync(folder, { recursive: true, force: true })
		Atomics.wait(pause, 0, 0, 50)
		if (!existsSync(folder)) return
	}
}

export default async function setup() {
	const folder = await mkdtemp(join(tmpdir(), 'cyber-agentkit-test-'))
	const previous = VARS.map((name) => [name, process.env[name]])
	for (const name of VARS) process.env[name] = folder

	const remove = () => rmSync(folder, { recursive: true, force: true })
	// A signal ends vitest without its teardown, so remove the folder here too.
	const onSignal = (signal) => {
		removeWhileWritten(folder)
		if (process.listenerCount(signal) === 0) process.kill(process.pid, signal)
	}
	process.on('exit', remove)
	for (const signal of SIGNALS) process.once(signal, onSignal)

	return () => {
		process.off('exit', remove)
		for (const signal of SIGNALS) process.off(signal, onSignal)
		for (const [name, value] of previous) {
			if (value === undefined) delete process.env[name]
			else process.env[name] = value
		}
		remove()
	}
}
