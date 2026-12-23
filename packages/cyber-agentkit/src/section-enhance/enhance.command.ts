import { readFileSync } from 'node:fs'
import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, type Format, result } from 'clibuilder/axi'
import { JudgeInputError } from '../section-judge/judge-sections.js'
import { type EnhanceResult, enhanceInstructionFiles } from './enhance-files.js'
import type { EnhanceFile } from './plan-enhance.js'

export function enhanceText(done: EnhanceResult): string {
	const { plan } = done
	const lines = [
		...(plan.repository.status === 'not-opted-in'
			? [
					'the repository file does not opt in to the instruction language, so nothing is written to it unless you approve its opt-in (--adopt repository)\n',
				]
			: []),
		...(plan.global.status === 'not-opted-in'
			? [
					'the global file does not opt in to the instruction language, so nothing is written to it unless you approve its opt-in (--adopt global)\n',
				]
			: []),
		...([plan.repository, plan.global] as const).flatMap((one) =>
			one.status === 'repeated-declaration' ? [`${one.path}:${one.line}: ${one.message}\n`] : [],
		),
		...plan.items.map(
			(one) =>
				`${one.key}: ${one.action}${one.file ? ` (${one.file})` : ''}${one.alternative ? ` (alternative: ${one.alternative})` : ''}${one.reason ? `: ${one.reason}` : ''}\n`,
		),
		...plan.adopt.map(
			(one) =>
				`adopt: ${one.file}${one.optIn ? ': opt in' : ''}${one.tag.length > 0 ? `; tag ${one.tag.map((section) => section.key).join(', ')}` : ''}${one.confirm.length > 0 ? `; confirm by heading only (--confirm ${one.file}=<key>): ${one.confirm.map((section) => section.key).join(', ')}` : ''}${one.blocked ? `; blocked: ${one.blocked}` : ''}\n`,
		),
		...done.adopted.map(
			(one) =>
				`adopted: ${one.file}${one.optedIn ? ' opted in' : ''}${one.tagged.length > 0 ? `, tagged ${one.tagged.join(', ')}` : ''} in ${one.path}\n`,
		),
		...done.written.map((one) => `written: ${one.key} to ${one.path}\n`),
		...done.refused.map((one) => `refused: ${one.key}, ${one.code}: ${one.message}\n`),
	]
	return lines.join('')
}

const pair = (value: string): [string, string] => {
	const at = value.indexOf('=')
	return at < 0 ? [value, ''] : [value.slice(0, at), value.slice(at + 1)]
}

/**
 * `instruction enhance <file> [--global <file>] [--root <plugin root>]... [--approve <key>]... [--to <key>=repository]...
 * [--adopt <repository|global>]... [--confirm <file>=<key>]... [--resolve <key>=<file>]...`:
 * plans what to offer for each plugin section as data, and writes only the sections the owner approved
 * (instruction-enhance#R19).
 */
