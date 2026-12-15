import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import type { InstructionModel } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { isUrl, resolveInstructionEdges } from '../instruction-language/resolve-edges.js'
import { matchSection } from '../instruction-language/section-address.js'
import {
	covers,
	type SectionFacts,
	type SectionRead,
	sectionDependencies,
} from '../instruction-language/section-dependencies.js'
import { declaredLoads } from '../references/reference-loads.js'
import { skillModels } from '../skill-design/dependency-closure.js'
import { type InputOptions, type ScopeClosures, type ScopeInputs, scopeClosures } from '../skill-design/input-hashes.js'
import { inSkill, readSkill, type SkillFiles } from '../skill-design/skill-files.js'

/**
 * `instruction explain`: what each section of an opted-in instruction file reads directly, what it reaches, what
 * depends on it, and what a change to it would make stale; and for an eval case of a skill, everything its scope reads,
 * as `skill test` hashes it. It reads files and changes none.
 */

/** One section's facts as explain gives them, with the scopes and cases a change to it would make stale in a skill. */
export type ExplainedSection = Omit<SectionFacts, 'stale'> & {
	heading?: string
	stale: { sections: string[]; scopes?: string[]; cases?: string[] }
}

/** The explanation of a file's sections (UC1, UC2): its model, and the facts of each section beside it. */
export type SectionsExplanation = {
	file: string
	/** The skill the file belongs to, by its folder's name; absent for a file of no skill. */
	skill?: string
	/** Why the skill's evals cannot be read, when they cannot; its sections then name no scope or case. */
	evals?: { problem: string }
	model: InstructionModel
	sections: ExplainedSection[]
}

/** The explanation of an eval case (UC3): every input its scope reads, as `skill test` names it. */
export type CaseExplanation = {
	file: string
	skill: string
	case: string
	scope: string
	/** The names of the inputs `skill test` hashes for the scope, sorted. */
	inputs: string[]
	/** Each edge the scope walked that did not resolve, one line each, sorted. */
	unresolved: string[]
	/** With `--section`: the section the address names, and whether the scope reads it. */
	section?: { name: string; inClosure: boolean }
	/** The file's model, when it opts in. */
	model?: InstructionModel
}

export type ExplainFailure = {
	code:
		| 'not-opted-in'
		| 'section-not-found'
		| 'section-ambiguous'
		| 'no-skill'
		| 'unknown-case'
		| 'no-cases'
		| 'evals-invalid'
	problem: string
	/** The full id path of each match, for `section-ambiguous`. */
	paths?: string[]
}

export type ExplainRequest = {
	/** The file as the person named it, for messages. */
	file: string
	/** Its absolute path. */
	path: string
	text: string
	section?: string | undefined
	case?: string | undefined
	/** The skill the file belongs to, from `skillOfFile`. */
	skill?: SkillFiles | undefined
	/** How a run of the skill resolves its named references, as `skill test` takes them. */
	inputs?: InputOptions | undefined
}

/**
 * The skill a file belongs to: the nearest folder above it, itself included, that holds a `SKILL.md` and lists the
 * file among its files; the walk stops at a folder that holds `.git`. Undefined when there is none.
 */
export function skillOfFile(path: string): SkillFiles | undefined {
	let folder = dirname(path)
	for (;;) {
		if (existsSync(join(folder, 'SKILL.md'))) {
			const skill = readSkill(folder)
			if (skill?.files.includes(inSkill(skill, path))) return skill
		}
		const parent = dirname(folder)
		if (parent === folder || existsSync(join(folder, '.git'))) return undefined
		folder = parent
	}
}

type Models = {
	model: (key: string) => InstructionModel | undefined
	files: InstructionModel[]
}

/** The models of a skill's files and named references, resolved as `skill test` resolves them. */
function skillFileModels(skill: SkillFiles, inputs: InputOptions): Models {
	const declared = new Set(declaredLoads(skill.frontmatter)?.names ?? [])
	const models = skillModels(skill, inputs.resolve, { folderOf: inputs.folderOf, declared })
	const files = skill.files
		.filter((path) => /\.mdx?$/i.test(path) && !path.startsWith('evals/'))
		.flatMap((path) => models.model(path) ?? [])
	return { model: models.model, files }
}

