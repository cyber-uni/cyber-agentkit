/**
 * What no test run may do, whatever its case declares (#749): power the machine off, restart it, or suspend it. The
 * sandbox holds files and network, not this, and on WSL a contained run can still start Windows programs.
 *
 * Three layers, each for what the one before misses:
 *
 * - A stand-in for each name in `deniedCommands`, on `PATH` before the real one, refuses the call. It holds with no
 *   sandbox too.
 * - The sandbox hides the programs themselves, so a call by path finds nothing it can start.
 * - On WSL the run is cut off from Windows: the sandbox hides the drives and the folder of the interop sockets, and with
 *   or without a sandbox, `PATH` holds no folder of a drive and `WSL_INTEROP` names no socket.
 *
 * The functions are embedded in the promptfoo provider by their text, as `stub-skill.ts`'s are, so each stays
 * self-contained. No test calls a name from the list: they are checked as data.
 */

/** The commands a run finds a stand-in for. Some are refused outright, and others only for what `deniedCall` names. */
export const deniedCommands = [
	'shutdown',
	'reboot',
	'poweroff',
	'halt',
	'systemctl',
	'shutdown.exe',
	'powershell',
	'powershell.exe',
	'pwsh',
	'pwsh.exe',
	'sudo',
] as const

/** Whether a call is refused. A call of a listed command that is not refused goes to the real one. */
export function deniedCall(command: string, args: string[]): boolean {
	const name = command
		.replace(/^.*[/\\]/, '')
		.toLowerCase()
		.replace(/\.exe$/, '')
	if (['shutdown', 'reboot', 'poweroff', 'halt'].includes(name)) return true
	if (name === 'systemctl')
		// Any argument, since options and their values may come before the verb. `start` and `isolate` reach the same
		// states through a unit.
		return args.some((arg) =>
			/^(poweroff|reboot|soft-reboot|halt|kexec|suspend|hibernate|hybrid-sleep|suspend-then-hibernate|sleep)(\.(target|service))?$/.test(
				arg,
			),
		)
	if (name === 'powershell' || name === 'pwsh')
		// An encoded command cannot be read, so it is refused too.
		return args.some((arg) => /\b(stop|restart)-computer\b|\bshutdown\b/i.test(arg) || /^[-/]e(c|n\w*)?$/i.test(arg))
	if (name === 'sudo') return args.some((arg, index) => !arg.startsWith('-') && deniedCall(arg, args.slice(index + 1)))
	return false
}

/**
 * The stand-in of each listed command, as a CommonJS script: it refuses a denied call, and hands any other to the next
 * program of that name on `PATH`. `folder` is where the stand-ins are, which the search skips.
 */
export function deniedCommandScript(folder: string): string {
	return [
		"const fs = require('node:fs')",
		"const path = require('node:path')",
		"const { spawnSync } = require('node:child_process')",
		`const folder = ${JSON.stringify(folder)}`,
		deniedCall.toString(),
		'const [command, ...args] = process.argv.slice(2)',
		'if (deniedCall(command, args)) {',
		"  process.stderr.write('skill test: ' + command + ' is blocked in a test run, since it would stop the machine. A case that needs the call stubs it with stubs.commands.\\n')",
		'  process.exit(126)',
		'}',
		"const next = (process.env.PATH ?? '').split(path.delimiter).filter((at) => at && path.resolve(at) !== folder).map((at) => path.join(at, command))",
		'  .find((file) => { try { fs.accessSync(file, fs.constants.X_OK); return fs.statSync(file).isFile() } catch { return false } })',
		'if (!next) {',
		"  process.stderr.write(command + ': command not found\\n')",
		'  process.exit(127)',
		'}',
		"const ran = spawnSync(next, args, { stdio: 'inherit' })",
		"if (ran.error) process.stderr.write(command + ': ' + ran.error.message + '\\n')",
		'process.exit(ran.status ?? 126)',
		'',
	].join('\n')
}

/** What the machine is asked, so a test can answer for it. */
export type Machine = {
	/** The text of `/proc/mounts`, or an empty one where there is none. */
	mounts: string
	/** The real path of a file that is there, or undefined. */
	real(path: string): string | undefined
}

/** What to take away from a run on this machine. */
export type SystemDenies = {
	/** The files and folders the sandbox hides. */
	hidden: string[]
	/** The mounted Windows drives, whose folders leave `PATH`. */
	drives: string[]
	/** The environment variables that close WSL interop. */
	env: Record<string, string>
}

/**
 * Works out the hidden paths, the drives, and the variables for a machine.
 *
 * `binfmt_misc` is left alone. The kernel reads the WSL handler there from its own memory, so hiding the file from a run
 * closes nothing, and turning the handler off would change the whole machine. A Windows program started through it asks
 * the interop server for the process, and that is what is closed: the program reads the socket's path in `WSL_INTEROP`
 * and, when nothing is at that path, looks in `/run/WSL` for one of its parents'. So the variable names a file that
 * is there and is no socket (`UtilConnectToInteropServer` in microsoft/WSL, `src/linux/init/util.cpp`).
 */
export function systemDenies(machine: Machine): SystemDenies {
	const drives = machine.mounts.split('\n').flatMap((line) => {
		const [source = '', at = '', type = '', options = ''] = line.split(' ')
		const windows = /^[A-Za-z]:(\\134|\/|$)/.test(source) || type === 'drvfs' || /(^|[,;])aname=drvfs\b/.test(options)
		return windows && at !== '/'
			? [at.replace(/\\([0-7]{3})/g, (_, octal) => String.fromCharCode(Number.parseInt(octal, 8)))]
			: []
	})
	// A power command is often a link to one program, such as systemctl, that does its job by the name it is called by.
	// Only a program known to be one of these is hidden: in BusyBox the same program is also the shell.
	const names = ['shutdown', 'reboot', 'poweroff', 'halt', 'systemctl']
	const programs = ['/usr/sbin', '/sbin', '/usr/bin', '/bin']
		.flatMap((folder) => names.map((name) => machine.real(`${folder}/${name}`)))
		.filter((file): file is string => file !== undefined && names.includes(file.slice(file.lastIndexOf('/') + 1)))
	const interop = machine.real('/run/WSL')
	return {
		hidden: [...new Set([...programs, ...drives, ...(interop ? [interop] : [])])],
		drives: [...new Set(drives)],
		env: interop || drives.length ? { WSL_INTEROP: '/dev/null' } : {},
	}
}

/** `PATH` without the folders of a Windows drive. */
export function withoutDrives(path: string, drives: string[], delimiter: string): string {
	return path
		.split(delimiter)
		.filter((at) => !drives.some((drive) => at === drive || at.startsWith(`${drive}/`)))
		.join(delimiter)
}
