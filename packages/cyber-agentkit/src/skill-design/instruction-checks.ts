import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { checkInstructionFile, type InstructionCheckProblem } from '../instruction-language/check-instruction-file.js'
import { instructionModelSchema } from '../instruction-language/instruction-model-schema.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import type { InstructionFileLookup } from '../instruction-language/resolve-edges.js'
import type { CheckOutcome } from './skill-check-types.js'
import { readText, type SkillFiles, section } from './skill-files.js'
import { linkTargets } from './skill-text.js'

/** The checks of the instruction-language aspect, which a skill is checked against only when it opts in. */
export const instructionChecks = [
	{
		id: 'INL-1',
		statement:
			'Each file of the skill that opts in to the instruction language (`SKILL.md`, and a file under `references/`) parses into a model, and the model fits the published schema.',
	},
	{
		id: 'INL-2',
		statement:
			'In a file that opts in, no section id is used twice under one parent, and no criterion id twice in the file.',
	},
	{
		id: 'INL-3',
		statement: 'In a file that opts in, no edge names an address that matches more than one section.',
	},
	{ id: 'INL-4', statement: 'In a file that opts in, every edge resolves to a file, a section, or a reference.' },
	{
		id: 'INL-5',
		statement: 'A `SKILL.md` that opts in and routes to command files declares a section with the id `commands`.',
	},
	{
		id: 'INL-6',
		statement:
			'A `SKILL.md` that opts in, for a skill that has an eval suite, declares a section with the id `done-when`.',
	},
] as const

