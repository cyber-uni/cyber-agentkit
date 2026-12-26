import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkInstructionFile, type InstructionCheckProblem } from '../instruction-language/check-instruction-file.js'
import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import type { InstructionEdge, InstructionModel, InstructionRange } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { isUrl } from '../instruction-language/parse-target.js'
import { findRepeatedDeclaration, instructionLookup } from '../instruction-language/repeated-declaration.js'
import { type InstructionFileLookup, missingDeclaredFile, pathFrom } from '../instruction-language/resolve-edges.js'
import type { CheckOutcome } from './skill-check-types.js'
import { readText, type SkillFiles } from './skill-files.js'
import { isExternal, leavesFolder, linkTargets } from './skill-text.js'

/** The checks of the instruction-language aspect, which a skill is checked against only when it opts in. */
export const instructionChecks = [
	{
		id: 'INL-1',
		statement:
			'Each file of the skill that opts in to the instruction language (`SKILL.md`, and a file under `references/`) parses into a model, every id it declares is a name, and every short key it declares is a name, declared once, for one whole target.',
	},
	{
		id: 'INL-2',
		statement:
			'In a file that opts in, no bold ID is used twice under one parent, no two entries get the same address, and an entry id that equals the id of a nested section of its address is also a duplicate.',
	},
	{
		id: 'INL-3',
		statement: 'In a file that opts in, no edge names an address that matches more than one section or entry.',
	},
	{
		id: 'INL-4',
		statement:
			'In a file that opts in, every edge resolves to a file, a section, an entry, or a reference, and every file it declares a short key for is there.',
	},
	{
		id: 'INL-5',
		statement: 'A `SKILL.md` that opts in and routes to command files declares a section with the id `commands`.',
	},
	{
		id: 'INL-6',
		statement:
			'A `SKILL.md` that opts in, for a skill that has an eval suite, declares a section with the id `done-when`.',
	},
	{
		id: 'INL-7',
		severity: 'warning',
		statement:
			'Each file of the skill that opts in is in canonical form, or `skill check` warns and names `instruction format`.',
	},
	{
		id: 'INL-8',
		severity: 'warning',
		statement:
			'In a file that opts in, a section, an entry, or the file root that links to a file or a section its `depends` does not list is a warning.',
	},
] as const

/** The problems of the ids and the short keys a file declares, which INL-1 reports. */
const parseCodes: readonly InstructionCheckProblem['code'][] = [
	'invalid-id',
	'repeated-declaration',
	'duplicate-short-key',
	'invalid-short-key',
	'invalid-declaration',
	'import-version',
]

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
	return typeof metadata === 'object' && metadata !== null && 'ail' in metadata
}