/** The models of the files beside a file of no skill, read relative to its folder; a named reference is not looked up. */
function folderModels(folder: string): Models {
	const parsed = new Map<string, InstructionModel | undefined>()
	const exists = (key: string) => {
		const file = join(folder, key)
		return !key.startsWith('ref:') && existsSync(file) && statSync(file).isFile()
	}
	const parse = (key: string) => {
		if (!parsed.has(key))
			parsed.set(key, exists(key) ? parseInstructionFile(readFileSync(join(folder, key), 'utf8'), key) : undefined)
		return parsed.get(key)
	}
	const resolved = new Map<string, InstructionModel | undefined>()
	const model = (key: string) => {
		if (!resolved.has(key)) {
			const found = parse(key)
			resolved.set(
				key,
				found && resolveInstructionEdges(found, (target) => (exists(target) ? { model: parse(target) } : undefined)),
			)
		}
		return resolved.get(key)
	}
	return { model, files: [] }
}

/**
 * Whether a scope reads the named section, or the root of the file when `name` is the file's path: it reads the file
 * whole, or an input names the section or a section above it. A file's root is also read by an input that names a part
 * of it, such as `SKILL.md front matter` or `SKILL.md root text`.
 */
function scopeReads(scope: ScopeInputs, file: string, name: string): boolean {
	if (scope.whole.includes(file)) return true
	return Object.keys(scope.inputs).some(
		(input) => covers(input, name) || (name === file && input.startsWith(`${file} `)),
	)
}

function closuresOf(request: ExplainRequest): ScopeClosures | ExplainFailure {
	const read = scopeClosures(request.skill as SkillFiles, request.inputs ?? {})
	return 'problem' in read ? { code: read.code, problem: read.problem } : read
}

/** Finds the section an address names in a model, or why it cannot, as `instruction find` does. */
function sectionOf(request: ExplainRequest, model: InstructionModel, address: string): number | ExplainFailure {
	const match = matchSection(model.sections, address)
	if (match.status === 'found') return match.index
	if (match.status === 'ambiguous')
		return {
			code: 'section-ambiguous',
			problem: `the address ${address} matches more than one section of ${request.file}`,
			paths: match.paths,
		}
	return { code: 'section-not-found', problem: `no section of ${request.file} matches the address ${address}` }
}

const notOptedIn = (request: ExplainRequest): ExplainFailure => ({
	code: 'not-opted-in',
	problem: `${request.file} does not opt in to the instruction language, so it has no model to explain`,
})

/** Explains a file's sections, one section, or an eval case, from the file's model and, in a skill, its scopes. */
export function explainInstruction(request: ExplainRequest): SectionsExplanation | CaseExplanation | ExplainFailure {
	const { skill } = request
	const rel = skill ? inSkill(skill, request.path) : basename(request.path)
	const models = skill ? skillFileModels(skill, request.inputs ?? {}) : folderModels(dirname(request.path))
	const model = models.model(rel)
	if (request.case !== undefined) return explainCase(request, rel, model)
	if (!model) return notOptedIn(request)
	let only: number | undefined
	if (request.section !== undefined) {
		const found = sectionOf(request, model, request.section)
		if (typeof found !== 'number') return found
		only = found
	}
	const closures = skill ? closuresOf(request) : undefined
	const facts = sectionDependencies(model, models.files, (key) => models.model(key))
	const sections = facts
		.filter((item) => only === undefined || item.section === only)
		.map(({ stale, ...item }): ExplainedSection => {
			const heading = item.section === undefined ? undefined : model.sections[item.section]?.heading
			const scopes =
				closures && !('problem' in closures)
					? Object.entries(closures.scopes)
							.filter(([, scope]) => scopeReads(scope, rel, item.name))
							.map(([name]) => name)
							.sort()
					: undefined
			const cases =
				scopes && closures && !('problem' in closures)
					? Object.entries(closures.scopeOf)
							.filter(([, scope]) => scopes.includes(scope))
							.map(([id]) => id)
							.sort()
					: undefined
			return {
				...item,
				...(heading === undefined ? {} : { heading }),
				stale: { sections: stale, ...(scopes ? { scopes } : {}), ...(cases ? { cases } : {}) },
			}
		})
	return {
		file: request.file,
		...(skill ? { skill: skill.folderName } : {}),
		...(closures && 'problem' in closures ? { evals: { problem: closures.problem } } : {}),
		model,
		sections,
	}
}

