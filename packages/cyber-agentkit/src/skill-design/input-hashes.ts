import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import type { AssetLayer } from '../assets/asset-layers.js'
import { assetTargetFile } from '../assets/asset-target.js'
import type { HarnessId } from '../harness/harness-id.js'
import {
	declarationSpans,
	withoutDeclarationKeys,
	withoutDeclarations,
} from '../instruction-language/declaration-text.js'
import type { InstructionModel, InstructionRange } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { qualifiersKey } from '../instruction-language/qualifiers.js'
import { findRepeatedDeclaration, readPastRepeatedDeclaration } from '../instruction-language/repeated-declaration.js'
import type { InstalledPlugin } from '../plugins/installed-plugins.js'
import { defaultLayer, type ReferenceLayer, type ReferenceLayers } from '../references/reference-layers.js'
import { backtickedNames, declaredLoads, loadsIn, withoutFences } from '../references/reference-loads.js'
import { type ResolvedReference, resolveReference } from '../references/resolve-reference.js'
import { behavioralPart } from './case-fields.js'
import { skillStubs } from './command-stubs.js'
import {
	bodyStartOf,
	type Closure,
	type CoveredText,
	closureOf,
	edgesIn,
	frontKeySpans,
	frontSpans,
	givenFront,
	type InputCoverage,
	isBuiltScript,
	modelText,
	outsideText,
	type Reach,
	referenceKey,
	repeatedFront,
	rootRangesOf,
	type Span,
	skillModels,
	spansWithout,
	walkedText,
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
import { criteriaFiles, readSkill, type SkillFiles, sectionSpan } from './skill-files.js'
import { findSkillPlugin, pluginSkills, type SkillPlugin } from './skill-plugin.js'
import { inOwnFolder, isExternal, leavesFolder, linkTargets, plainPaths, resolveIn } from './skill-text.js'
import { declaresQualifiers, stateMarks, withoutStateRecords } from './state-marks.js'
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

/** One input's hash, of its text normalized, and without its state marks and their records (D14). */
const hashText = (text: string, qualified?: boolean) =>
	`sha256:${createHash('sha256')
		.update(normalized(withoutStateRecords(text, qualified)))
		.digest('hex')}`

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
const isMarkdown = (path: string) => /\.mdx?$/i.test(path)

/** A file's text as a scope reads it: a Markdown file that opts in without its declarations of short keys (R253). */
const readInput = (path: string) => {
	const text = readFileSync(path, 'utf8')
	return isMarkdown(path) ? withoutDeclarations(text) : text
}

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

function withoutQualifiersKey(front: Record<string, unknown>): Record<string, unknown> {
	const metadata = front['metadata'] as Record<string, unknown> | undefined
	if (metadata?.[qualifiersKey] === undefined) return front
	const { [qualifiersKey]: _qualifiers, ...kept } = metadata
	return { ...front, metadata: kept }
}

/**
 * `SKILL.md`'s front matter as text, without the description and the argument hint, which are the trigger scope's: they
 * show in the listing a user or a model picks a skill from, and change no behavior once it is picked (#526).
 */
function frontmatterWithoutListing(skill: SkillFiles): string {
	const { description: _description, 'argument-hint': _hint, ...rest } = skill.frontmatter ?? {}
	return JSON.stringify(withoutQualifiersKey(rest))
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

/** Inputs by name to their hashes, and what each covers (instruction-explain R28). */
type Covered = { inputs: Record<string, string>; covers: Record<string, InputCoverage> }

/** What an input covers that hashes no text of a file, such as one that names what did not resolve. */
const none: InputCoverage = { read: 'part', texts: [] }

/** Inputs with what each covers, given by name. */
const each = (inputs: Record<string, string>, covers: (name: string) => InputCoverage): Covered => ({
	inputs,
	covers: Object.fromEntries(Object.keys(inputs).map((name) => [name, covers(name)])),
})

/** Inputs taken together in order, a later name over an earlier one, as spreading their records does. */
const merge = (...parts: Covered[]): Covered => ({
	inputs: Object.assign({}, ...parts.map((item) => item.inputs)),
	covers: Object.assign({}, ...parts.map((item) => item.covers)),
})

/** A file of the skill read whole, by its path. */
const wholeOf = (file: string): InputCoverage => ({ read: 'whole', texts: [{ file }] })

/** A line of a text: its own text, and where it lies in the file, its line end included (instruction-explain R28). */
type Line = Span & { text: string }

/** The lines of a text, each placed from `from` on. */
function linesOf(text: string, from = 0): Line[] {
	let at = from
	const parts = text.split('\n')
	return parts.map((line, index) => {
		const start = at
		at += line.length + 1
		return { start, end: start + line.length + (index < parts.length - 1 ? 1 : 0), text: line }
	})
}

/** The text of lines, joined as they were. */
const textOf = (lines: Line[]) => lines.map((line) => line.text).join('\n')

/** Where lines lie, as spans, lines that follow one another joined into one. */
const spansOf = (lines: Line[]): Span[] =>
	lines.reduce<Span[]>((spans, { start, end }) => {
		const last = spans.at(-1)
		if (last && last.end === start) last.end = end
		else spans.push({ start, end })
		return spans
	}, [])

/**
 * `SKILL.md`'s body lines split into the shared lines and the router rows (O13b): a table row that links an
 * instructions file belongs to that file's scope, by the file's name; every other line is shared.
 */
function splitLines(lines: Line[]): { shared: Line[]; rows: Record<string, Line[]> } {
	const shared: Line[] = []
	const rows: Record<string, Line[]> = {}
	for (const line of lines) {
		const linked = isTableRow(line.text) ? linkedInstructions(line.text) : []
		if (!linked.length) {
			shared.push(line)
			continue
		}
		for (const path of linked) {
			const name = basename(path, '.md')
			rows[name] = [...(rows[name] ?? []), line]
		}
	}
	return { shared, rows }
}

/**
 * `SKILL.md`'s body split into the shared part and the router rows (O13b): a table row that links an instructions file
 * belongs to that file's scope, by the file's name; every other line is shared.
 */
export function splitBody(body: string): { shared: string; rows: Record<string, string[]> } {
	const { shared, rows } = splitLines(linesOf(body))
	return {
		shared: textOf(shared),
		rows: Object.fromEntries(Object.entries(rows).map(([name, lines]) => [name, lines.map((line) => line.text)])),
	}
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
		if (!shallow && isMarkdown(path)) queue.push({ text: readInput(join(skill.folder, path)), from: dirname(path) })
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

/** Lines split at their `## ` headings, outside a fence: those before the first, and each section's by its heading. */
function sectionLines(lines: Line[]): { preamble: Line[]; sections: { heading: string; lines: Line[] }[] } {
	const preamble: Line[] = []
	const sections: { heading: string; lines: Line[] }[] = []
	let fenced = false
	for (const line of lines) {
		if (/^\s*(```|~~~)/.test(line.text)) fenced = !fenced
		const heading = fenced ? null : /^##\s+(\S.*?)\s*#*\s*$/.exec(line.text)
		if (heading) sections.push({ heading: heading[1] as string, lines: [line] })
		else (sections.at(-1)?.lines ?? preamble).push(line)
	}
	return { preamble, sections }
}

/** A reference's text split at its `## ` headings: what comes before the first, and each section by its heading. */
export function splitSections(content: string): { preamble: string; sections: { heading: string; text: string }[] } {
	const { preamble, sections } = sectionLines(linesOf(content.replace(/\r\n/g, '\n')))
	return {
		preamble: textOf(preamble),
		sections: sections.map(({ heading, lines }) => ({ heading, text: textOf(lines) })),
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
function referenceInputs(
	name: string,
	content: string | undefined,
	read: string,
	/** Whether the reference declares qualifiers, in the text or in the front matter given for it. */
	qualified: boolean,
): Covered {
	const key = `reference ${name}`
	if (content === undefined) return { inputs: { [key]: hashText(`(unresolved) ${name}`) }, covers: { [key]: none } }
	const file = referenceKey(name)
	const text = content.replace(/\r\n/g, '\n')
	// The spans are of the text as the instruction model reads it; a BOM or a lone CR moves them, so they are not given.
	const placed = text === modelText(content)
	const at = (lines: Line[]): CoveredText => (placed ? { file, spans: spansOf(lines) } : { file, unplaced: true })
	const { preamble, sections } = sectionLines(linesOf(text))
	if (!sections.length)
		return { inputs: { [key]: hashText(content, qualified) }, covers: { [key]: { read: 'whole', texts: [{ file }] } } }
	const named = sections.filter((section) => names(read, section.heading))
	const used = named.length ? named : sections
	return {
		inputs: {
			[key]: hashText(textOf(preamble), qualified),
			...Object.fromEntries(
				used.map((section) => [`${key} ## ${section.heading}`, hashText(textOf(section.lines), qualified)]),
			),
		},
		covers: {
			[key]: { read: 'part', texts: [at(preamble)] },
			...Object.fromEntries(
				used.map((section): [string, InputCoverage] => [
					`${key} ## ${section.heading}`,
					{ read: 'part', texts: [at(section.lines)] },
				]),
			),
		},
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
	evalsFolder: string,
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
	// A saved copy a trigger case runs beside is an input of that case alone (#803).
	for (const file of besideFiles(item)) {
		const path = resolve(item.kind === 'outcome' ? item.folder : evalsFolder, file)
		if (isFile(path)) runParts.push([`beside/${file}`, readFileSync(path, 'utf8')])
	}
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
		const stubs = skillStubs(item.item.stubs)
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

/** An outcome case's definition hash, for a cases file that is no skill's, as `instruction compare` reads one (#923). */
export function caseDefinitionHash(
	item: NonNullable<EvalsFile['outcome']>[number],
	folder: string,
	rubrics: NonNullable<EvalsFile['rubrics']>,
	criteria: string[],
): string {
	return caseHash({ id: item.id, kind: 'outcome', item, folder, scope: '' } as SuiteCase, folder, rubrics, criteria)
		.definition
}

/**
 * The paths one case owns, hashed with the case's own definition (R180): its files folder, setup script, and stub files
 * and folders, relative to the folder of the eval file that lists it.
 */
function ownedBy(item: SuiteCase, evalsFolder: string): string[] {
	const owner = item.kind === 'outcome' ? item.folder : evalsFolder
	const relativeToOwner = (path: string) => relative(owner, resolve(owner, path)).split('\\').join('/')
	if (item.kind !== 'outcome') return besideFiles(item).map(relativeToOwner)
	return [
		item.item.files,
		item.item.setup,
		...Object.values(skillStubs(item.item.stubs)).flatMap((stub) => [...stubFiles(stub), ...stubFolders(stub)]),
	]
		.filter((path): path is string => typeof path === 'string')
		.map(relativeToOwner)
}

/** The saved copies a trigger case lists in `beside`, as written. */
function besideFiles(item: SuiteCase): string[] {
	return item.kind === 'trigger' && Array.isArray(item.item.beside) ? item.item.beside : []
}

/**
 * The paths under `folder` that a case owns, relative to `folder`: an outcome case's files folder, setup script, and stub
 * files, or a trigger case's `beside` files, `evalsFolder` being the folder of the file that lists trigger cases.
 */
function ownedPaths(cases: SuiteCase[], folder: string, evalsFolder: string): string[] {
	return cases.flatMap((item) =>
		(item.kind === 'outcome' ? item.folder : evalsFolder) === folder ? ownedBy(item, evalsFolder) : [],
	)
}

/** The files of an eval folder no case owns, as inputs, each named by its path in the skill. */
function folderInputs(folder: string, under: string, owned: string[], skip: (path: string) => boolean) {
	const inputs: Record<string, string> = {}
	for (const path of filesUnder(folder)) {
		if (path === 'evals.yaml' || isResultFile(path) || skip(path)) continue
		if (owned.some((own) => path === own || path.startsWith(`${own}/`))) continue
		inputs[`${under}/${path}`] = hashText(readInput(join(folder, path)))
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
	 * The composed front matter of a named reference (reference K49), which the content of `resolve` does not hold (K28):
	 * a reference opts in from it (instruction-model R33), and an opted-in one adds it to its inputs (R236).
	 */
	metadataOf?: ((name: string) => Record<string, unknown> | undefined) | undefined
	/**
	 * The folder of the file a run resolves a named reference from, so the links in a reference that does not opt in
	 * resolve against it (#673). Without it, such a reference's links are not followed, only its loads by name.
	 */
	folderOf?: ((name: string) => string | undefined) | undefined
	/**
	 * The file a run reads an `asset:<file name>` target from, or undefined when it resolves none. Without it, an edge to
	 * an asset is no input.
	 */
	assetFile?: ((name: string) => string | undefined) | undefined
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
	 * Each input by name to the text it hashes, from the pass that hashes it: in which file, and which spans of it, so
	 * what reads a piece of text is told by the text and not by the input's name (instruction-explain R28).
	 */
	covers: Record<string, InputCoverage>
	/**
	 * The inputs read whole, by name: each file and named reference the scope reads whole, the files of an eval folder,
	 * and, in a scope taken by headings, each file it reaches, each reference with no `##` section, and each file a
	 * reference that does not opt in links. A section of such a file is in the scope though no input names it.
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
	/**
	 * The skill's criteria list, which the rubrics of a case that names no `criteria` of its own follow: those cases,
	 * when the evals hold any rubric, and where the list's `## Done when` sections lie. A change to a criterion id there
	 * changes which rubrics such a case tests, and so its own definition's hash.
	 */
	criteria: { cases: string[]; texts: CoveredText[] }
	/** By case ID, the criteria the entry of a case names; a case that names none is absent. */
	named: Record<string, string[]>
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
			const { of } = caseHash(item, evalsFolder, suite.root.rubrics ?? {}, criteria)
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
	const rubrics = Object.keys(suite.root.rubrics ?? {})
	return {
		definitions,
		criteria: {
			cases: all
				.filter((item) => item.kind === 'outcome' && item.item.criteria === undefined && rubrics.length > 0)
				.map((item) => item.id)
				.sort(),
			texts: criteriaTexts(skill),
		},
		named: Object.fromEntries(
			all.flatMap((item) => (item.kind === 'outcome' && item.item.criteria ? [[item.id, item.item.criteria]] : [])),
		),
		scopes: scopesOf(skill, suite, all, options).scopes,
		scopeOf: Object.fromEntries(all.map((item) => [item.id, item.scope])),
		owned: Object.fromEntries(
			all.flatMap((item) => {
				const owner = item.kind === 'outcome' ? item.folder : evalsFolder
				const owned = ownedBy(item, evalsFolder)
				return owned.length ? [[item.id, owned.map((path) => resolve(owner, path))]] : []
			}),
		),
	}
}

/** Where the `## Done when` sections the skill's criteria list is read from lie, each in its file (`criteriaItems`). */
function criteriaTexts(skill: SkillFiles): CoveredText[] {
	return criteriaFiles(skill).flatMap((file): CoveredText[] => {
		const path = join(skill.folder, file)
		if (!isFile(path)) return []
		const raw = readFileSync(path, 'utf8')
		const text = modelText(raw)
		// `SKILL.md`'s list is read from its body; another file's from its text with CRLF line ends made LF.
		const read = file === 'SKILL.md' ? skill.body : raw.replace(/\r\n/g, '\n')
		const at = text.endsWith(read) ? text.length - read.length : undefined
		const span = sectionSpan(read, 'Done when')
		if (!span) return []
		return [
			at === undefined ? { file, unplaced: true } : { file, spans: [{ start: span.start + at, end: span.end + at }] },
		]
	})
}

function hashesOf(skill: SkillFiles, suite: EvalSuite, criteria: string[], options: InputOptions): InputHashes {
	const all = suiteCases(suite, join(skill.folder, 'evals'))
	const rubrics = suite.root.rubrics ?? {}
	const cases: Record<string, string> = {}
	const caseRuns: Record<string, string> = {}
	const scopeOf: Record<string, string> = {}
	for (const item of all) {
		const hashed = caseHash(item, join(skill.folder, 'evals'), rubrics, criteria)
		cases[item.id] = hashed.definition
		caseRuns[item.id] = hashed.run
		scopeOf[item.id] = item.scope
	}
	const read = scopesOf(skill, suite, all, options)
	const inputs = Object.fromEntries(Object.entries(read.scopes).map(([scope, item]) => [scope, item.inputs]))
	const states = Object.fromEntries(Object.entries(read.states).filter(([, marks]) => Object.keys(marks).length > 0))
	const unresolvedEdges = new Set(Object.values(read.scopes).flatMap((item) => item.unresolved))
	const scopes = Object.fromEntries(Object.entries(inputs).map(([scope, list]) => [scope, scopeHash(list)]))
	return {
		scopes,
		cases,
		caseRuns,
		scopeOf,
		inputs,
		...(Object.keys(read.bases).length ? { bases: read.bases } : {}),
		...(Object.keys(read.outside).length ? { outside: read.outside } : {}),
		...(Object.keys(states).length ? { states } : {}),
		...(unresolvedEdges.size ? { unresolvedEdges: [...unresolvedEdges].sort() } : {}),
	}
}

/**
 * The skill with front matter to hash when its `SKILL.md` writes a declaration twice, which no reader takes: its inputs
 * are still those of a skill that does not opt in, with every declaration counted (instruction-model/imports R5, R178).
 */
function readable(skill: SkillFiles): SkillFiles {
	if (skill.frontmatter !== undefined) return skill
	const file = join(skill.folder, 'SKILL.md')
	const frontmatter = isFile(file) ? readPastRepeatedDeclaration(readFileSync(file, 'utf8')) : undefined
	return frontmatter === undefined ? skill : { ...skill, frontmatter }
}

/** The skill without the declarations of short keys its `SKILL.md` writes (R253); the same object when it writes none. */
function withoutOwnDeclarations(skill: SkillFiles, model: InstructionModel | undefined): SkillFiles {
	if (model?.optIn === 'frontmatter' && skill.frontmatter)
		return { ...skill, frontmatter: withoutDeclarationKeys(skill.frontmatter) }
	return model?.optIn === 'comment' ? { ...skill, body: withoutDeclarations(skill.body, {}) } : skill
}

/** The declarations of short keys one file writes: where, in its model text, and what they say. */
type Declared = { spans: Span[]; text: string; length: number }

/** Finds the declarations of a file an input covers, named as `CoveredText` names it. */
function declarationsIn(
	models: ReturnType<typeof skillModels>,
	folder: string,
	options: InputOptions,
): (file: string) => Declared {
	const found = new Map<string, Declared>()
	const read = (file: string): Declared => {
		const reference = file.startsWith(referenceKey('')) ? file.slice(referenceKey('').length) : undefined
		if (reference === undefined && !isMarkdown(file)) return { spans: [], text: '', length: 0 }
		const path = resolve(folder, file)
		// A file under `evals/` is no file of the skill's walk, and one a reference links is outside the skill.
		const text = models.written(file) ?? (reference === undefined && isFile(path) ? readFileSync(path, 'utf8') : '')
		const front = reference === undefined ? undefined : givenFront(options.metadataOf?.(reference))
		const spans = declarationSpans(text, front)
		const kept = front && withoutDeclarationKeys(front)
		const composed = front === kept ? '' : JSON.stringify(front && withoutQualifiersKey(front)['metadata'])
		const source = modelText(text)
		return {
			spans,
			text: `${spans.map(({ start, end }) => source.slice(start, end)).join('\n')}${composed}`,
			length: source.length,
		}
	}
	return (file) => {
		if (!found.has(file)) found.set(file, read(file))
		return found.get(file) as Declared
	}
}

/** What an input covers, without the declarations of short keys in it, which it does not hash (R253). */
function withoutDeclared(coverage: InputCoverage, declarationsOf: (file: string) => Declared): InputCoverage {
	const texts = coverage.texts.map((item): CoveredText => {
		if (item.opaque) return item
		const { spans, length } = declarationsOf(item.file)
		if (!spans.length || item.unplaced || item.front) return item
		return { ...item, spans: spansWithout(item.spans ?? [{ start: 0, end: length }], spans) }
	})
	return { ...coverage, texts }
}

/** The state marks in the text a scope covers, by file and by the heading or bold ID each is on (D14). */
function statesOf(
	covers: Record<string, InputCoverage>,
	folder: string,
	models: ReturnType<typeof skillModels>,
): Record<string, string> {
	const found = new Map<string, Set<number>>()
	const out: Record<string, string> = {}
	for (const { texts } of Object.values(covers))
		for (const item of texts) {
			if (item.opaque || item.unplaced || item.front) continue
			const path = resolve(folder, item.file)
			const text = models.written(item.file) ?? (isMarkdown(path) && isFile(path) ? readFileSync(path, 'utf8') : '')
			for (const mark of stateMarks(modelText(text))) {
				if (item.spans && !item.spans.some(({ start, end }) => mark.at >= start && mark.at < end)) continue
				const seen = found.get(item.file) ?? new Set<number>()
				found.set(item.file, seen)
				if (seen.has(mark.at)) continue
				seen.add(mark.at)
				let key = `${item.file}#${mark.on}`
				for (let at = 2; key in out; at++) key = `${item.file}#${mark.on} ${at}`
				out[key] = mark.state
			}
		}
	return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
}

/**
 * What each scope reads, by scope in the order trigger, root, then each eval folder: the walk `inputHashes` hashes
 * and `scopeClosures` names, so the two never drift apart.
 */
function scopesOf(
	onDisk: SkillFiles,
	suite: EvalSuite,
	all: SuiteCase[],
	options: InputOptions,
): {
	scopes: Record<string, ScopeInputs>
	bases: Record<string, 'edges'>
	outside: Record<string, string>
	states: Record<string, Record<string, string>>
} {
	const written = readable(onDisk)
	const models = skillModels(written, options.resolve, {
		folderOf: options.folderOf,
		declared: new Set(declaredLoads(written.frontmatter)?.names ?? []),
		metadataOf: options.metadataOf,
		assetFile: options.assetFile,
	})
	const skillModel = models.model('SKILL.md')
	const skill = withoutOwnDeclarations(written, skillModel)
	const evalsFolder = join(skill.folder, 'evals')
	const unresolvedOf: Record<string, string[]> = {}
	// The files of an eval folder are inputs read whole.
	const folderFiles = (inputs: Record<string, string>) => each(inputs, (name) => wholeOf(name))
	const declared = new Set(declaredLoads(skill.frontmatter)?.names ?? [])
	const named = (reach: Reach, texts: string[]): Covered => {
		const files = reach.files.filter(isMarkdown)
		const read = [...texts, ...files.map((path) => readInput(join(skill.folder, path)))].join('\n')
		const out: Covered = { inputs: {}, covers: {} }
		// A reference that does not opt in reads on into what it links and loads, and those in turn (#673).
		const seen = new Set<string>()
		const queue = [...reach.names]
		while (queue.length) {
			const name = queue.shift() as string
			if (seen.has(name)) continue
			seen.add(name)
			const content = options.resolve?.(name)
			const front = givenFront(options.metadataOf?.(name))
			const found = referenceInputs(
				name,
				content === undefined ? undefined : withoutDeclarations(content, front),
				read,
				declaresQualifiers(content ?? '') ||
					(front?.['metadata'] as Record<string, unknown> | undefined)?.[qualifiersKey] !== undefined,
			)
			Object.assign(out.inputs, found.inputs)
			Object.assign(out.covers, found.covers)
			if (content === undefined || parseInstructionFile(modelText(content), `ref:${name}`, front)) continue
			const folder = options.folderOf?.(name)
			const walked = walkReference(content, folder, declared)
			for (const file of walked.files) {
				const input = `reference ${name} -> ${file.path}`
				out.inputs[input] = hashText(file.text)
				out.covers[input] = { read: 'whole', texts: folder === undefined ? [] : [{ file: resolve(folder, file.path) }] }
			}
			queue.push(...walked.names)
		}
		return out
	}
	const fileInputs = (reach: Reach) =>
		each(Object.fromEntries(reach.files.map((path) => [path, hashText(readInput(join(skill.folder, path)))])), (name) =>
			wholeOf(name),
		)
	const settings = each({ 'evals/evals.yaml settings': hashText(sharedSettings(suite.root)) }, () => ({
		read: 'part',
		texts: [{ file: 'evals/evals.yaml' }],
	}))
	// Where the text each input of `SKILL.md` hashes lies in it, as the instruction model reads the file (R28).
	const skillText = models.text('SKILL.md') ?? ''
	// The slices of `SKILL.md` do not hold its front matter, so they are told whether it declares qualifiers.
	const skillQualified = declaresQualifiers(models.written('SKILL.md') ?? '')
	const bodyAt = skillText.endsWith(skill.body) ? skillText.length - skill.body.length : undefined
	const inSkillFile = (spans: Span[]): CoveredText =>
		bodyAt === undefined ? { file: 'SKILL.md', unplaced: true } : { file: 'SKILL.md', spans }
	const part = (texts: CoveredText[]): InputCoverage => ({ read: 'part', texts })
	const frontmatter = each({ 'SKILL.md front matter': hashText(frontmatterWithoutListing(skill)) }, () =>
		part([{ file: 'SKILL.md', spans: frontSpans(skillText, ['description', 'argument-hint']) }]),
	)
	const body = splitLines(linesOf(skill.body, bodyAt ?? 0))
	const shared = textOf(body.shared)
	const rows = Object.fromEntries(
		Object.entries(body.rows).map(([name, lines]) => [name, lines.map((line) => line.text)]),
	)
	const rowSpans = Object.values(body.rows).flatMap(spansOf)
	const routerRow = (folder: string, instructions: string): Covered => {
		const own = body.rows[folder] ?? []
		return own.length
			? each({ [`SKILL.md router row for ${instructions}`]: hashText(textOf(own), skillQualified) }, () =>
					part([inSkillFile(spansOf(own))]),
				)
			: { inputs: {}, covers: {} }
	}

	const scopes: Record<string, Covered> = {}
	const description = skill.frontmatter?.['description']
	const hint = skill.frontmatter?.['argument-hint']
	const keys = frontKeySpans(skillText)
	const keyIn = (file: string, spans: Record<string, Span> | undefined, key: string): CoveredText =>
		spans?.[key] ? { file, spans: [spans[key] as Span] } : { file, unplaced: true }
	scopes[triggerScope] = merge(
		each({ description: hashText(typeof description === 'string' ? description : '') }, () =>
			part([keyIn('SKILL.md', keys, 'description')]),
		),
		hint === undefined
			? { inputs: {}, covers: {} }
			: each({ 'argument-hint': hashText(typeof hint === 'string' ? hint : JSON.stringify(hint)) }, () =>
					part([keyIn('SKILL.md', keys, 'argument-hint')]),
				),
		...otherSkills(skill.folder, options.otherSkills).map((folder) => {
			const other = readSkill(folder)
			const text = other?.frontmatter?.['description']
			const file = join(folder, 'SKILL.md')
			const otherKeys = isFile(file) ? frontKeySpans(modelText(readFileSync(file, 'utf8'))) : undefined
			return each({ [`description of ${basename(folder)}`]: hashText(typeof text === 'string' ? text : '') }, () =>
				part([keyIn(file, otherKeys, 'description')]),
			)
		}),
		settings,
	)
	const scopeFolders = new Set(suite.folders.map((folder) => folder.name))
	const bases: Record<string, 'edges'> = {}
	const unread: Record<string, [string, string][]> = {}
	if (skillModel) {
		const bodyStart = bodyStartOf(skillText)
		const line = (start: number, end: number): InstructionRange => ({ start, end, startLine: 1, endLine: 1 })
		const firstSection = skillModel.sections.find((item) => item.level === 2)
		const preamble = line(bodyStart, firstSection ? firstSection.range.start : skillText.length)
		const reachOfTexts = (texts: { text: string; from: string }[]) => reachOf(skill, texts, declared, true)
		const closed = (scope: string, closure: Closure, base: InstructionRange[], skip: (line: string) => boolean) => {
			unresolvedOf[scope] = closure.unresolved
			bases[scope] = 'edges'
			const own = closure.partial.find((item) => item.path === 'SKILL.md')
			const kept = outsideText(skillText, [...base, ...(own?.included ?? [])], bodyStart)
				.split('\n')
				.filter((text) => !skip(text))
				.join('\n')
			unread[scope] = [
				['SKILL.md', kept],
				...closure.partial
					.filter((item) => item.path !== 'SKILL.md')
					.map((item): [string, string] => [item.path, outsideText(item.text, item.included)]),
			]
			// Each file and named reference reached, whole or in part, is an input by its name (R225, R232).
			const items = [
				...closure.wholes.map((item) => ({ item, read: 'whole' as const })),
				...closure.slices.map((item) => ({
					item,
					read: item.name.includes('#') ? ('part' as const) : ('root' as const),
				})),
				...closure.linked.map((item) => ({ item, read: 'whole' as const })),
				...closure.missing.map((item) => ({ item, read: 'part' as const })),
			]
			return {
				inputs: Object.fromEntries(
					items.map(({ item }) => [
						item.name,
						// A slice is read as the file it is from says, so a qualifier in it is one.
						hashText(
							item.text,
							item.covers.some((covered) => declaresQualifiers(models.written(covered.file) ?? '')),
						),
					]),
				),
				covers: Object.fromEntries(items.map(({ item, read }) => [item.name, { read, texts: item.covers }])),
			}
		}
		// The root scope reads the text before the first `##` section and what no section with an id owns (R224).
		const rootRanges = rootRangesOf(skillModel, skillText)
		const rootText = splitBody(rootRanges.map((range) => skillText.slice(range.start, range.end)).join('\n')).shared
		const rootClosure = closureOf(
			models,
			[{ text: walkedText(rootText), from: '.' }],
			edgesIn(skillModel, rootRanges),
			reachOfTexts,
		)
		const spans = (ranges: InstructionRange[]) => ranges.map(({ start, end }) => ({ start, end }))
		scopes[rootScope] = merge(
			frontmatter,
			each({ 'SKILL.md root text': hashText(rootText, skillQualified) }, () =>
				part([inSkillFile(spansWithout(spans(rootRanges), rowSpans))]),
			),
			closed(rootScope, rootClosure, rootRanges, () => false),
			folderFiles(
				folderInputs(evalsFolder, 'evals', ownedPaths(all, evalsFolder, evalsFolder), (path) =>
					scopeFolders.has(path.split('/')[0] as string),
				),
			),
			settings,
		)
		// The shared part is the text of the model's preamble range, the range its outside hash leaves out (R226).
		const sharedPreamble = splitBody(skillText.slice(preamble.start, preamble.end)).shared
		// An instructions file's scope reads the whole file and what its edges reach; a heading decides nothing (R226).
		for (const folder of suite.folders) {
			const instructions = `references/${folder.name}.md`
			const own = rows[folder.name] ?? []
			const closure = closureOf(
				models,
				[
					{ text: walkedText(sharedPreamble), from: '.' },
					{ text: walkedText(own.join('\n')), from: '.' },
					{ text: `[${folder.name}](${instructions})`, from: '.' },
				],
				edgesIn(skillModel, [preamble]),
				reachOfTexts,
				{ whole: [instructions] },
			)
			const rowLines = new Set(own.map((text) => text.trim()))
			scopes[folder.name] = merge(
				frontmatter,
				each({ 'SKILL.md shared text': hashText(sharedPreamble, skillQualified) }, () =>
					part([inSkillFile(spansWithout(spans([preamble]), rowSpans))]),
				),
				routerRow(folder.name, instructions),
				closed(folder.name, closure, [preamble], (text) => rowLines.has(text.trim())),
				folderFiles(
					folderInputs(folder.folder, `evals/${folder.name}`, ownedPaths(all, folder.folder, evalsFolder), () => false),
				),
				settings,
			)
		}
	} else {
		const rootReach = reachOf(skill, [{ text: shared, from: '.' }], declared)
		scopes[rootScope] = merge(
			frontmatter,
			each({ 'SKILL.md body': hashText(shared, skillQualified) }, () => part([inSkillFile(spansOf(body.shared))])),
			fileInputs(rootReach),
			named(rootReach, [shared]),
			folderFiles(
				folderInputs(evalsFolder, 'evals', ownedPaths(all, evalsFolder, evalsFolder), (path) =>
					scopeFolders.has(path.split('/')[0] as string),
				),
			),
			settings,
		)
		const sharedParts = sectionLines(body.shared)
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
					textOf(sharedParts.preamble),
					...sharedParts.sections.filter((_, index) => used.has(index)).map((section) => textOf(section.lines)),
				].join('\n')
				reach = reachOf(skill, [{ text: usedText, from: '.' }, ...ownTexts], declared)
			}
			for (;;) {
				settle()
				const read = [
					...own,
					...reach.files.filter(isMarkdown).map((path) => readInput(join(skill.folder, path))),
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
			scopes[folder.name] = merge(
				frontmatter,
				each({ 'SKILL.md shared text': hashText(textOf(sharedParts.preamble), skillQualified) }, () =>
					part([inSkillFile(spansOf(sharedParts.preamble))]),
				),
				...sharedParts.sections.flatMap((section, index) =>
					used.has(index)
						? [
								each({ [`SKILL.md ## ${section.heading}`]: hashText(textOf(section.lines), skillQualified) }, () =>
									part([inSkillFile(spansOf(section.lines))]),
								),
							]
						: [],
				),
				routerRow(folder.name, instructions),
				fileInputs(reach),
				named(reach, [usedText, own.join('\n')]),
				folderFiles(
					folderInputs(folder.folder, `evals/${folder.name}`, ownedPaths(all, folder.folder, evalsFolder), () => false),
				),
				settings,
			)
		}
	}
	const declarationsOf = declarationsIn(models, skill.folder, options)
	// The declarations of the files a scope reads are no input of it, so they are text outside its inputs (R253, R257).
	for (const [scope, { covers }] of Object.entries(scopes)) {
		if (scope === triggerScope) continue
		const files = new Set(
			Object.values(covers).flatMap(({ texts }) => texts.flatMap((item) => (item.opaque ? [] : [item.file]))),
		)
		const declared = [...files].sort().flatMap((file): [string, string][] => {
			const { text } = declarationsOf(file)
			return text === '' ? [] : [[`${file} declarations`, text]]
		})
		if (declared.length) unread[scope] = [...(unread[scope] ?? []), ...declared]
	}
	const outside = Object.fromEntries(Object.entries(unread).map(([scope, parts]) => [scope, hashOf(parts)]))
	return {
		scopes: Object.fromEntries(
			Object.entries(scopes).map(([scope, { inputs, covers: all }]): [string, ScopeInputs] => {
				const covers = Object.fromEntries(
					Object.entries(all).map(([name, coverage]) => [name, withoutDeclared(coverage, declarationsOf)]),
				)
				const names = Object.keys(inputs)
				const read = (how: InputCoverage['read']) => names.filter((name) => covers[name]?.read === how).sort()
				return [
					scope,
					{ inputs, covers, whole: read('whole'), root: read('root'), unresolved: unresolvedOf[scope] ?? [] },
				]
			}),
		),
		bases,
		outside,
		states: Object.fromEntries(
			Object.entries(scopes).map(([scope, { covers }]) => [scope, statesOf(covers, written.folder, models)]),
		),
	}
}

/** The hash of a skill's built scripts, which are reported when they change and select no case (O13a, R179). */
export function builtScriptsHash(skill: SkillFiles): string | undefined {
	const scripts = skill.files.filter(isBuiltScript)
	if (!scripts.length) return undefined
	return hashOf(scripts.map((path) => [path, readFileSync(join(skill.folder, path), 'utf8')]))
}

/**
 * The layers a run reads a named reference from (R179), highest first: the managed tier, the plugin the skill is
 * developed in (`found`), the host plugin, and the skill's own defaults, when a skill is given.
 */
export function runLayers(
	layers: ReferenceLayers,
	found: SkillPlugin | undefined,
	skillFolder: string | undefined,
): ReferenceLayer[] {
	return [
		...layers.layers.filter((layer) => layer.tier === 'managed'),
		...(found ? [{ tier: 'plugin' as const, dir: join(found.root, 'references'), plugin: found.name }] : []),
		...layers.layers.filter(
			(layer) => layer.tier === 'plugin' && layer.origin === 'host' && layer.plugin !== found?.name,
		),
		...(skillFolder === undefined ? [] : [defaultLayer(skillFolder)]),
	]
}

function runResolved(layers: ReferenceLayers, skillFolder: string): (name: string) => ResolvedReference {
	const read = runLayers(layers, findSkillPlugin(skillFolder), skillFolder)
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

/** The composed front matter a run resolves for a named reference (reference K49), which its content does not hold. */
export function runMetadata(
	layers: ReferenceLayers,
	skillFolder: string,
): (name: string) => Record<string, unknown> | undefined {
	const resolved = runResolved(layers, skillFolder)
	return (name) => {
		const reference = resolved(name)
		if (reference.status !== 'found') return undefined
		// A layer whose front matter writes a declaration twice has none that reads (instruction-model/imports R5).
		const unread = reference.trace.contributions.some(({ path }) =>
			isFile(path) ? findRepeatedDeclaration(readFileSync(path, 'utf8')) !== undefined : false,
		)
		return unread && givenFront(reference.metadata) === undefined ? repeatedFront : reference.metadata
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

/**
 * The file a run reads an `asset:<file name>` target from: the asset loader's answer over the `assets/` folders beside
 * the `references/` folders a run reads a named reference from, the skill's own as the default.
 */
export function runAssetFile(layers: ReferenceLayers, skillFolder: string): (name: string) => string | undefined {
	const read = runLayers(layers, findSkillPlugin(skillFolder), skillFolder).map((layer) => ({
		...layer,
		tier: layer.tier as AssetLayer['tier'],
		dir: join(dirname(layer.dir), 'assets'),
		warning: undefined,
	}))
	return (name) => assetTargetFile(name, read)
}

/**
 * How a run resolves a named reference and an asset, as the four options `inputHashes` reads it through: its content, its composed
 * front matter, and the folder its links resolve against (#715). `skill test`, `skill check`, and `skill migrate` all
 * take them from here, so they hash a case's inputs the same way.
 */
export function runReferenceOptions(
	layers: ReferenceLayers,
	skillFolder: string,
): Required<Pick<InputOptions, 'resolve' | 'metadataOf' | 'folderOf' | 'assetFile'>> {
	return {
		assetFile: runAssetFile(layers, skillFolder),
		resolve: runResolver(layers, skillFolder),
		metadataOf: runMetadata(layers, skillFolder),
		folderOf: runFolder(layers, skillFolder),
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
		...runReferenceOptions(layers, skillFolder),
		otherSkills:
			setup.harness === 'claude-code'
				? await dependencySkillFolders(skillFolder, {
						folders: (setup.plugins ?? []).map((folder) => resolve(folder)),
						installed: await setup.installed().catch(() => []),
					})
				: [],
	}
}
