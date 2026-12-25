/**
 * Confines every temp file of a test run to one folder of that run, and removes it at the end.
 *
 * Fixtures call `mkdtemp(join(tmpdir(), ...))` and never remove what they make. Left alone, runs fill
 * the OS temp dir until it runs out of inodes (issues #298 and #809).
 *
 * This is vitest's global setup, so it applies however the run starts: the full command, `vitest`
 * run directly, and watch mode, where the folder lasts until vitest closes. It points `TMPDIR`, `TMP`
 * and `TEMP` at a fresh folder before the workers start, and removes the folder it made.
 *
 * A run killed with `SIGKILL` (a command timeout, out of memory) removes nothing. So the folder's name
 * holds the run's process id, and each run first removes the folders of runs that are gone.
 */

import { existsSync, rmSync } from 'node:fs'
import { mkdtemp, readdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

const VARS = ['TMPDIR', 'TMP', 'TEMP']
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP']
// Kept short: the sandbox tests put Unix sockets under this folder, and a socket path has a low limit.
const PREFIX = 'cak-'
const RUN_FOLDER = /^cak-(\d+)-[A-Za-z0-9]{6}$/
// A process in another PID namespace looks gone, so a folder in recent use is left alone.
const STALE_AFTER_MS = 60 * 60 * 1000

function isRunning(pid) {
	try {
		process.kill(pid, 0)
		return true
	} catch (error) {
		return error.code !== 'ESRCH'
	}
}

/** Removes the run folders in `dir` whose run is gone and that have not changed for an hour. */
export async function removeStaleRunFolders(dir = tmpdir(), now = Date.now()) {
	for (const name of await readdir(dir)) {
		const pid = RUN_FOLDER.exec(name)?.[1]
		if (!pid || isRunning(Number(pid))) continue
		const folder = join(dir, name)
		try {
			if (now - (await stat(folder)).mtimeMs < STALE_AFTER_MS) continue
			rmSync(folder, { recursive: true, force: true })
		} catch {
			// Another run removed it first, or it belongs to another user.
		}
	}
}

/** Makes a folder in the temp dir that a later run can tell is this process's. */
export function makeRunFolder() {
	return mkdtemp(join(tmpdir(), `${PREFIX}${process.pid}-`))
}

/**
 * Removes a folder that the signalled workers may still be writing to for a moment. `rmSync` can stop
 * early then without saying so, so wait and remove again until the folder stays away.
 */
export function removeWhileWritten(folder) {
	const pause = new Int32Array(new SharedArrayBuffer(4))
	for (let attempt = 0; attempt < 20; attempt++) {
		rmSync(folder, { recursive: true, force: true })
		Atomics.wait(pause, 0, 0, 50)
		if (!existsSync(folder)) return
	}
}

export default async function setup() {
	await removeStaleRunFolders()
	// Inside the full command's run folder a short name is enough: a later run removes the outer folder.
	const folder = RUN_FOLDER.test(basename(tmpdir())) ? await mkdtemp(join(tmpdir(), 'r-')) : await makeRunFolder()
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
