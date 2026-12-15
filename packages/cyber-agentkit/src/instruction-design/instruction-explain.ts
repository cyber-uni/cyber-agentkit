import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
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
import {
	type CaseDefinition,
	type InputOptions,
	type ScopeClosures,
	type ScopeInputs,
	scopeClosures,
} from '../skill-design/input-hashes.js'
import { criteriaItems, inSkill, readSkill, type SkillFiles } from '../skill-design/skill-files.js'

/**
 * `instruction explain`: what each section of an opted-in instruction file reads directly, what it reaches, what
 * depends on it, and what a change to it would make stale; and for an eval case of a skill, everything its scope reads,
 * as `skill test` hashes it. It reads files and changes none.
 */

/** One part of a file root as `skill test` names it as an input, and the scopes that read it. */
export type RootPart = { input: string; scopes: string[] }

/**
 * What a change to a section or a file root would make stale. `sections` come from the edges; in a skill, `scopes` are
 * those that read it and `cases` the cases of those scopes, with every case whose own definition holds the file, which
 * are also in `ownDefinition`. For a file root, `parts` breaks the scopes down by the part of the root each reads.
 * `byHeading` names the scopes counted only because they read a reference by its `##` headings, which may list more.
 */
export type StaleFacts = {
	sections: string[]
	scopes?: string[]
	cases?: string[]
	/** The cases whose own definition (R180: its files folder, setup script, or stubs) holds the file. */
	ownDefinition?: string[]
	/**
	 * The scopes counted only because they read a reference the file answers by its `##` headings (a skill that does not
	 * opt in): those parts do not map to ids, so the scope is counted though it may not read the section.
	 */
	byHeading?: string[]
	parts?: RootPart[]
}

