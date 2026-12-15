import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'
import type { InstructionRange } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import type { InstalledPlugin } from '../plugins/installed-plugins.js'
import { defaultLayer, type ReferenceLayer, type ReferenceLayers } from '../references/reference-layers.js'
import { backtickedNames, declaredLoads, loadsIn, withoutFences } from '../references/reference-loads.js'
import { type ResolvedReference, resolveReference } from '../references/resolve-reference.js'
import { behavioralPart } from './case-fields.js'
import {
	bodyStartOf,
	type Closure,
	closureOf,
	edgesIn,
	isBuiltScript,
	modelText,
	outsideText,
	type Reach,
	rootRangesOf,
	skillModels,
	stripComments,
} from './dependency-closure.js'
import {
	type EvalSuite,
	readEvalSuite,
	rootScope,
	type SuiteCase,
	type SuiteProblem,
	suiteCases,
	triggerScope,
} from './eval-suite.js'
import { dependencySkillFolders } from './plugin-load.js'
import { walkReference } from './reference-walk.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { findSkillPlugin, pluginSkills } from './skill-plugin.js'
import { inOwnFolder, isExternal, leavesFolder, linkTargets, plainPaths, resolveIn } from './skill-text.js'
import { type Stub, stubFiles, stubFolders, stubReplies } from './stub-skill.js'
import type { InputHashes } from './test-result.js'
import type { EvalsFile } from './verification-checks.js'

/**
 * The inputs of each scope of a skill's evals, and each case's own definition, hashed (R178 to R180), so an expected
 * entry records what it was recorded against and a later change shows it stale (K12). Every input is derived from the
 * files the skill already has, never declared:
 *
 * - An instructions file's scope (`references/<name>.md` with an eval folder `evals/<name>/`): that file, every file it
 *   links or names and every named reference it loads, what each of those reaches in turn, its eval folder, and the
 *   shared part of `SKILL.md`: its front matter but the description, and its body but the router table's rows. A row
 *   belongs to the scope of the instructions file it links.
 * - The root scope: `SKILL.md`'s front matter but the description, its body but the router table's rows, what that
 *   reaches (never the instructions files the rows link), and the files of `evals/` no case and no eval folder owns.
 * - The trigger scope: the description, and the descriptions of the other skills a run loads, those of the skill's own
 *   plugin and of the plugins it depends on (#411).
 * - A named reference with `##` sections: the text before its first section, and each section the scope's own text
 *   names by its heading (#416); every section when it names none. A reference with no sections counts whole.
 * - Every scope: the settings `evals/evals.yaml` gives every case, such as `runs` and `threshold`.
 *
 * Built scripts are no input; they are hashed apart, to be reported (R179).
 */

/** Whitespace and line wrapping are not changes (R179): every run of whitespace reads as one space. */
const normalized = (text: string) => text.replace(/\s+/g, ' ').trim()

/** One input's hash, of its text normalized. */
const hashText = (text: string) => `sha256:${createHash('sha256').update(normalized(text)).digest('hex')}`

/** A hash over named parts, each normalized, so a part cannot run into the next. */
function hashOf(parts: [string, string][]): string {
	const hash = createHash('sha256')
	for (const [name, text] of parts) hash.update(`\0${name}\0${normalized(text)}`)
	return `sha256:${hash.digest('hex')}`
}

/** A scope's hash, over its inputs' hashes in name order. */
function scopeHash(inputs: Record<string, string>): string {
	return hashOf(
		Object.keys(inputs)
			.sort()
			.map((name) => [name, inputs[name] as string]),
	)
}

/** Every file under a folder, relative to it with `/` separators, sorted; none when it is missing. */
function filesUnder(folder: string): string[] {
	if (!existsSync(folder) || !statSync(folder).isDirectory()) return []
	const walk = (under: string): string[] =>
		readdirSync(join(folder, under), { withFileTypes: true }).flatMap((entry) => {
			const path = under ? `${under}/${entry.name}` : entry.name
			if (entry.isDirectory()) return walk(path)
			return entry.isFile() ? [path] : []
		})
	return walk('').sort()
}

const isFile = (path: string) => existsSync(path) && statSync(path).isFile()

export { isBuiltScript }

/** The expected and accepted results an eval folder keeps, which are no input of anything. */
const isResultFile = (path: string) =>
	path === 'labels.yaml' ||
	path === 'expected.json' ||
	path.startsWith('accepted/') ||
	/(^|\/)expected\.json$/.test(path)

