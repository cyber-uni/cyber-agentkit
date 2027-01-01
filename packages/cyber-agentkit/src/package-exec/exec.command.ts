import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError } from 'clibuilder/axi'
import { execPackage } from './exec-package.js'

/**
 * Split an `exec` command line at the package: what comes after it is the package's own, `--help` included, so it
 * must not reach this CLI's parser. The package moves ahead of the flags before it, so no flag takes it as a value.
 * `undefined` when the command line is not an `exec` that names a package.
 */
export function splitExecArgv(argv: readonly string[]): { argv: string[]; childArgs: string[] } | undefined {
	const args = argv.slice(2)
	const flags: string[] = []
	let named = false
	for (let i = 0; i < args.length; i++) {
		const arg = args[i] as string
		if (arg.startsWith('-')) {
			flags.push(arg)
			if (arg === '--format' && i + 1 < args.length) flags.push(args[++i] as string)
		} else if (named) {
			return { argv: [...argv.slice(0, 2), 'exec', arg, ...flags], childArgs: args.slice(i + 1) }
		} else if (arg === 'exec') named = true
		else return undefined
	}
	return undefined
}

/** `exec`: run an installed package's command. `childArgs` is what `splitExecArgv()` took off the command line. */
export function createExecCommand(childArgs: readonly string[] = []): cli.Command {
	return command({
		name: 'exec',
		description:
			"Run a package's command from the copy this machine has installed: in `node_modules`, in npm's global folder, or as a plugin of any harness, whichever first satisfies the range. With none, `npx` runs it. Everything after the package goes to its command, and its output, exit code, and signals are passed through.",
		arguments: [
			{
				name: 'package',
				description:
					'`<pkg>@<range>`, such as `cyberlegion@^2`. With no range, any installed release. A tag such as `@latest` always goes to `npx`.',
				type: t.string(),
			},
		],
		options: {
			'local-only': {
				description:
					'Never run `npx`, so nothing is downloaded. Exits 127 when no installed copy satisfies the range. Give it before the package.',
				type: t.boolean().optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit exec cyberlegion@^2 --help',
				description: 'Run an installed cyberlegion 2, or fetch one',
			},
			{
				command: 'cyber-agentkit exec --local-only cyberlegion@^2 --help',
				description: 'The same, but exit 127 when none is installed',
			},
		],
		async run(args) {
			// stderr, not stdout: a caller reads stdout as the package's own.
			const say = (line: string) => process.stderr.write(`cyber-agentkit: ${line}\n`)
			const ran = await execPackage(args.package, { args: childArgs, localOnly: args['local-only'], onNotice: say })
			if (ran.kind === 'error') say(ran.message)
			const code = ran.kind === 'error' ? exitCodes.error : ran.code
			// A returned answer would print on stdout, so the code goes out as a failure already reported. Windows codes
			// can pass 255, which clibuilder refuses.
			if (code !== exitCodes.success) throw CliError.reported(Math.min(code, 255))
		},
	})
}