export function enhanceCommand(): cli.Command {
	return command({
		name: 'enhance',
		description:
			"Plan the newer wording of each plugin section of an instruction file (an AGENTS.md that opts in) with the owner's sentences kept, and write only the sections named by `--approve`. Each section is `offer` (its merged wording), `add` (a section the file lacks, for the file it belongs in), `ask` (the owner chooses what to keep, then `--resolve <key>=<file>` writes that file's text), `leave` (the owner's own), `already-global`, `nothing`, `tell-where` (the file it belongs in does not opt in, or was not given: nothing is written there; for a section that belongs in the global file the repository's `AGENTS.md` is the alternative, written only by `--to <key>=repository`), `tag` (the file holds it without an id, recognised by its text: not added a second time, tagged by `--adopt`), or `unresolved` (the file holds it twice or where the model accepts none, or its destination is neither `global` nor `repository`). A file that does not opt in, or that holds recognised sections without an id, is offered under `adopt`: `--adopt <repository|global>` writes the opt-in marker and gives an id to each section recognised by its text, and `--confirm <file>=<key>` also tags a section that matches by heading only. A section is found by its id. Without `--approve`, `--resolve`, and `--adopt` it changes no file.",
		arguments: [
			{ name: 'file', description: "The repository's instruction file, such as `AGENTS.md`.", type: t.string() },
		],
		options: {
			global: {
				description:
					'The global agent instructions file, read to report or offer a section it holds and to add one that belongs there.',
				type: t.string().optional(),
			},
			root: {
				description:
					'A plugin root, the folder that holds its manifest. Repeat it for more plugins. Defaults to the working folder.',
				type: t.array(t.string()).optional(),
			},
			approve: {
				description:
					'The key of a section the owner approved, such as `plug:delegation`. Repeat it. Its planned `offer` or `add` is written.',
				type: t.array(t.string()).optional(),
			},
			to: {
				description:
					"`<key>=repository`: the owner picks the repository's `AGENTS.md` for a section that belongs in a global file that does not opt in (`tell-where` with an alternative), and approves writing it there. Repeat it.",
				type: t.array(t.string()).optional(),
			},
			adopt: {
				description:
					'`repository` or `global`: the owner approves opting that file in, or tagging its recognised sections, which adds the opt-in marker and an id to each section recognised by its text. The sections after it are planned over the opted-in file. Repeat it.',
				type: t.array(t.string()).optional(),
			},
			confirm: {
				description:
					"`<file>=<key>`: the owner confirms that the section matching a plugin section by heading only is the plugin's, so it is given its id with `--adopt <file>`. Repeat it.",
				type: t.array(t.string()).optional(),
			},
			resolve: {
				description:
					"`<key>=<file>`: write that file's text as the body of the section the owner chose about. Repeat it.",
				type: t.array(t.string()).optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction enhance AGENTS.md --root ../my-plugin',
				description: "Plan a plugin's sections",
			},
			{
				command: 'cyber-agentkit instruction enhance AGENTS.md --root ../my-plugin --approve my-plugin:delegation',
				description: 'Write one approved section',
			},
		],
		async run(
			this: { format: Format },
			args: {
				file: string
				global?: string | undefined
				root?: string[] | undefined
				approve?: string[] | undefined
				resolve?: string[] | undefined
				to?: string[] | undefined
				adopt?: string[] | undefined
				confirm?: string[] | undefined
			},
		) {
			try {
				const resolved = Object.fromEntries(
					(args.resolve ?? []).map((value) => {
						const [key, file] = pair(value)
						try {
							return [key, readFileSync(file, 'utf8')]
						} catch (error) {
							throw new JudgeInputError('file-unreadable', `${file}: ${(error as Error).message}`)
						}
					}),
				)
				const to: Record<string, EnhanceFile> = {}
				for (const value of args.to ?? []) {
					const [key, file] = pair(value)
					if (file !== 'repository' && file !== 'global') {
						process.stderr.write(`error: bad-destination: --to ${value} is not <key>=repository or <key>=global\n`)
						throw CliError.reported(exitCodes.usage)
					}
					to[key] = file
				}
				const adopt: EnhanceFile[] = []
				for (const value of args.adopt ?? []) {
					if (value !== 'repository' && value !== 'global') {
						process.stderr.write(`error: bad-destination: --adopt ${value} is not repository or global\n`)
						throw CliError.reported(exitCodes.usage)
					}
					adopt.push(value)
				}
				const confirm: { file: EnhanceFile; key: string }[] = []
				for (const value of args.confirm ?? []) {
					const [file, key] = pair(value)
					if ((file !== 'repository' && file !== 'global') || key === '') {
						process.stderr.write(`error: bad-destination: --confirm ${value} is not <repository|global>=<key>\n`)
						throw CliError.reported(exitCodes.usage)
					}
					confirm.push({ file, key })
				}
				const done = enhanceInstructionFiles({
					file: args.file,
					global: args.global,
					roots: args.root?.length ? args.root : [process.cwd()],
					approve: args.approve ?? [],
					resolve: resolved,
					to,
					adopt,
					confirm,
				})
				return result(done, { render: { text: () => enhanceText(done) } })
			} catch (error) {
				if (!(error instanceof JudgeInputError)) throw error
				process.stderr.write(`error: ${error.code}: ${error.message}\n`)
				throw CliError.reported(exitCodes.error)
			}
		},
	})
}