const validate = (() => {
	let compiled: ReturnType<Ajv2020['compile']> | undefined
	return (model: unknown) => {
		compiled ??= new Ajv2020({ strict: true }).compile(instructionModelSchema)
		return compiled(model)
			? undefined
			: (compiled.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message}`).join(', ')
	}
})()

type Problem = { file: string; message: string }

/** The files of a skill that can opt in: `SKILL.md`, and each Markdown file under `references/`. */
function candidates(skill: SkillFiles): string[] {
	return ['SKILL.md', ...skill.files.filter((file) => file.startsWith('references/') && /\.mdx?$/i.test(file))]
}

function textOf(skill: SkillFiles, file: string): string | undefined {
	if (file !== 'SKILL.md') return readText(skill, file)?.replace(/\r\n/g, '\n')
	return readFileSync(join(skill.folder, file), 'utf8')
}

/** Whether `SKILL.md` names the key, so a file that declares it and still does not parse is a failure, not a skipped file. */
function declaresOptIn(skill: SkillFiles): boolean {
	const metadata = skill.frontmatter?.['metadata']
	return typeof metadata === 'object' && metadata !== null && 'instruction-lang' in metadata
}

/** The files that opt in, and, for `SKILL.md`, whether it declares the opt-in. Read once per check. */
function optedIn(skill: SkillFiles) {
	const found: { file: string; text: string }[] = []
	for (const file of candidates(skill)) {
		const text = textOf(skill, file)
		if (text !== undefined && (parseInstructionFile(text, file) || (file === 'SKILL.md' && declaresOptIn(skill))))
			found.push({ file, text })
	}
	return found
}

/** Whether the skill, or a file of it under `references/`, opts in to the instruction language. */
export function usesInstructionLanguage(skill: SkillFiles): boolean {
	return optedIn(skill).length > 0
}

/** Whether `SKILL.md` routes to command files: a table row that links one of its files under `references/`. */
function routesToCommands(skill: SkillFiles): boolean {
	return skill.body
		.split('\n')
		.filter((line) => line.trimStart().startsWith('|'))
		.some((row) =>
			linkTargets(row).some(
				(target) => /^(?:\.\/)?references\/[^#]+\.md(?:#.*)?$/.test(target) && !/\.default\.md/.test(target),
			),
		)
}

/** Whether the skill has an eval suite: an `evals.yaml` under `evals/`. */
function hasEvalSuite(skill: SkillFiles): boolean {
	return skill.files.some((file) => /^evals\/(?:[^/]+\/)?evals\.ya?ml$/.test(file))
}

/** The `C<n>` ids repeated under a file's `## Done when`. */
function repeatedCriteria(text: string): string[] {
	const body = section(text.replace(/^---\n[\s\S]*?\n---\n?/, ''), 'Done when')
	if (body === undefined) return []
	const seen = new Set<string>()
	const repeated = new Set<string>()
	for (const line of body.split('\n')) {
		const id = /^[-*] \*\*(C\d+)\.?\*\*/.exec(line)?.[1]
		if (id === undefined) continue
		if (seen.has(id)) repeated.add(id)
		seen.add(id)
	}
	return [...repeated]
}

function result(id: string, problems: Problem[]): CheckOutcome {
	if (problems.length === 0) return { id, status: 'pass' }
	return {
		id,
		status: 'fail',
		message: problems.map((problem) => problem.message).join('; '),
		file: (problems[0] as Problem).file,
	}
}

/**
 * INL-1 to INL-6, the instruction-language aspect's script checks, for a skill that opts in. The structural problems
 * come from `checkInstructionFile`, the check behind `instruction check`; this only sorts them under the ids, and adds the
 * two things the profile requires of `SKILL.md`: a `commands` section when it routes to command files, and a
 * `done-when` section when the skill has an eval suite.
 */
export function checkInstructionLanguage(skill: SkillFiles): CheckOutcome[] {
	const files = optedIn(skill)
	const parse: Problem[] = []
	const duplicates: Problem[] = []
	const ambiguous: Problem[] = []
	const unresolved: Problem[] = []
	const lookup: InstructionFileLookup = (path) => {
		if (!skill.files.includes(path)) return undefined
		const text = textOf(skill, path)
		return { model: text === undefined || !/\.mdx?$/i.test(path) ? undefined : parseInstructionFile(text, path) }
	}
	const at = (file: string, problem: InstructionCheckProblem) => ({
		file,
		message: `${file}:${problem.line}: ${problem.message}`,
	})
	for (const { file, text } of files) {
		const model = parseInstructionFile(text, file)
		if (!model) {
			parse.push({ file, message: `${file} declares the instruction language and does not parse into a model` })
			continue
		}
		const invalid = validate(model)
		if (invalid) parse.push({ file, message: `${file}: the model fails the schema: ${invalid}` })
		const checked = checkInstructionFile(text, file, lookup)
		if (!checked.optedIn) continue
		for (const problem of checked.failing) {
			if (problem.code === 'invalid-id') parse.push(at(file, problem))
			else if (problem.code === 'duplicate-id') duplicates.push(at(file, problem))
			else if (problem.reason === 'ambiguous') ambiguous.push(at(file, problem))
			else unresolved.push(at(file, problem))
		}
		for (const id of repeatedCriteria(text))
			duplicates.push({ file, message: `${file}: the criterion id \`${id}\` is used more than once` })
	}
	const outcomes = [
		result('INL-1', parse),
		result('INL-2', duplicates),
		result('INL-3', ambiguous),
		result('INL-4', unresolved),
	]
	const own = files.find(({ file }) => file === 'SKILL.md')
	const model = own ? parseInstructionFile(own.text, 'SKILL.md') : undefined
	const has = (id: string) => model?.sections.some((item) => item.id === id) ?? false
	const required = (id: string, needed: boolean, section: string, why: string): CheckOutcome => {
		if (!model) return { id, status: 'skipped', message: '`SKILL.md` does not opt in' }
		if (!needed) return { id, status: 'skipped', message: why }
		return has(section)
			? { id, status: 'pass' }
			: {
					id,
					status: 'fail',
					file: 'SKILL.md',
					message: `\`SKILL.md\` has no section with the id \`${section}\`; add \`<!-- id: ${section} -->\` under its heading`,
				}
	}
	outcomes.push(
		required('INL-5', routesToCommands(skill), 'commands', 'the skill does not route to command files'),
		required('INL-6', hasEvalSuite(skill), 'done-when', 'the skill has no eval suite'),
	)
	return outcomes
}