/**
 * The settings of `evals.yaml` every case shares: all but its cases, its rubrics, how many runs go at once, and the
 * category weights (#637). A weight changes the score of a saved result and stales nothing.
 */
function sharedSettings(evals: EvalsFile): string {
	const {
		trigger: _trigger,
		outcome: _outcome,
		rubrics: _rubrics,
		concurrency: _concurrency,
		weights: _weights,
		...rest
	} = evals
	return JSON.stringify(rest)
}

/**
 * `SKILL.md`'s front matter as text, without the description and the argument hint, which are the trigger scope's: they
 * show in the listing a user or a model picks a skill from, and change no behavior once it is picked (#526).
 */
function frontmatterWithoutListing(skill: SkillFiles): string {
	const { description: _description, 'argument-hint': _hint, ...rest } = skill.frontmatter ?? {}
	return JSON.stringify(rest)
}

/** A line of a Markdown table. */
const isTableRow = (line: string) => /^\s*\|/.test(line)

/** The instructions files a line links, as `references/<name>.md` paths relative to the skill. */
function linkedInstructions(line: string): string[] {
	return linkTargets(line)
		.filter((target) => !isExternal(target))
		.map((target) => resolveIn('.', target.split('#')[0] as string))
		.filter((path) => /^references\/[^/]+\.md$/.test(path))
}

/**
 * `SKILL.md`'s body split into the shared part and the router rows (O13b): a table row that links an instructions file
 * belongs to that file's scope, by the file's name; every other line is shared.
 */
export function splitBody(body: string): { shared: string; rows: Record<string, string[]> } {
	const shared: string[] = []
	const rows: Record<string, string[]> = {}
	for (const line of body.split('\n')) {
		const linked = isTableRow(line) ? linkedInstructions(line) : []
		if (!linked.length) {
			shared.push(line)
			continue
		}
		for (const path of linked) {
			const name = basename(path, '.md')
			rows[name] = [...(rows[name] ?? []), line]
		}
	}
	return { shared: shared.join('\n'), rows }
}

export type { Reach }

/**
 * Every file the texts link or name as a plain path, and every file those reach in turn, and every named reference any
 * of them loads (R178); `shallow` stops at the files the texts themselves reach. A file outside the skill folder, under `evals/`, or a built script is not followed; a name
 * counts when a load line names it or it is backticked and the skill declares it.
 */
export function reachOf(
	skill: SkillFiles,
	texts: { text: string; from: string }[],
	declared: Set<string>,
	shallow = false,
): Reach {
	const files = new Set<string>()
	const names = new Set<string>()
	const known = new Set(skill.files)
	const queue = [...texts]
	const follow = (path: string) => {
		if (!known.has(path) || path === 'SKILL.md' || files.has(path)) return
		if (path.startsWith('evals/') || isBuiltScript(path)) return
		files.add(path)
		// A walk of its own reads the files it reaches, and only the text of them it counts (R225), so it asks for no more.
		if (!shallow && /\.mdx?$/i.test(path)) {
			const text = readFileSync(join(skill.folder, path), 'utf8')
			queue.push({ text, from: dirname(path) })
		}
	}
	while (queue.length) {
		const { text, from } = queue.shift() as { text: string; from: string }
		for (const target of linkTargets(text)) {
			if (isExternal(target)) continue
			const path = resolveIn(from, target.split('#')[0] as string)
			if (path && !leavesFolder(path)) follow(path)
		}
		for (const path of plainPaths(text)) {
			if (!inOwnFolder(path)) continue
			for (const target of [resolveIn(from, path), resolveIn('.', path)]) if (!leavesFolder(target)) follow(target)
		}
		const bare = withoutFences(text)
		for (const name of loadsIn(bare).names) names.add(name)
		for (const name of backtickedNames(bare)) if (declared.has(name)) names.add(name)
	}
	return { files: [...files].sort(), names: [...names].sort() }
}

/** A reference's text split at its `## ` headings: what comes before the first, and each section by its heading. */
export function splitSections(content: string): { preamble: string; sections: { heading: string; text: string }[] } {
	const lines = content.replace(/\r\n/g, '\n').split('\n')
	const preamble: string[] = []
	const sections: { heading: string; lines: string[] }[] = []
	let fenced = false
	for (const line of lines) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
		const heading = fenced ? null : /^##\s+(\S.*?)\s*#*\s*$/.exec(line)
		if (heading) sections.push({ heading: heading[1] as string, lines: [line] })
		else (sections.at(-1)?.lines ?? preamble).push(line)
	}
	return {
		preamble: preamble.join('\n'),
		sections: sections.map(({ heading, lines }) => ({ heading, text: lines.join('\n') })),
	}
}