/** One section's facts as explain gives them, with the scopes and cases a change to it would make stale in a skill. */
export type ExplainedSection = Omit<SectionFacts, 'stale'> & {
	heading?: string
	stale: StaleFacts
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
	/** The inputs that are a file or named reference read whole: an edit anywhere in it stales the case. */
	whole: string[]
	/** The inputs that are an opted-in file or named reference read at its root only, not its sections with an id. */
	rootOnly: string[]
	/** Each edge the scope walked that did not resolve, one line each, sorted. */
	unresolved: string[]
	/** The case's own definition, which `skill test` hashes with the case (R180): its entry, rubrics, and files. */
	definition: CaseDefinition
	/**
	 * With `--section`: the section the address names, whether the scope reads it, and whether the file is in the case's
	 * own files, which the case hashes with its definition.
	 */
	section?: { name: string; inClosure: boolean; ownDefinition: boolean; byHeading?: true }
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
	/** The files a run reads a named reference from, so a file a reference resolves from is known by its name too. */
	sourcesOf?: ((name: string) => readonly string[]) | undefined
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

/** The input names a file root is read under: the file and each name it goes by, such as `reference <name>`. */
type Labels = readonly string[]

/**
 * The inputs of a scope that are a part of the root of a file known by `labels`: the file read whole or at its root, or
 * a part outside its sections, such as `SKILL.md front matter` or `SKILL.md root text`; for `SKILL.md`, also the
 * `description` and `argument-hint` the trigger scope reads.
 */
function rootParts(scope: ScopeInputs, labels: Labels): string[] {
	const skillFile = labels[0] === 'SKILL.md'
	return Object.keys(scope.inputs).filter(
		(input) =>
			labels.some((label) => input === label || input.startsWith(`${label} `)) ||
			(skillFile && (input === 'description' || input === 'argument-hint')),
	)
}

/**
 * Whether a scope reads the section at `idPath` of a file known by `labels`: `exact` when it reads the file whole, or an
 * input names the section or a section above it; `by-heading` when it only reads a reference the file answers split by
 * its `##` headings (a skill that does not opt in), whose parts do not map to ids. That counts as read, since listing
 * more is safe and leaving one out is not, and the output says it may list more.
 */
function sectionRead(scope: ScopeInputs, labels: Labels, idPath: string): 'exact' | 'by-heading' | undefined {
	const inputs = Object.keys(scope.inputs)
	if (
		labels.some((label) => scope.whole.includes(label) || inputs.some((input) => covers(input, `${label}#${idPath}`)))
	)
		return 'exact'
	return labels.some((label) => inputs.some((input) => input.startsWith(`${label} ## `))) ? 'by-heading' : undefined
}

/** The real path of a file, so two names of one file compare equal; the path itself when it cannot be read. */
function realPath(path: string): string {
	try {
		return realpathSync(path)
	} catch {
		return resolve(path)
	}
}

/**
 * The names the file goes by in the skill: its path in the skill, then `reference <name>` for each named reference a
 * run reads from it, among the references the scopes read and the edges of the skill's files name.
 */
function labelsOf(request: ExplainRequest, rel: string, closures: ScopeClosures | undefined, models: Models): string[] {
	const { sourcesOf } = request
	if (!sourcesOf) return [rel]
	const names = new Set<string>()
	for (const scope of Object.values(closures?.scopes ?? {}))
		for (const input of Object.keys(scope.inputs)) {
			const found = /^reference ([^\s#]+)/.exec(input)
			if (found) names.add(found[1] as string)
		}
	for (const file of models.files) for (const edge of file.edges) if (edge.reference) names.add(edge.reference)
	const own = realPath(request.path)
	const aliases = [...names]
		.sort()
		.filter((name) => sourcesOf(name).some((path) => realPath(path) === own))
		.map((name) => `reference ${name}`)
	return [rel, ...aliases]
}

/** The cases whose own files hold the file, sorted. */
function owningCases(closures: ScopeClosures, path: string): string[] {
	const own = realPath(path)
	return Object.entries(closures.owned)
		.filter(([, paths]) =>
			paths.some((item) => {
				const step = relative(realPath(item), own)
				return step === '' || (!step.startsWith('..') && !isAbsolute(step))
			}),
		)
		.map(([id]) => id)
		.sort()
}

function closuresOf(request: ExplainRequest): ScopeClosures | ExplainFailure {
	const skill = request.skill as SkillFiles
	// The criteria a case with no `criteria` of its own tests, as `skill test` takes them.
	const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
	const read = scopeClosures(skill, request.inputs ?? {}, criteria)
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
	if (request.case !== undefined) return explainCase(request, rel, model, models)
	if (!model) return notOptedIn(request)
	let only: number | undefined
	if (request.section !== undefined) {
		const found = sectionOf(request, model, request.section)
		if (typeof found !== 'number') return found
		only = found
	}
	const closures = skill ? closuresOf(request) : undefined
	const read = closures && !('problem' in closures) ? closures : undefined
	const labels = labelsOf(request, rel, read, models)
	const facts = sectionDependencies(model, models.files, (key) => models.model(key), labels.slice(1))
	const ownDefinition = read ? owningCases(read, request.path) : []
	const sections = facts
		.filter((item) => only === undefined || item.section === only)
		.map(({ stale, ...item }): ExplainedSection => {
			const section = item.section === undefined ? undefined : model.sections[item.section]
			const heading = section?.heading
			if (!read) return { ...item, ...(heading === undefined ? {} : { heading }), stale: { sections: stale } }
			const scopeEntries = Object.entries(read.scopes)
			const parts =
				section === undefined
					? [...new Set(scopeEntries.flatMap(([, scope]) => rootParts(scope, labels)))].sort().map((input) => ({
							input,
							scopes: scopeEntries
								.filter(([, scope]) => input in scope.inputs)
								.map(([name]) => name)
								.sort(),
						}))
					: undefined
			const reads = (scope: ScopeInputs) => sectionRead(scope, labels, section?.idPath as string)
			const scopes = parts
				? [...new Set(parts.flatMap((part) => part.scopes))].sort()
				: scopeEntries
						.filter(([, scope]) => reads(scope))
						.map(([name]) => name)
						.sort()
			const byHeading = parts
				? []
				: scopeEntries
						.filter(([, scope]) => reads(scope) === 'by-heading')
						.map(([name]) => name)
						.sort()
			const cases = [
				...new Set([
					...Object.entries(read.scopeOf)
						.filter(([, scope]) => scopes.includes(scope))
						.map(([id]) => id),
					...ownDefinition,
				]),
			].sort()
			return {
				...item,
				...(heading === undefined ? {} : { heading }),
				stale: {
					sections: stale,
					scopes,
					cases,
					...(ownDefinition.length ? { ownDefinition } : {}),
					...(byHeading.length ? { byHeading } : {}),
					...(parts ? { parts } : {}),
				},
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
	models: Models,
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
		const idPath = model.sections[found]?.idPath as string
		const read = sectionRead(scope, labelsOf(request, rel, closures, models), idPath)
		section = {
			name: `${rel}#${idPath}`,
			inClosure: read !== undefined,
			...(read === 'by-heading' ? { byHeading: true as const } : {}),
			ownDefinition: owningCases(closures, request.path).includes(name),
		}
	}
	return {
		file: request.file,
		skill: skill.folderName,
		case: name,
		scope: scopeName,
		inputs: Object.keys(scope.inputs).sort(),
		whole: scope.whole,
		rootOnly: scope.root,
		unresolved: scope.unresolved,
		definition: closures.definitions[name] as CaseDefinition,
		...(section ? { section } : {}),
		...(model ? { model } : {}),
	}
}

const list = (names: string[]) => (names.length ? names.join(', ') : 'none')

/** The words for what `skill test` hashes with a case, beside its scope's inputs (R180). */
const ownDefinitionWords = "the case's own definition, which skill test hashes with the case:"

/** The words for a scope counted because it reads a reference by its `##` headings, which may list more. */
const byHeadingWords =
	'may list more: the scope reads the reference this file answers by its ## headings, which do not map to ids'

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
	const { sections, scopes, cases, ownDefinition, byHeading, parts } = item.stale
	const staleNothing = !sections.length && !scopes?.length && !cases?.length
	// Said only when it is true: nothing it reads, and nothing, section, scope, or case, that would go stale.
	if (!item.reads.length && !item.dependedOnBy.length && staleNothing)
		lines.push('  no edge, and nothing depends on it')
	else {
		if (item.reads.length) lines.push('  reads directly:', ...item.reads.map((read) => `    ${readLine(read, model)}`))
		else lines.push('  reads directly: none')
		lines.push(`  reaches: ${list(item.reaches)}`, `  depended on by: ${list(item.dependedOnBy)}`)
	}
	const stale = [
		...(sections.length ? [`    sections: ${sections.join(', ')}`] : []),
		...(scopes?.length ? [`    scopes: ${scopes.join(', ')}`] : []),
		...(byHeading?.length ? [`      ${byHeading.join(', ')}: ${byHeadingWords}`] : []),
		...(cases?.length ? [`    cases: ${cases.join(', ')}`] : []),
		...(ownDefinition?.length
			? [
					`      ${ownDefinition.join(', ')}: the file is part of ${ownDefinitionWords.slice(0, -1)}, not something its scope reads`,
				]
			: []),
		...(parts?.length
			? ['    by part of the file root:', ...parts.map((part) => `      ${part.input}: ${part.scopes.join(', ')}`)]
			: []),
	]
	lines.push(stale.length ? '  a change would make stale:' : '  a change would make stale: nothing', ...stale)
	return lines
}

/** The text report of an explanation: plain, sorted, and the same each time for the same files. */
export function explainText(explained: SectionsExplanation | CaseExplanation): string {
	if ('case' in explained) {
		const lines = [
			`case ${explained.case} of the skill ${explained.skill}, scope ${explained.scope}: ${explained.inputs.length} inputs (marked [whole] when read whole, [root only] when read outside its sections with an id)`,
			...explained.inputs.map(
				(name) =>
					`  ${name}${explained.whole.includes(name) ? ' [whole]' : explained.rootOnly.includes(name) ? ' [root only]' : ''}`,
			),
			explained.unresolved.length ? 'edges that did not resolve:' : 'edges that did not resolve: none',
			...explained.unresolved.map((line) => `  ${line}`),
		]
		const { definition } = explained
		lines.push(
			ownDefinitionWords,
			`  its entry in ${definition.entry}`,
			`  the rubrics it tests, in evals/evals.yaml: ${list(definition.rubrics)}`,
			...(definition.files === undefined ? [] : [`  its files folder ${definition.files}`]),
			...(definition.setup === undefined ? [] : [`  its setup script ${definition.setup}`]),
			...(definition.stubs.length ? [`  its stubs, named in its entry: ${definition.stubs.join(', ')}`] : []),
		)
		if (explained.section)
			lines.push(
				`section ${explained.section.name}: ${explained.section.inClosure ? 'in the closure' : 'not in the closure'}${explained.section.ownDefinition ? `; the file is part of ${ownDefinitionWords.slice(0, -1)}` : ''}${explained.section.byHeading ? `; ${byHeadingWords}` : ''}`,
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