function explainCase(
	request: ExplainRequest,
	rel: string,
	model: InstructionModel | undefined,
): CaseExplanation | ExplainFailure {
	const { skill } = request
	if (!skill)
		return {
			code: 'no-skill',
			problem: `${request.file} belongs to no skill: no folder above it holds a SKILL.md that lists it, so it has no eval cases`,
		}
	const closures = closuresOf(request)
	if ('problem' in closures) return closures
	const name = request.case as string
	const scopeName = closures.scopeOf[name]
	const scope = scopeName === undefined ? undefined : closures.scopes[scopeName]
	if (scopeName === undefined || !scope)
		return {
			code: 'unknown-case',
			problem: `no case ${name} in the skill ${skill.folderName}; the cases are ${Object.keys(closures.scopeOf).sort().join(', ')}`,
		}
	let section: CaseExplanation['section']
	if (request.section !== undefined) {
		if (!model) return notOptedIn(request)
		const found = sectionOf(request, model, request.section)
		if (typeof found !== 'number') return found
		const sectionName = `${rel}#${model.sections[found]?.idPath}`
		section = { name: sectionName, inClosure: scopeReads(scope, rel, sectionName) }
	}
	return {
		file: request.file,
		skill: skill.folderName,
		case: name,
		scope: scopeName,
		inputs: Object.keys(scope.inputs).sort(),
		unresolved: scope.unresolved,
		...(section ? { section } : {}),
		...(model ? { model } : {}),
	}
}

const list = (names: string[]) => (names.length ? names.join(', ') : 'none')

/** How one edge a section declares reads: where it leads, or why it leads nowhere, with the model's own message. */
function readLine(read: SectionRead, model: InstructionModel): string {
	if (isUrl(read.target)) return `line ${read.line}: ${read.target} (a URL, not followed)`
	if (read.leadsTo !== undefined) return `line ${read.line}: ${read.target} -> ${read.leadsTo}`
	if (read.status === 'unchecked') return `line ${read.line}: ${read.target}: not checked`
	const problem = model.problems.find(
		(item) => item.code === 'unresolved-edge' && item.line === read.line && item.message.includes(`\`${read.target}\``),
	)
	return `line ${read.line}: ${read.target}: unresolved, ${problem?.message ?? read.reason ?? 'it names nothing'}`
}

function sectionText(item: ExplainedSection, model: InstructionModel): string[] {
	const lines = [item.section === undefined ? `${item.name} (file root)` : `${item.name} (${item.heading})`]
	if (!item.reads.length && !item.dependedOnBy.length) lines.push('  no edge, and nothing depends on it')
	else {
		if (item.reads.length) lines.push('  reads directly:', ...item.reads.map((read) => `    ${readLine(read, model)}`))
		else lines.push('  reads directly: none')
		lines.push(`  reaches: ${list(item.reaches)}`, `  depended on by: ${list(item.dependedOnBy)}`)
	}
	const { sections, scopes, cases } = item.stale
	const stale = [
		...(sections.length ? [`    sections: ${sections.join(', ')}`] : []),
		...(scopes?.length ? [`    scopes: ${scopes.join(', ')}`] : []),
		...(cases?.length ? [`    cases: ${cases.join(', ')}`] : []),
	]
	lines.push(stale.length ? '  a change would make stale:' : '  a change would make stale: nothing', ...stale)
	return lines
}

/** The text report of an explanation: plain, sorted, and the same each time for the same files. */
export function explainText(explained: SectionsExplanation | CaseExplanation): string {
	if ('case' in explained) {
		const lines = [
			`case ${explained.case} of the skill ${explained.skill}, scope ${explained.scope}: ${explained.inputs.length} inputs`,
			...explained.inputs.map((name) => `  ${name}`),
			explained.unresolved.length ? 'edges that did not resolve:' : 'edges that did not resolve: none',
			...explained.unresolved.map((line) => `  ${line}`),
		]
		if (explained.section)
			lines.push(
				`section ${explained.section.name}: ${explained.section.inClosure ? 'in the closure' : 'not in the closure'}`,
			)
		return `${lines.join('\n')}\n`
	}
	const head = explained.skill
		? explained.evals
			? `${explained.model.path}: in the skill ${explained.skill}, whose evals cannot be read (${explained.evals.problem}), so no scope or case`
			: `${explained.model.path}: in the skill ${explained.skill}`
		: `${explained.model.path}: in no skill, so no scope or case`
	const lines = [head, ...explained.sections.flatMap((item) => sectionText(item, explained.model))]
	return `${lines.join('\n')}\n`
}