/** Whether the text names a heading, as a whole phrase and whatever the case. A heading with no word in it counts as named. */
export function names(text: string, heading: string): boolean {
	const phrase = normalized(heading).toLowerCase()
	if (!/[\p{L}\p{N}]/u.test(phrase)) return true
	const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(normalized(text))
}

/**
 * The inputs of one named reference a scope loads (#416). A reference with `##` sections records its text before the
 * first section, and each section the scope's own text names by its heading, so an edit to a section the scope never
 * names does not stale it. When the scope names none of the sections, or the reference has none, it cannot tell what
 * the scope uses, so it records every section: a change then stales it.
 */
function referenceInputs(name: string, content: string | undefined, read: string): Record<string, string> {
	const key = `reference ${name}`
	if (content === undefined) return { [key]: hashText(`(unresolved) ${name}`) }
	const { preamble, sections } = splitSections(content)
	if (!sections.length) return { [key]: hashText(content) }
	const named = sections.filter((section) => names(read, section.heading))
	const used = named.length ? named : sections
	return {
		[key]: hashText(preamble),
		...Object.fromEntries(used.map((section) => [`${key} ## ${section.heading}`, hashText(section.text)])),
	}
}

/**
 * What a case's own definition is made of (R180), as its hash takes it: the rubrics it tests, and the files folder,
 * setup script, and stubs it names, each path absolute. Its entry in the eval file is always part of it.
 */
export type CaseDefinitionParts = { rubrics: string[]; files?: string; setup?: string; stubs: string[] }

/**
 * A case's own definition as hash parts (R180): its entry, the shared rubrics it tests, its files folder, its setup
 * script, its stub files. `run` leaves out how the case is graded, its `criteria`, `checks`, and rubrics, so it
 * hashes only what a run of the case sees (#565). `of` is what the parts are made of, read in the same pass.
 */
function caseHash(
	item: SuiteCase,
	rubrics: NonNullable<EvalsFile['rubrics']>,
	criteria: string[],
): { definition: string; run: string; of: CaseDefinitionParts } {
	const of: CaseDefinitionParts = { rubrics: [], stubs: [] }
	// Only a behavioral field is hashed (#628): an annotation, a run cap (#394, #600), and a field no list names change
	// no result, so an edit to one never stales the case.
	const definition = behavioralPart(item.item as Record<string, unknown>)
	const { criteria: _criteria, checks: _checks, ...seen } = definition
	const parts: [string, string][] = [['case', JSON.stringify(definition)]]
	const graded: [string, string][] = []
	const runParts: [string, string][] = [['case', JSON.stringify(seen)]]
	if (item.kind === 'outcome') {
		for (const id of item.item.criteria ?? criteria)
			if (rubrics[id]) {
				graded.push([`rubric/${id}`, JSON.stringify(rubrics[id])])
				of.rubrics.push(id)
			}
		if (typeof item.item.files === 'string') {
			const folder = resolve(item.folder, item.item.files)
			of.files = folder
			for (const path of filesUnder(folder)) runParts.push([`files/${path}`, readFileSync(join(folder, path), 'utf8')])
		}
		if (typeof item.item.setup === 'string') {
			const setup = resolve(item.folder, item.item.setup)
			if (isFile(setup)) {
				runParts.push(['setup', readFileSync(setup, 'utf8')])
				of.setup = setup
			}
		}
		// A stub's reply is an input of the case as its setup is (#484).
		const stubs = item.item.stubs
		if (stubs && typeof stubs === 'object')
			for (const [name, value] of Object.entries(stubs).sort(([a], [b]) => a.localeCompare(b))) {
				of.stubs.push(name)
				if (typeof value === 'string') {
					const stub = resolve(item.folder, value)
					if (isFile(stub)) runParts.push([`stub/${name}`, readFileSync(stub, 'utf8')])
				} else if (value && typeof value === 'object') {
					// A stub with replies (#588): its entries, each reply as the text its file holds.
					const read = (file: string) => {
						const path = resolve(item.folder, file)
						return isFile(path) ? readFileSync(path, 'utf8') : ''
					}
					runParts.push([`stub/${name}`, JSON.stringify(stubReplies(value as Stub, read))])
					// The files a reply's `files` folder holds are what it writes into the run (#601).
					for (const folder of stubFolders(value as Stub)) {
						const root = resolve(item.folder, folder)
						for (const path of filesUnder(root))
							runParts.push([`stub/${name}/${folder}/${path}`, readFileSync(join(root, path), 'utf8')])
					}
				}
			}
	}
	return { definition: hashOf([...parts, ...graded, ...runParts.slice(1)]), run: hashOf(runParts), of }
}

