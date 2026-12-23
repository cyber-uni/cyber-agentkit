import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, type Format, result } from 'clibuilder/axi'
import { JudgeInputError, type JudgeResult, judgeInstructionFile } from './judge-sections.js'

export function judgeText(judged: JudgeResult): string {
	if (judged.status === 'not-opted-in')
		return `${judged.file}: not-opted-in (the file declares no instruction language, so no section is judged)\n`
	if (judged.status === 'repeated-declaration')
		return `${judged.file}:${judged.line}: repeated-declaration (${judged.message}, so no section is judged)\n`
	const lines = [
		...judged.verdicts.map((one) => `${one.key}: ${one.verdict}\n`),
		...judged.misplaced.map((one) => `${one.key}: ${one.case} (line ${one.line}): ${one.message}\n`),
		...judged.invalidHistory.map((one) => `${one.key}: invalid-history: ${one.message}\n`),
		...judged.unjudged.map((one) => `${one.plugin}:${one.id}: not judged, ${one.code}: ${one.message}\n`),
	]
	return `${lines.join('')}${judged.file}: ${judged.verdicts.length} judged, ${judged.misplaced.length} misplaced, ${judged.unjudged.length} not judged\n`
}

/** `instruction judge <file> [--root <plugin root>]...`: prints each plugin section's verdict as data (instruction-enhance#R11). */
export function judgeCommand(): cli.Command {
	return command({
		name: 'judge',
		description:
			"Judge each plugin section of an instruction file (an AGENTS.md that opts in) against its plugin's history: `current`, `outdated`, `edited`, `owner's own`, `can't tell`, or `missing`. A plugin's sections and histories are read where its manifest declares them. A file that does not opt in, a plugin section held twice or where the model accepts none, a history with entries that do not parse, and a plugin section file that is no well-formed section are reported apart from the verdicts. Verdicts are data: the exit code is 0 whenever judging ran. Changes no file.",
		arguments: [{ name: 'file', description: 'The instruction file, such as `AGENTS.md`.', type: t.string() }],
		options: {
			root: {
				description:
					'A plugin root, the folder that holds its manifest. Repeat it for more plugins. Defaults to the working folder.',
				type: t.array(t.string()).optional(),
			},
		},
		examples: [
			{
				command: 'cyber-agentkit instruction judge AGENTS.md --root ../my-plugin',
				description: "Judge a plugin's sections",
			},
		],
		async run(this: { format: Format }, args: { file: string; root?: string[] | undefined }) {
			try {
				const judged = judgeInstructionFile({ file: args.file, roots: args.root?.length ? args.root : [process.cwd()] })
				return result(judged, { render: { text: () => judgeText(judged) } })
			} catch (error) {
				if (!(error instanceof JudgeInputError)) throw error
				process.stderr.write(`error: ${error.code}: ${error.message}\n`)
				throw CliError.reported(exitCodes.error)
			}
		},
	})
}
