import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import type { cli } from 'clibuilder'
import { command, exitCodes, t } from 'clibuilder'
import { CliError, type Format, result } from 'clibuilder/axi'
import { parseHistory, retire } from '../prose-update/history.js'
import { checkHistory, type HistoryFailure, invalidHint, wordingOf } from './check-history.js'
import {
	baselineSections,
	type DeclaredSections,
	folderSource,
	gitSource,
	malformedReason,
	readDeclaredSections,
} from './declared-sections.js'
import { historyKey, isSectionIdPath } from './history-key.js'

function fail(code: string, problem: string, exit: number = exitCodes.error): never {
	process.stderr.write(`error: ${code}: ${problem}\n`)
	throw CliError.reported(exit)
}

const rootOption = {
	description: 'The plugin root, the folder that holds its manifest. Defaults to the working folder.',
	type: t.string().optional(),
}

/** Today's date in the local time zone, `YYYY-MM-DD`. */
function localToday(): string {
	const now = new Date()
	const two = (n: number) => String(n).padStart(2, '0')
	return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

function declared(root: string): DeclaredSections {
	const read = readDeclaredSections(folderSource(root))
	if ('code' in read) return fail(read.code, read.problem)
	return read
}

function checkCommand(): cli.Command {
	return command({
		name: 'check',
		description:
			"Check that every plugin section (a file marked by front matter `instruction-section: 1`) whose wording changed since a baseline has a new history entry holding its wording at the baseline, for CI. A section new or removed since the baseline requires nothing, and a baseline that holds no sections (no manifest, no declaration, or no such folder) makes every section new. A history file beside a section file that lost its marker fails `section-marker-lost`, and a section body that does not begin with a heading line or holds an id comment, or a later heading at its first heading's level or higher, fails `section-body-malformed`, and a marked file whose id path `retire` would refuse fails `section-id-invalid`, and a section whose front matter `destination` is neither `global` nor `repository` fails `section-destination-invalid`. Reads the plugin's sections where its manifest declares them, now and at the baseline git ref; changes no file.",
		options: {
			base: {
				description:
					'The baseline: a git ref, such as `origin/main`. Sections are compared as they stood at the merge base of HEAD and the ref (the ref itself when they share none), so a branch is not charged for changes the ref gained since it was cut.',
				type: t.string(),
			},
			root: rootOption,
		},
		examples: [
			{
				command: 'cyber-agentkit instruction history check --base origin/main',
				description: 'Check against the base branch',
			},
		],
		async run(this: { format: Format }, args: { base: string; root?: string | undefined }) {
			const root = resolve(args.root ?? process.cwd())
			const now = declared(root)
			const source = gitSource(root, args.base)
			if ('code' in source) return fail(source.code, source.problem)
			const base = baselineSections(source, now.plugin)
			if ('code' in base) return fail(base.code, `at ${args.base}: ${base.problem}`)
			const checked = checkHistory(now, base)
			const status = checked.failing.length > 0 ? 'failed' : 'passed'
			const records = (list: HistoryFailure[]) => list.map(({ key, id, code, message }) => ({ key, id, code, message }))
			const data = {
				plugin: now.plugin,
				base: args.base,
				status,
				changed: checked.changed,
				failing: records(checked.failing),
			}
			const summary = `${now.plugin}: history ${status} against ${args.base} (${checked.changed.length} changed, ${checked.failing.length} failing)`
			const report = `${checked.failing.map((f) => `${f.key}: error ${f.code}: ${f.message}\n`).join('')}${summary}\n`
			if (status === 'failed') {
				if (this.format === 'text') {
					process.stdout.write(report)
					throw CliError.reported(exitCodes.error)
				}
				throw new CliError({ message: summary, code: 'check-failed', details: data })
			}
			return result(data, { render: { text: () => report } })
		},
	})
}

function retireCommand(): cli.Command {
	return command({
		name: 'retire',
		description:
			"Retire a plugin section's current wording into its history: reads the section's body (its wording, without the front matter) where the plugin's manifest declares its sections, adds it as the newest entry of the section's history file, and writes that file. The section's own file is left for you to edit. A wording equal to the newest entry adds nothing.",
		arguments: [
			{ name: 'id', description: "The section's id path, such as `delegation` or `commits/refs`.", type: t.string() },
		],
		options: {
			reason: { description: 'Why the wording is retired, as the entry says it.', type: t.string() },
			date: { description: "The entry's date. Defaults to today.", type: t.string().optional() },
			root: rootOption,
		},
		examples: [
			{
				command: "cyber-agentkit instruction history retire delegation --reason 'sizes the job, not the step'",
				description: 'Retire the current wording of a section before editing it',
			},
		],
		async run(
			this: { format: Format },
			args: { id: string; reason: string; date?: string | undefined; root?: string | undefined },
		) {
			const id = args.id
			if (!isSectionIdPath(id))
				fail('bad-id', `${id} is not a section id path such as \`delegation\` or \`commits/refs\``, exitCodes.usage)
			if (args.reason.trim() === '') fail('bad-reason', '--reason is blank', exitCodes.usage)
			const root = resolve(args.root ?? process.cwd())
			const plugin = declared(root)
			const section = plugin.sections.get(id)
			if (!section && plugin.lostMarkers.includes(id))
				return fail(
					'section-marker-lost',
					`${id}.md in ${plugin.folder} lacks the front-matter marker \`instruction-section: 1\`, so it is no section; restore the marker`,
				)
			const malformed = plugin.malformed.find((one) => one.id === id)
			if (malformed)
				return fail(
					'section-body-malformed',
					`${id}.md in ${plugin.folder} is malformed: ${malformedReason[malformed.rule]}`,
				)
			if (!section)
				return fail('section-not-found', `the plugin ${plugin.plugin} has no section ${id} in ${plugin.folder}`)
			if (parseHistory(section.history).invalid.length > 0)
				return fail(
					'history-unparseable',
					`${id}.history.md holds an entry that does not parse, so retiring would stack on a broken history${invalidHint(section.history)}`,
				)
			const file = join(root, ...plugin.folder.split('/'), ...`${id}.history.md`.split('/'))
			const next = retire(section.history, wordingOf(section.text), args.date ?? localToday(), args.reason.trim())
			const status = next === section.history ? 'unchanged' : 'retired'
			if (status === 'retired') {
				mkdirSync(dirname(file), { recursive: true })
				writeFileSync(file, next)
			}
			const key = historyKey(plugin.plugin, id)
			return result(
				{ key, id, status, history: `${plugin.folder}/${id}.history.md` },
				{ render: { text: () => `${key}: ${status} (${plugin.folder}/${id}.history.md)\n` } },
			)
		},
	})
}

/** `instruction history`: keep and require the retired wordings of a plugin's sections. */
export function createHistoryCommand(): cli.Command {
	return command({
		name: 'history',
		description:
			"Keep the retired wordings of a plugin's AGENTS.md sections: `retire` a section's current wording into its history, and `check` against a baseline that every changed section's wording was retired.",
		commands: [checkCommand(), retireCommand()],
	})
}