/**
 * The paths one case owns, hashed with the case's own definition (R180): its files folder, setup script, and stub files
 * and folders, relative to the folder of the eval file that lists it.
 */
function ownedBy(item: SuiteCase): string[] {
	if (item.kind !== 'outcome') return []
	return [
		item.item.files,
		item.item.setup,
		...Object.values(item.item.stubs ?? {}).flatMap((stub) => [...stubFiles(stub), ...stubFolders(stub)]),
	]
		.filter((path): path is string => typeof path === 'string')
		.map((path) => relative(item.folder, resolve(item.folder, path)).split('\\').join('/'))
}

/** The paths under `folder` that a case owns, its files folder, setup script, and stub files, relative to `folder`. */
function ownedPaths(cases: SuiteCase[], folder: string): string[] {
	return cases.flatMap((item) => (item.kind === 'outcome' && item.folder === folder ? ownedBy(item) : []))
}

/** The files of an eval folder no case owns, as inputs, each named by its path in the skill. */
function folderInputs(folder: string, under: string, owned: string[], skip: (path: string) => boolean) {
	const inputs: Record<string, string> = {}
	for (const path of filesUnder(folder)) {
		if (path === 'evals.yaml' || isResultFile(path) || skip(path)) continue
		if (owned.some((own) => path === own || path.startsWith(`${own}/`))) continue
		inputs[`${under}/${path}`] = hashText(readFileSync(join(folder, path), 'utf8'))
	}
	return inputs
}

export type InputOptions = {
	/**
	 * The content a run resolves for a named reference (R179), or undefined when it resolves none. Without it, a named
	 * reference counts by its name alone.
	 */
	resolve?: ((name: string) => string | undefined) | undefined
	/**
	 * The folder of the file a run resolves a named reference from, so the links in a reference that does not opt in
	 * resolve against it (#673). Without it, such a reference's links are not followed, only its loads by name.
	 */
	folderOf?: ((name: string) => string | undefined) | undefined
	/** The folders of the other skills a run loads, beyond the skills of the skill's own plugin, such as its dependencies'. */
	otherSkills?: string[] | undefined
}

/** The other skills a run of the skill loads: the skills of the plugin it is developed in, and any named, but itself. */
export function otherSkills(skillFolder: string, extra: string[] = []): string[] {
	const own = resolve(skillFolder)
	const found = findSkillPlugin(own)
	return [...new Set([...(found ? pluginSkills(found.root) : []), ...extra.map((folder) => resolve(folder))])]
		.filter((folder) => folder !== own)
		.sort()
}

/**
 * Each scope's input hash and each case's own (R178, R180), from the skill's files as they are now, with each scope's
 * inputs by name, so a report can name the one that changed (R177). Undefined when its evals cannot be read.
 * `criteria` is every criterion ID the skill lists, the ones a case with no `criteria` tests.
 */
export function inputHashes(
	skill: SkillFiles,
	criteria: string[],
	options: InputOptions = {},
): InputHashes | undefined {
	const read = readEvalSuite(skill.folder)
	if ('problem' in read) return undefined
	return hashesOf(skill, read, criteria, options)
}

/** What one scope of a skill's evals reads, as `inputHashes` hashes it (R178, R224 to R227). */
export type ScopeInputs = {
	/** Each input by name to its hash. */
	inputs: Record<string, string>
	/**
	 * The inputs read whole, by name: for a scope taken by edges, each file and named reference it reads whole; for one
	 * taken by headings, each file it reaches. A section of such a file is in the scope though no input names it.
	 */
	whole: string[]
	/**
	 * The inputs that are a file or named reference read at its root only, by name: an opted-in file an edge, a link, or
	 * a load reaches as a whole, which reads its text outside its sections with an id and not those sections.
	 */
	root: string[]
	/** Each edge the scope walked that did not resolve (R227), one line each, sorted. */
	unresolved: string[]
}

/**
 * What each scope of a skill's evals reads, by scope; the scope of each case by case ID; and, by case ID, the absolute
 * paths of the files and folders each case owns, which its own definition hashes (R180).
 */