/** The files that opt in, and, for `SKILL.md`, whether it declares the opt-in. Read once per check. */
function optedIn(skill: SkillFiles) {
	const found: { file: string; text: string }[] = []
	for (const file of candidates(skill)) {
		const text = textOf(skill, file)
		if (text === undefined) continue
		// A file that writes a declaration twice has no model though it may opt in (instruction-model/imports R5).
		const meant = parseInstructionFile(text, file) || findRepeatedDeclaration(text)
		if (meant || (file === 'SKILL.md' && declaresOptIn(skill))) found.push({ file, text })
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

function result(id: string, problems: Problem[]): CheckOutcome {
	if (problems.length === 0) return { id, status: 'pass' }
	return {
		id,
		status: 'fail',
		message: problems.map((problem) => problem.message).join('; '),
		file: (problems[0] as Problem).file,
	}
}

/** A coupling link: a relative file, a `#address`, or `path#address`. URLs, mailto, and absolute paths are not. */
function couplingTarget(target: string): boolean {
	return (
		target !== '' && !isExternal(target) && !isUrl(target) && !/^mailto:/i.test(target) && !target.startsWith('ref:')
	)
}

/** The file and optional address a coupling link or a `depends` item names, resolved against `from`. */
function named(from: string, target: string): { path: string; id?: string } | undefined {
	if (!couplingTarget(target)) return undefined
	const hash = target.indexOf('#')
	const file = hash < 0 ? target : target.slice(0, hash)
	const id = hash < 0 ? undefined : target.slice(hash + 1)
	if (id === '') return undefined
	return { path: file === '' ? from : pathFrom(from, file), ...(id === undefined ? {} : { id }) }
}

/** Whether a `depends` item declares the link: the same file, and the section when the link names one, or the file as a whole. */
function declares(edge: InstructionEdge, link: { path: string; id?: string }): boolean {
	if (edge.parsed.kind !== 'path' || edge.path !== link.path) return false
	const hash = edge.target.indexOf('#')
	const id = hash < 0 ? undefined : edge.target.slice(hash + 1)
	return id === undefined || (link.id !== undefined && id === link.id)
}

function textOfRanges(text: string, ranges: InstructionRange[], skip: InstructionRange[]): string {
	const pieces: string[] = []
	for (const range of ranges) {
		let at = range.start
		const cuts = skip
			.filter((cut) => cut.end > range.start && cut.start < range.end)
			.sort((left, right) => left.start - right.start)
		for (const cut of cuts) {
			const from = Math.max(cut.start, range.start)
			const to = Math.min(cut.end, range.end)
			if (from > at) pieces.push(text.slice(at, from))
			at = Math.max(at, to)
		}
		if (at < range.end) pieces.push(text.slice(at, range.end))
	}
	return pieces.join('\n')
}

function lineOf(text: string, ranges: InstructionRange[], target: string): number {
	const needle = `](${target}`
	for (const range of ranges) {
		const slice = text.slice(range.start, range.end)
		const at = slice.indexOf(needle)
		if (at >= 0) return range.startLine + slice.slice(0, at).split('\n').length - 1
	}
	return ranges[0]?.startLine ?? 1
}

/** Coupling links of one owner that its `depends` does not list. */
function undeclared(
	file: string,
	text: string,
	from: string,
	ranges: InstructionRange[],
	skip: InstructionRange[],
	edges: InstructionEdge[],
): Problem[] {
	const owned = textOfRanges(text, ranges, skip)
	const problems: Problem[] = []
	for (const target of linkTargets(owned)) {
		const link = named(from, target)
		if (!link) continue
		if (edges.some((edge) => declares(edge, link))) continue
		problems.push({
			file,
			message: `${file}:${lineOf(text, ranges, target)}: link \`${target}\` is not listed in \`depends\``,
		})
	}
	return problems
}

function couplingProblems(file: string, text: string, model: InstructionModel): Problem[] {
	const source = text.replace(/\r\n/g, '\n')
	const entries = model.entries ?? []
	const skip = entries.map((entry) => entry.range)
	// A section with no id declares for the text its owner has: the nearest section with an id above it, or the root.
	const declaredIn = (ranges: InstructionRange[]) =>
		model.edges.filter(({ section, entry }) => {
			const start = section === undefined ? undefined : model.sections[section]?.range.start
			return entry === undefined && start !== undefined && ranges.some((one) => one.start <= start && start < one.end)
		})
	const problems = undeclared(file, source, file, model.owned.root, skip, [
		...model.edges.filter((edge) => edge.section === undefined && edge.entry === undefined),
		...declaredIn(model.owned.root),
	])
	for (const owned of model.owned.sections) {
		problems.push(...undeclared(file, source, file, owned.ranges, skip, declaredIn(owned.ranges)))
	}
	for (const [index, entry] of entries.entries()) {
		problems.push(
			...undeclared(
				file,
				source,
				file,
				[entry.range],
				[],
				model.edges.filter((edge) => edge.entry === index),
			),
		)
	}
	return problems
}

/**
 * Whether the declaration a problem reports names a file that is there, outside the skill's folder. A file no run loads may
 * declare one, and SHP-8 reports the others (instruction-model/imports R17).
 */
function declaresOutsideFile(
	skill: SkillFiles,
	model: InstructionModel | undefined,
	problem: InstructionCheckProblem,
): boolean {
	const path = model?.declarations?.find(
		(one) => one.line === problem.line && problem.message === missingDeclaredFile(one).message,
	)?.path
	if (path === undefined) return false
	return path.startsWith('/') ? existsSync(path) : leavesFolder(path) && existsSync(join(skill.folder, path))
}

/**
 * INL-1 to INL-8, the instruction-language aspect's script checks, for a skill that opts in. The structural problems
 * come from `checkInstructionFile`, the check behind `instruction check`; this only sorts them under the ids, and adds the
 * two things the profile requires of `SKILL.md`: a `commands` section when it routes to command files, and a
 * `done-when` section when the skill has an eval suite. INL-7 warns when an opted-in file is not in canonical form.
 * INL-8 warns when a coupling link is not listed in `depends`.
 */
export function checkInstructionLanguage(
	skill: SkillFiles,
	/** The file a run reads an `asset:` target from; without it an edge to an asset stays unchecked. */
	assetFile?: (name: string) => string | undefined,
): CheckOutcome[] {
	const assets = assetFile && ((name: string) => assetFile(name) !== undefined)
	const files = optedIn(skill)
	const parse: Problem[] = []
	const duplicates: Problem[] = []
	const ambiguous: Problem[] = []
	const unresolved: Problem[] = []
	const lookup: InstructionFileLookup = (path) => {
		if (!skill.files.includes(path)) return undefined
		const text = textOf(skill, path)
		return text === undefined || !/\.mdx?$/i.test(path) ? { model: undefined } : instructionLookup(text, path)
	}
	const at = (file: string, problem: InstructionCheckProblem) => ({
		file,
		message: `${file}:${problem.line}: ${problem.message}`,
	})
	for (const { file, text } of files) {
		const checked = checkInstructionFile(text, file, lookup, { assets })
		if (!checked.optedIn) {
			parse.push({ file, message: `${file} declares the instruction language and does not parse into a model` })
			continue
		}
		const model = checked.failing.length > 0 ? parseInstructionFile(text, file) : undefined
		for (const problem of checked.failing) {
			if (parseCodes.includes(problem.code)) parse.push(at(file, problem))
			else if (problem.code === 'missing-declared-file' && declaresOutsideFile(skill, model, problem)) continue
			else if (problem.code === 'duplicate-id') duplicates.push(at(file, problem))
			else if (problem.reason === 'ambiguous') ambiguous.push(at(file, problem))
			else unresolved.push(at(file, problem))
		}
	}
	const outcomes = [
		result('INL-1', parse),
		result('INL-2', duplicates),
		result('INL-3', ambiguous),
		result('INL-4', unresolved),
	]
	const own = files.find(({ file }) => file === 'SKILL.md')
	const model = own ? parseInstructionFile(own.text, 'SKILL.md') : undefined
	const repeated = own && !model ? findRepeatedDeclaration(own.text) : undefined
	const unread = repeated && `\`SKILL.md\` cannot be read: ${repeated.message}`
	const has = (id: string) => model?.sections.some((item) => item.id === id) ?? false
	const required = (id: string, needed: boolean, section: string, why: string): CheckOutcome => {
		if (!model) return { id, status: 'skipped', message: unread ?? '`SKILL.md` does not opt in' }
		if (!needed) return { id, status: 'skipped', message: why }
		return has(section)
			? { id, status: 'pass' }
			: {
					id,
					status: 'fail',
					file: 'SKILL.md',
					message: `\`SKILL.md\` has no section with the id \`${section}\`; name a heading so that its anchor is that id`,
				}
	}
	outcomes.push(
		required('INL-5', routesToCommands(skill), 'commands', 'the skill does not route to command files'),
		required('INL-6', hasEvalSuite(skill), 'done-when', 'the skill has no eval suite'),
	)
	const drifted: Problem[] = []
	for (const { file, text } of files) {
		const formatted = formatInstructionFile(text, file, lookup, assets)
		if (formatted.status === 'formatted')
			drifted.push({
				file,
				message: `${file} is not in canonical form; run \`instruction format ${file}\``,
			})
	}
	outcomes.push(result('INL-7', drifted))
	const undeclaredLinks: Problem[] = []
	for (const { file, text } of files) {
		const model = parseInstructionFile(text, file)
		if (!model) continue
		undeclaredLinks.push(...couplingProblems(file, text, model))
	}
	outcomes.push(result('INL-8', undeclaredLinks))
	return outcomes
}