export type ScopeClosures = {
	scopes: Record<string, ScopeInputs>
	scopeOf: Record<string, string>
	owned: Record<string, string[]>
	/** Each case's own definition (R180), by case ID, as its hash takes it, with paths relative to the skill. */
	definitions: Record<string, CaseDefinition>
}

/** A case's own definition, as `skill test` hashes it with the case (R180), with paths relative to the skill. */
export type CaseDefinition = {
	/** The eval file that lists the case's entry. */
	entry: string
	/** The shared rubrics it tests. */
	rubrics: string[]
	/** Its files folder, when it names one. */
	files?: string
	/** Its setup script, when it names one that is there. */
	setup?: string
	/** The names of its stubs. */
	stubs: string[]
}

/**
 * What each scope of a skill's evals reads, from the same walk `inputHashes` hashes (R178, R224 to R227), and the
 * scope of each case; or why its evals cannot be read. It hashes nothing of its own: each scope's `inputs` are the
 * ones `inputHashes` answers for it with the same options.
 */
export function scopeClosures(
	skill: SkillFiles,
	options: InputOptions = {},
	criteria: string[] = [],
): ScopeClosures | SuiteProblem {
	const suite = readEvalSuite(skill.folder)
	if ('problem' in suite) return suite
	const evalsFolder = join(skill.folder, 'evals')
	const all = suiteCases(suite, evalsFolder)
	const inSkill = (path: string) => relative(skill.folder, path).split('\\').join('/')
	const definitions = Object.fromEntries(
		all.map((item): [string, CaseDefinition] => {
			const { of } = caseHash(item, suite.root.rubrics ?? {}, criteria)
			return [
				item.id,
				{
					entry: inSkill(join(item.kind === 'outcome' ? item.folder : evalsFolder, 'evals.yaml')),
					rubrics: of.rubrics,
					...(of.files === undefined ? {} : { files: inSkill(of.files) }),
					...(of.setup === undefined ? {} : { setup: inSkill(of.setup) }),
					stubs: of.stubs,
				},
			]
		}),
	)
	return {
		definitions,
		scopes: scopesOf(skill, suite, all, options).scopes,
		scopeOf: Object.fromEntries(all.map((item) => [item.id, item.scope])),
		owned: Object.fromEntries(
			all.flatMap((item) =>
				item.kind === 'outcome' && ownedBy(item).length
					? [[item.id, ownedBy(item).map((path) => resolve(item.folder, path))]]
					: [],
			),
		),
	}
}

function hashesOf(skill: SkillFiles, suite: EvalSuite, criteria: string[], options: InputOptions): InputHashes {
	const all = suiteCases(suite, join(skill.folder, 'evals'))
	const rubrics = suite.root.rubrics ?? {}
	const cases: Record<string, string> = {}
	const caseRuns: Record<string, string> = {}
	const scopeOf: Record<string, string> = {}
	for (const item of all) {
		const hashed = caseHash(item, rubrics, criteria)
		cases[item.id] = hashed.definition
		caseRuns[item.id] = hashed.run
		scopeOf[item.id] = item.scope
	}
	const read = scopesOf(skill, suite, all, options)
	const inputs = Object.fromEntries(Object.entries(read.scopes).map(([scope, item]) => [scope, item.inputs]))
	const unresolvedEdges = new Set(Object.values(read.scopes).flatMap((item) => item.unresolved))
	const scopes = Object.fromEntries(Object.entries(inputs).map(([scope, list]) => [scope, scopeHash(list)]))
	return {
		scopes,
		cases,
		caseRuns,
		scopeOf,
		inputs,
		...(Object.keys(read.bases).length ? { bases: read.bases, outside: read.outside } : {}),
		...(unresolvedEdges.size ? { unresolvedEdges: [...unresolvedEdges].sort() } : {}),
	}
}

/**
 * What each scope reads, by scope in the order trigger, root, then each eval folder: the walk `inputHashes` hashes
 * and `scopeClosures` names, so the two never drift apart.
 */
function scopesOf(
	skill: SkillFiles,
	suite: EvalSuite,
	all: SuiteCase[],
	options: InputOptions,
): { scopes: Record<string, ScopeInputs>; bases: Record<string, 'edges'>; outside: Record<string, string> } {
	const evalsFolder = join(skill.folder, 'evals')
	const wholes: Record<string, string[]> = {}
	const roots: Record<string, string[]> = {}
	const unresolvedOf: Record<string, string[]> = {}
	// The files of an eval folder are inputs read whole.
	const readWhole = (scope: string, inputs: Record<string, string>) => {
		wholes[scope] = [...(wholes[scope] ?? []), ...Object.keys(inputs)]
		return inputs
	}
	const declared = new Set(declaredLoads(skill.frontmatter)?.names ?? [])
	const named = (reach: Reach, texts: string[]) => {
		const files = reach.files.filter((path) => /\.mdx?$/i.test(path))
		const read = [...texts, ...files.map((path) => readFileSync(join(skill.folder, path), 'utf8'))].join('\n')
		const inputs: Record<string, string> = {}
		// A reference that does not opt in reads on into what it links and loads, and those in turn (#673).
		const seen = new Set<string>()
		const queue = [...reach.names]
		while (queue.length) {
			const name = queue.shift() as string
			if (seen.has(name)) continue
			seen.add(name)
			const content = options.resolve?.(name)
			Object.assign(inputs, referenceInputs(name, content, read))
			if (content === undefined || parseInstructionFile(modelText(content), `ref:${name}`)) continue
			const walked = walkReference(content, options.folderOf?.(name), declared)
			for (const file of walked.files) inputs[`reference ${name} -> ${file.path}`] = hashText(file.text)
			queue.push(...walked.names)
		}
		return inputs
	}
	const fileInputs = (reach: Reach) =>
		Object.fromEntries(reach.files.map((path) => [path, hashText(readFileSync(join(skill.folder, path), 'utf8'))]))
	const settings = { 'evals/evals.yaml settings': hashText(sharedSettings(suite.root)) }
	const frontmatter = { 'SKILL.md front matter': hashText(frontmatterWithoutListing(skill)) }
	const { shared, rows } = splitBody(skill.body)
	const models = skillModels(skill, options.resolve, { folderOf: options.folderOf, declared })
	const skillModel = models.model('SKILL.md')

	const inputs: Record<string, Record<string, string>> = {}
	const description = skill.frontmatter?.['description']
	const hint = skill.frontmatter?.['argument-hint']
	inputs[triggerScope] = {
		description: hashText(typeof description === 'string' ? description : ''),
		...(hint === undefined
			? {}
			: { 'argument-hint': hashText(typeof hint === 'string' ? hint : JSON.stringify(hint)) }),
		...Object.fromEntries(
			otherSkills(skill.folder, options.otherSkills).map((folder) => {
				const other = readSkill(folder)
				const text = other?.frontmatter?.['description']
				return [`description of ${basename(folder)}`, hashText(typeof text === 'string' ? text : '')]
			}),
		),
		...settings,
	}
	const scopeFolders = new Set(suite.folders.map((folder) => folder.name))
	const bases: Record<string, 'edges'> = {}
	const outside: Record<string, string> = {}
	const sharedParts = splitSections(shared)
	if (skillModel) {
		const skillText = models.text('SKILL.md') as string
		const bodyStart = bodyStartOf(skillText)
		const line = (start: number, end: number): InstructionRange => ({ start, end, startLine: 1, endLine: 1 })
		const firstSection = skillModel.sections.find((item) => item.level === 2)
		const preamble = line(bodyStart, firstSection ? firstSection.range.start : skillText.length)
		const reachOfTexts = (texts: { text: string; from: string }[]) => reachOf(skill, texts, declared, true)
		const closed = (scope: string, closure: Closure, base: InstructionRange[], skip: (line: string) => boolean) => {
			unresolvedOf[scope] = closure.unresolved
			wholes[scope] = [...(wholes[scope] ?? []), ...closure.wholes.map((item) => item.name)]
			roots[scope] = closure.slices.filter((item) => !item.name.includes('#')).map((item) => item.name)
			bases[scope] = 'edges'
			const own = closure.partial.find((item) => item.path === 'SKILL.md')
			const kept = outsideText(skillText, [...base, ...(own?.included ?? [])], bodyStart)
				.split('\n')
				.filter((text) => !skip(text))
				.join('\n')
			outside[scope] = hashOf([
				['SKILL.md', kept],
				...closure.partial
					.filter((item) => item.path !== 'SKILL.md')
					.map((item): [string, string] => [item.path, outsideText(item.text, item.included)]),
			])
			// Each file and named reference reached, whole or in part, is an input by its name (R225, R232).
			return Object.fromEntries(
				[...closure.wholes, ...closure.slices, ...closure.linked, ...closure.missing].map((item) => [
					item.name,
					hashText(item.text),
				]),
			)
		}
		// The root scope reads the text before the first `##` section and what no section with an id owns (R224).
		const rootRanges = rootRangesOf(skillModel, skillText)
		const rootText = splitBody(rootRanges.map((range) => skillText.slice(range.start, range.end)).join('\n')).shared
		const rootClosure = closureOf(
			models,
			[{ text: stripComments(rootText), from: '.' }],
			edgesIn(skillModel, rootRanges),
			reachOfTexts,
		)
		inputs[rootScope] = {
			...frontmatter,
			'SKILL.md root text': hashText(rootText),
			...closed(rootScope, rootClosure, rootRanges, () => false),
			...readWhole(
				rootScope,
				folderInputs(evalsFolder, 'evals', ownedPaths(all, evalsFolder), (path) =>
					scopeFolders.has(path.split('/')[0] as string),
				),
			),
			...settings,
		}
		// The shared part is the text of the model's preamble range, the range its outside hash leaves out (R226).
		const sharedPreamble = splitBody(skillText.slice(preamble.start, preamble.end)).shared
		// An instructions file's scope reads the whole file and what its edges reach; a heading decides nothing (R226).
		for (const folder of suite.folders) {
			const instructions = `references/${folder.name}.md`
			const own = rows[folder.name] ?? []
			const closure = closureOf(
				models,
				[
					{ text: stripComments(sharedPreamble), from: '.' },
					{ text: stripComments(own.join('\n')), from: '.' },
					{ text: `[${folder.name}](${instructions})`, from: '.' },
				],
				edgesIn(skillModel, [preamble]),
				reachOfTexts,
				{ whole: [instructions] },
			)
			const rowLines = new Set(own.map((text) => text.trim()))
			inputs[folder.name] = {
				...frontmatter,
				'SKILL.md shared text': hashText(sharedPreamble),
				...(own.length ? { [`SKILL.md router row for ${instructions}`]: hashText(own.join('\n')) } : {}),
				...closed(folder.name, closure, [preamble], (text) => rowLines.has(text.trim())),
				...readWhole(
					folder.name,
					folderInputs(folder.folder, `evals/${folder.name}`, ownedPaths(all, folder.folder), () => false),
				),
				...settings,
			}
		}
	} else {
		const rootReach = reachOf(skill, [{ text: shared, from: '.' }], declared)
		wholes[rootScope] = rootReach.files
		inputs[rootScope] = {
			...frontmatter,
			'SKILL.md body': hashText(shared),
			...fileInputs(rootReach),
			...named(rootReach, [shared]),
			...readWhole(
				rootScope,
				folderInputs(evalsFolder, 'evals', ownedPaths(all, evalsFolder), (path) =>
					scopeFolders.has(path.split('/')[0] as string),
				),
			),
			...settings,
		}
		for (const folder of suite.folders) {
			const instructions = `references/${folder.name}.md`
			const own = rows[folder.name] ?? []
			const ownTexts = [
				{ text: own.join('\n'), from: '.' },
				{ text: `[${folder.name}](${instructions})`, from: '.' },
			]
			// A scope uses the shared text before the first section, and each section its own text names by its heading, or
			// that a file reached through such a section names (#526). Repeat until no new section is named.
			let used = new Set<number>()
			let reach: Reach = { files: [], names: [] }
			let usedText = ''
			const settle = () => {
				usedText = [
					sharedParts.preamble,
					...sharedParts.sections.filter((_, index) => used.has(index)).map((section) => section.text),
				].join('\n')
				reach = reachOf(skill, [{ text: usedText, from: '.' }, ...ownTexts], declared)
			}
			for (;;) {
				settle()
				const read = [
					...own,
					...reach.files
						.filter((path) => /\.mdx?$/i.test(path))
						.map((path) => readFileSync(join(skill.folder, path), 'utf8')),
				].join('\n')
				const before = used.size
				sharedParts.sections.forEach((section, index) => {
					if (names(read, section.heading)) used.add(index)
				})
				if (used.size === before) break
			}
			// A scope that names none cannot be told what it uses of them, so it uses every section, as with a reference.
			if (!used.size && sharedParts.sections.length) {
				used = new Set(sharedParts.sections.keys())
				settle()
			}
			wholes[folder.name] = reach.files
			inputs[folder.name] = {
				...frontmatter,
				'SKILL.md shared text': hashText(sharedParts.preamble),
				...Object.fromEntries(
					sharedParts.sections.flatMap((section, index) =>
						used.has(index) ? [[`SKILL.md ## ${section.heading}`, hashText(section.text)]] : [],
					),
				),
				...(own.length ? { [`SKILL.md router row for ${instructions}`]: hashText(own.join('\n')) } : {}),
				...fileInputs(reach),
				...named(reach, [usedText, own.join('\n')]),
				...readWhole(
					folder.name,
					folderInputs(folder.folder, `evals/${folder.name}`, ownedPaths(all, folder.folder), () => false),
				),
				...settings,
			}
		}
	}
	const scopes = Object.fromEntries(
		Object.entries(inputs).map(([scope, list]): [string, ScopeInputs] => [
			scope,
			{
				inputs: list,
				whole: [...new Set(wholes[scope] ?? [])].sort(),
				root: [...(roots[scope] ?? [])].sort(),
				unresolved: unresolvedOf[scope] ?? [],
			},
		]),
	)
	return { scopes, bases, outside }
}

/** The hash of a skill's built scripts, which are reported when they change and select no case (O13a, R179). */
export function builtScriptsHash(skill: SkillFiles): string | undefined {
	const scripts = skill.files.filter(isBuiltScript)
	if (!scripts.length) return undefined
	return hashOf(scripts.map((path) => [path, readFileSync(join(skill.folder, path), 'utf8')]))
}

function runResolved(layers: ReferenceLayers, skillFolder: string): (name: string) => ResolvedReference {
	const found = findSkillPlugin(skillFolder)
	const read: ReferenceLayer[] = [
		...layers.layers.filter((layer) => layer.tier === 'managed'),
		...(found ? [{ tier: 'plugin' as const, dir: join(found.root, 'references'), plugin: found.name }] : []),
		...layers.layers.filter(
			(layer) => layer.tier === 'plugin' && layer.origin === 'host' && layer.plugin !== found?.name,
		),
		defaultLayer(skillFolder),
	]
	return (name) => resolveReference(name, { layers: read, harnesses: [] }, { projectSections: false })
}

/**
 * The content a run resolves for a named reference (R179). A run starts in an empty home folder and a folder of its
 * own, so it reads no user or repository tier: it reads the managed tier, the references of the plugin the skill is
 * developed in (the run loads a copy of it), the host plugin's, and the skill's own defaults.
 */
export function runResolver(layers: ReferenceLayers, skillFolder: string): (name: string) => string | undefined {
	const resolved = runResolved(layers, skillFolder)
	return (name) => {
		const reference = resolved(name)
		return reference.status === 'found' ? reference.content : undefined
	}
}

/** The folder of the file a run reads a named reference from, so the links in it resolve against it (#673). */
export function runFolder(layers: ReferenceLayers, skillFolder: string): (name: string) => string | undefined {
	const resolved = runResolved(layers, skillFolder)
	return (name) => {
		const reference = resolved(name)
		const path = reference.status === 'found' ? reference.trace.contributions.at(-1)?.path : undefined
		return path === undefined ? undefined : dirname(path)
	}
}

/** The files a run reads a named reference from (R179): each file that supplied its text; none when it resolves to nothing. */
export function runSources(layers: ReferenceLayers, skillFolder: string): (name: string) => string[] {
	const resolved = runResolved(layers, skillFolder)
	return (name) => {
		const reference = resolved(name)
		return reference.status === 'found' ? reference.trace.contributions.map((item) => item.path) : []
	}
}

/** How a run of `skill test` is set up, as far as the inputs it hashes go. */
export type RunSetup = {
	/** The harness the run drives. */
	harness: HarnessId
	/** The plugin folders named with `--plugin`, where a dependency is loaded from first. */
	plugins?: readonly string[] | undefined
	/** The plugins Claude Code has installed, where a plugin's dependencies are found otherwise. */
	installed: () => Promise<readonly InstalledPlugin[]>
}

/**
 * The options a run of `skill test` hashes a skill's inputs with (R179): named references resolved as the run resolves
 * them, and, on Claude Code, the skills of the plugins the skill's plugin depends on, whose descriptions the trigger
 * scope reads (#411). `skill test` and `instruction explain` both take them from here, so the closure explain prints is
 * the one a run hashes.
 */
export async function runInputOptions(
	layers: ReferenceLayers,
	skillFolder: string,
	setup: RunSetup,
): Promise<InputOptions> {
	return {
		resolve: runResolver(layers, skillFolder),
		folderOf: runFolder(layers, skillFolder),
		otherSkills:
			setup.harness === 'claude-code'
				? await dependencySkillFolders(skillFolder, {
						folders: (setup.plugins ?? []).map((folder) => resolve(folder)),
						installed: await setup.installed().catch(() => []),
					})
				: [],
	}
}
