import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { effectiveFrontMatter, frontMatterBlock } from '../instruction-language/front-matter.js'
import type {
	InstructionDeclaration,
	InstructionEdge,
	InstructionModel,
} from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { isUrl } from '../instruction-language/parse-target.js'
import { instructionRecordKeys } from '../instruction-language/record-keys.js'
import { findRepeatedDeclaration } from '../instruction-language/repeated-declaration.js'
import { resolveInstructionEdges } from '../instruction-language/resolve-edges.js'
import { matchAddress } from '../instruction-language/section-address.js'
import {
	type SectionFacts,
	type SectionRead,
	sectionDependencies,
} from '../instruction-language/section-dependencies.js'
import type { InstalledPlugin } from '../plugins/installed-plugins.js'
import type { ReferenceLayers } from '../references/reference-layers.js'
import { declaredLoads } from '../references/reference-loads.js'
import {
	bodyStartOf,
	type CoveredText,
	frontKeySpans,
	modelText,
	type Span,
	skillModels,
} from '../skill-design/dependency-closure.js'
import {
	type CaseDefinition,
	type InputOptions,
	runInputOptions,
	runSources,
	type ScopeClosures,
	type ScopeInputs,
	scopeClosures,
} from '../skill-design/input-hashes.js'
import { criteriaItems, inSkill, readSkill, type SkillFiles } from '../skill-design/skill-files.js'
import { pluginSkills, sharedReferencePlugin } from '../skill-design/skill-plugin.js'
import type { ComposedReference } from './composed-reference.js'
import type { InstructionAssets } from './instruction-assets.js'
import type { SavedCompare } from './instruction-compare.js'
import { type MeasuredText, measuredTexts } from './stored-comparisons.js'

/**
 * `instruction explain`: what each section of an opted-in instruction file reads directly, what it reaches, what
 * depends on it, and what a change to it would make stale; and for an eval case of a skill, everything its scope reads,
 * as `skill test` hashes it. What reads a piece of the file is told by the text each hashed input covers, as the pass
 * that hashes it reports it, never by the input's name. It reads files and changes none.
 */

/** One input that reads a part of an entry's own text, and the scopes that hash it. */
export type ReadPart = { input: string; scopes: string[] }

/**
 * Why what a change would make stale can list more than one edit stales: `parts`, the scopes are listed by the part of
 * the text each reads, and a change stales only those that read the part it is in; `criteria-ids`, the cases that follow
 * the skill's criteria list go stale only when a criterion id changes; `unplaced`, an input's text could not be placed
 * in the file, so it counts as read anywhere in it; `reference-front-matter`, the front matter of a file a named
 * reference resolves from counts as read by every scope that reads the reference, as a key there can change what the
 * reference resolves to, though most keys do not.
 */
export type MayListMore = 'parts' | 'criteria-ids' | 'unplaced' | 'reference-front-matter'

/** The cases of a skill that holds the file's own skill which a change would make stale, as `EnclosingStale` lists them. */
export type EnclosingStale = {
	skill: string
	cases: string[]
	/** The cases whose own definition holds the file. */
	ownDefinition: string[]
}

/** What a change to a plugin's shared reference would make stale in one skill of that plugin (R42). */
export type LoadedByStale = {
	skill: string
	scopes: string[]
	cases: string[]
	/** The cases whose own definition holds the file. */
	ownDefinition?: string[]
	/** Each input that hashes some of the entry's own text, with the scopes that read it, by input. */
	parts: ReadPart[]
}

/**
 * What a change to a section or a file root would make stale. `sections` come from the edges; in a skill, `scopes` are
 * those whose inputs hash some of the entry's own text, and `cases` the cases of those scopes, with every case whose own
 * definition holds the file (`ownDefinition`) and, for the text that holds the skill's criteria list, every case whose
 * rubrics follow it (`criteriaList`). `parts` gives each input that reads the entry's text with its scopes.
 */
export type StaleFacts = {
	sections: string[]
	/** Those of `sections` that read only an entry of it, so a change outside that entry does not make them stale. */
	byEntry?: string[]
	scopes?: string[]
	cases?: string[]
	/** The cases whose own definition (R180: its files folder, setup script, or stubs) holds the file. */
	ownDefinition?: string[]
	/** The cases whose rubrics follow the skill's criteria list, when the entry holds that list. */
	criteriaList?: string[]
	/** The cases of each skill that holds the file's own skill, such as one whose eval fixture holds a whole skill. */
	enclosing?: EnclosingStale[]
	/** For a plugin's shared reference, each skill of the plugin that reads the entry (R42). */
	loadedBy?: LoadedByStale[]
	/** Each input that hashes some of the entry's own text, with the scopes that read it, by input. */
	parts?: ReadPart[]
	/** The keys of the file's front matter that no scope reads, for the file root. */
	unread?: string[]
	/** For the root of a file that declares short keys, each declaration with the scopes that read it (R35). */
	declarations?: ReadDeclaration[]
	/** What else reads the entry and is not listed, each as a sentence. */
	notListed?: string[]
	/** Why the lists can hold more than one edit stales; absent when they are exact for any edit to the entry's text. */
	mayListMore?: MayListMore[]
}

/**
 * A declaration of a short key, and the scopes a dependency that uses the key belongs to: a change to it makes those
 * stale, and no scope when no dependency uses it (R35). `key` is absent for what a reference implements by its own line.
 */
export type ReadDeclaration = Pick<InstructionDeclaration, 'key' | 'kind' | 'target' | 'line'> & {
	scopes: string[]
	/** For a plugin's shared reference, the scopes of each skill of the plugin (R42). */
	loadedBy?: { skill: string; scopes: string[] }[]
}

/** A criterion of the skill as the skill tools read it, with its line in its file, from 1; one with no `C<n>` has no id (R43). */
export type HeldCriterion = { id?: string; line: number }

/** A criterion a case names, and where the skill holds it; neither when the skill's list does not hold it (R44). */
export type NamedCriterion = { id: string; at?: string; line?: number }

/** A stored `instruction compare` result a change would make stale, by the name it is kept under (R45). */
export type StaleComparison = Pick<MeasuredText, 'name' | 'at' | 'winner' | 'wordings'> & {
	/** The sections it measures that depend on the changed one; absent when it measures the changed text itself. */
	through?: string[]
}

/** One section's facts as explain gives them, with the scopes and cases a change to it would make stale in a skill. */
export type ExplainedSection = Omit<SectionFacts, 'stale' | 'staleByEntry'> & {
	heading?: string
	/** The skill's criteria its own text holds, in file order; absent when it holds none. */
	criteria?: HeldCriterion[]
	stale: StaleFacts
	/** For a file of no skill, the stored comparisons a change to it would make stale; empty when there is none. */
	comparisons?: StaleComparison[]
	/** The stored comparisons that measured another text of it, so are out of date already; absent when there is none. */
	outdated?: string[]
}

/** The explanation of a file's sections (UC1, UC2): its model, and the facts of each section beside it. */
export type SectionsExplanation = {
	file: string
	/** The skill the file belongs to, by its folder's name; absent for a file of no skill. */
	skill?: string
	/** Why the skill's evals cannot be read, when they cannot; its sections then name no scope or case. */
	evals?: { problem: string }
	/** The plugin whose skills were searched for what reads the file, a shared reference of it (R42). */
	searched?: string
	/** What the lists hold and what they leave out, each as a sentence, said once for the file. */
	notes: string[]
	/** The named reference the file is a layer of, when more than one layer composes it: the file opts in as it does. */
	composed?: ComposedReference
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
	/** Whether the rubrics it tests follow the skill's criteria list, as its entry names no `criteria` of its own. */
	followsCriteria?: true
	/** The criteria its entry names, each with the section or file that holds it; absent when it names none. */
	criteria?: NamedCriterion[]
	/**
	 * The skills that hold the file's own skill and have a case of the same name, when it answers for the own skill's
	 * case; `--case` cannot name theirs.
	 */
	alsoIn?: string[]
	/**
	 * With `--section`: the section the address names, whether the scope reads its own text and through which inputs,
	 * whether the file is in the case's own definition, and whether the section holds the criteria list it follows.
	 */
	section?: {
		name: string
		inClosure: boolean
		through: string[]
		ownDefinition: boolean
		criteriaList?: true
		mayListMore?: MayListMore[]
	}
	/** The named reference the file is a layer of, when more than one layer composes it: the file opts in as it does. */
	composed?: ComposedReference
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

/** A skill as a default run of `skill test` hashes it: its files, its options, and where its references come from. */
export type SkillContext = {
	skill: SkillFiles
	/** How a run of the skill resolves its named references, as `skill test` takes them. */
	inputs: InputOptions
	/** The files a run reads a named reference from, so a file a reference resolves from is known by its name too. */
	sourcesOf: (name: string) => readonly string[]
}

/** The plugin a shared reference belongs to, and its skills, each as a run hashes it (R42). */
export type SharedIn = { plugin: string; skills: SkillContext[] }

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
	/** The skills above the file's own skill that also hold the file, from `enclosingSkills`, each as a run hashes it. */
	enclosing?: SkillContext[] | undefined
	/** The plugin whose shared references folder holds the file, from `sharedContexts`, when it is in no skill. */
	shared?: SharedIn | undefined
	/** The comparisons `instruction compare` has saved, for a file of no skill (R45). */
	saved?: SavedCompare[] | undefined
	/** The named reference the file is a layer of, from `composedReference`, whose opt-in is the file's (R41). */
	composed?: ComposedReference | undefined
	/** The assets `instruction check` looks for from each file, for a file of no skill; a file of a skill reads them as a run does. */
	assets?: InstructionAssets | undefined
}

/** The nearest folder from `folder` up, itself included, whose `SKILL.md` lists `path`; the walk stops at a repository root. */
function skillAbove(folder: string, path: string): SkillFiles | undefined {
	let at = folder
	for (;;) {
		if (existsSync(join(at, 'SKILL.md'))) {
			const skill = readSkill(at)
			if (skill?.files.includes(inSkill(skill, path))) return skill
		}
		const parent = dirname(at)
		if (parent === at || existsSync(join(at, '.git'))) return undefined
		at = parent
	}
}

/**
 * The skill a file belongs to: the nearest folder above it, itself included, that holds a `SKILL.md` and lists the
 * file among its files; the walk stops at a folder that holds `.git`. Undefined when there is none.
 */
export function skillOfFile(path: string): SkillFiles | undefined {
	return skillAbove(dirname(path), path)
}

/**
 * The skills above a file's own skill that also hold the file, nearest first, such as a skill whose eval fixture holds
 * a whole skill; the walk stops at a repository root, as `skillOfFile`'s does.
 */
export function enclosingSkills(path: string, skill: SkillFiles): SkillFiles[] {
	const found: SkillFiles[] = []
	let below = skill
	for (;;) {
		if (existsSync(join(below.folder, '.git'))) return found
		const parent = dirname(below.folder)
		if (parent === below.folder) return found
		const next = skillAbove(parent, path)
		if (!next) return found
		found.push(next)
		below = next
	}
}

/** Skills with the options a default run of `skill test` hashes each with (R22). */
async function contextsOf(
	skills: SkillFiles[],
	layers: () => Promise<ReferenceLayers>,
	installed: () => Promise<readonly InstalledPlugin[]>,
): Promise<SkillContext[]> {
	if (!skills.length) return []
	const read = await layers()
	return Promise.all(
		skills.map(async (item) => ({
			skill: item,
			inputs: await runInputOptions(read, item.folder, { harness: 'claude-code', installed }),
			sourcesOf: runSources(read, item.folder),
		})),
	)
}

/** The plugin whose shared references folder holds a file, with its skills (R42); undefined for a file in no such folder. */
export async function sharedContexts(
	path: string,
	layers: () => Promise<ReferenceLayers>,
	installed: () => Promise<readonly InstalledPlugin[]>,
): Promise<SharedIn | undefined> {
	const plugin = sharedReferencePlugin(path)
	if (!plugin) return undefined
	const skills = pluginSkills(plugin.root).flatMap((folder) => readSkill(folder) ?? [])
	return { plugin: plugin.name, skills: await contextsOf(skills, layers, installed) }
}

/**
 * The file's own skill and every skill above it that holds it, each as `contextsOf` gives it, so the command and its
 * tests take them from one place.
 */
export async function skillContexts(
	path: string,
	layers: () => Promise<ReferenceLayers>,
	installed: () => Promise<readonly InstalledPlugin[]>,
): Promise<SkillContext[]> {
	const skill = skillOfFile(path)
	return skill ? contextsOf([skill, ...enclosingSkills(path, skill)], layers, installed) : []
}

type Models = {
	model: (key: string) => InstructionModel | undefined
	files: InstructionModel[]
}

/** The front matter to read a file with in place of its own, by the key its models know it by. */
type GivenFront = (key: string) => Record<string, unknown> | undefined

/** The models of a skill's files and named references, resolved as `skill test` resolves them. */
function skillFileModels(skill: SkillFiles, inputs: InputOptions, givenOf?: GivenFront): Models {
	const declared = new Set(declaredLoads(skill.frontmatter)?.names ?? [])
	const models = skillModels(skill, inputs.resolve, {
		folderOf: inputs.folderOf,
		assetFile: inputs.assetFile,
		declared,
		metadataOf: inputs.metadataOf,
		givenOf,
	})
	const files = skill.files
		.filter((path) => /\.mdx?$/i.test(path) && !path.startsWith('evals/'))
		.flatMap((path) => models.model(path) ?? [])
	return { model: models.model, files }
}

/** The models of the files beside a file of no skill, read relative to its folder; a named reference is not looked up. */
function folderModels(folder: string, assets: InstructionAssets | undefined, givenOf?: GivenFront): Models {
	const parsed = new Map<string, InstructionModel | undefined>()
	const exists = (key: string) => {
		const file = join(folder, key)
		return !key.startsWith('ref:') && existsSync(file) && statSync(file).isFile()
	}
	const parse = (key: string) => {
		if (!parsed.has(key))
			parsed.set(
				key,
				exists(key) ? parseInstructionFile(readFileSync(join(folder, key), 'utf8'), key, givenOf?.(key)) : undefined,
			)
		return parsed.get(key)
	}
	const lookup = (key: string) => {
		if (!exists(key)) return undefined
		const model = parse(key)
		return {
			model,
			repeated:
				model === undefined &&
				givenOf?.(key) === undefined &&
				findRepeatedDeclaration(readFileSync(join(folder, key), 'utf8')) !== undefined,
		}
	}
	const resolved = new Map<string, InstructionModel | undefined>()
	const model = (key: string) => {
		if (!resolved.has(key)) {
			const found = parse(key)
			resolved.set(key, found && resolveInstructionEdges(found, lookup, undefined, assets?.(join(folder, key))))
		}
		return resolved.get(key)
	}
	return { model, files: [] }
}

/**
 * The explained file's model. When the file is a layer of a composed reference, it opts in exactly when that reference
 * does (R41): its own reading, dropped when the reference does not opt in, and read again with the reference's version
 * in its front matter when only another layer opts in. Its sections, ids, and edges are its own either way.
 */
function modelOf(
	request: ExplainRequest,
	models: Models,
	rel: string,
	reread: (givenOf: GivenFront) => Models,
): InstructionModel | undefined {
	const own = models.model(rel)
	const { composed } = request
	if (!composed) return own
	if (composed.version === undefined) return undefined
	if (own) return own
	const front = effectiveFrontMatter(frontMatterBlock(modelText(request.text))?.value)
	const given = { ...front, metadata: { ...(front?.['metadata'] as object | undefined), ail: composed.version } }
	return reread((key) => (key === rel ? given : undefined)).model(rel)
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
 * Where a covered text lies in the explained file: the spans of its text, whether they could be placed, and, for a
 * named reference, the file's front matter, which counts as read with it (`front`).
 */
type Placed = { spans: Span[]; unplaced?: true; front?: Span }

/**
 * A skill as it reads the explained file: the scopes and cases of its evals, and how the text each input hashes lies in
 * the file, from its path in the skill, its absolute path, or a named reference a run reads from it.
 */
type Reader = SkillContext & {
	closures: ScopeClosures
	place: (text: CoveredText) => Placed | undefined
}

function readerOf(context: SkillContext, closures: ScopeClosures, path: string, text: string): Reader {
	const rel = inSkill(context.skill, path)
	const own = realPath(path)
	const placed = new Map<string, { at: number; length: number; from: number } | 'unplaced' | undefined>()
	// Where the text a run resolves for a named reference lies in the file, when the file is what the run reads it from.
	const referenceAt = (name: string) => {
		if (!placed.has(name)) {
			const sources = context.sourcesOf(name)
			const content = context.inputs.resolve?.(name)
			let at: { at: number; length: number; from: number } | 'unplaced' | undefined
			if (sources.some((source) => realPath(source) === own)) {
				const read = content === undefined ? undefined : modelText(content)
				const core = read?.replace(/\n+$/, '')
				const index = core === undefined || sources.length !== 1 ? -1 : text.indexOf(core)
				if (read === undefined || index < 0 || text.indexOf(core as string, index + 1) >= 0) at = 'unplaced'
				else {
					// The resolver drops the front matter and the blank lines after it, so an edit there reaches the text too.
					const bodyStart = bodyStartOf(text)
					const from = bodyStart <= index && !text.slice(bodyStart, index).trim() ? bodyStart : index
					at = { at: index, length: read.length, from }
				}
			}
			placed.set(name, at)
		}
		return placed.get(name)
	}
	const place = (covered: CoveredText): Placed | undefined => {
		const whole = { start: 0, end: text.length }
		if (covered.file.startsWith('ref:')) {
			const at = referenceAt(covered.file.slice('ref:'.length))
			if (at === undefined) return undefined
			if (covered.front) {
				// The input of the composed front matter (R238): it lies in the front matter of each file that supplies it.
				const frontEnd = bodyStartOf(text)
				if (!frontEnd) return { spans: [] }
				const front = { start: 0, end: frontEnd }
				return { spans: [front], front }
			}
			if (at === 'unplaced' || covered.unplaced) return { spans: [whole], unplaced: true }
			const spans = covered.spans ?? [{ start: 0, end: at.length }]
			// The front matter is no part of the text the run resolves, but a key there, such as how the layers merge, can
			// change it: it counts as read by every input of the reference.
			const frontEnd = bodyStartOf(text)
			const front = frontEnd ? { start: 0, end: frontEnd } : undefined
			return {
				spans: [
					...(front ? [front] : []),
					...spans.map((span) => ({
						start: span.start === 0 ? at.from : span.start + at.at,
						end: Math.min(span.end + at.at, text.length),
					})),
				],
				...(front ? { front } : {}),
			}
		}
		const here = isAbsolute(covered.file) ? realPath(covered.file) === own : covered.file === rel
		if (!here) return undefined
		if (covered.unplaced) return { spans: [whole], unplaced: true }
		return { spans: covered.spans ?? [whole] }
	}
	return { ...context, closures, place }
}

const overlaps = (spans: Span[], region: Span[]) =>
	spans.some((span) => region.some((part) => Math.max(span.start, part.start) < Math.min(span.end, part.end)))

/** How much of a region the spans cover, as the length of the region they leave out. */
function uncovered(region: Span[], spans: Span[]): number {
	let left = 0
	for (const part of region) {
		const inside = spans
			.map((span) => ({ start: Math.max(span.start, part.start), end: Math.min(span.end, part.end) }))
			.filter((span) => span.end > span.start)
			.sort((a, b) => a.start - b.start)
		let at = part.start
		for (const span of inside) {
			if (span.start > at) left += span.start - at
			at = Math.max(at, span.end)
		}
		left += Math.max(0, part.end - at)
	}
	return left
}

/**
 * The inputs of a scope whose text overlaps a region of the file, each with the spans of the file it hashes, and
 * whether any could not be placed.
 */
function readsOf(
	reader: Reader,
	scope: ScopeInputs,
	region: Span[],
): { inputs: string[]; spans: Span[]; byInput: Record<string, Span[]>; unplaced: boolean; front: boolean } {
	const byInput: Record<string, Span[]> = {}
	let unplaced = false
	let front = false
	for (const [input, coverage] of Object.entries(scope.covers)) {
		const found = coverage.texts.flatMap((text) => {
			const at = reader.place(text)
			return at && overlaps(at.spans, region) ? [at] : []
		})
		if (!found.length) continue
		byInput[input] = found.flatMap((at) => at.spans)
		if (found.some((at) => at.unplaced)) unplaced = true
		if (found.some((at) => at.front && overlaps([at.front], region))) front = true
	}
	const inputs = Object.keys(byInput).sort()
	return { inputs, spans: inputs.flatMap((input) => byInput[input] as Span[]), byInput, unplaced, front }
}

/**
 * Whether one edit anywhere in a region stales exactly the same scopes: every stretch of it is read by every scope
 * that reads any of it. `reads` gives each scope's spans of the file.
 */
function evenlyRead(region: Span[], reads: { scope: string; spans: Span[] }[]): boolean {
	const all = new Set(reads.map((item) => item.scope))
	const cuts = [
		...new Set([...region, ...reads.flatMap((item) => item.spans)].flatMap((span) => [span.start, span.end])),
	].sort((a, b) => a - b)
	for (let index = 0; index + 1 < cuts.length; index++) {
		const piece = { start: cuts[index] as number, end: cuts[index + 1] as number }
		if (!overlaps([piece], region)) continue
		const scopes = new Set(reads.filter((item) => overlaps(item.spans, [piece])).map((item) => item.scope))
		if (scopes.size !== all.size) return false
	}
	return true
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

/** Whether the region holds some of the skill's criteria list, which the cases that name no criteria follow. */
const holdsCriteria = (reader: Reader, region: Span[]) =>
	reader.closures.criteria.texts.some((text) => {
		const at = reader.place(text)
		return at !== undefined && overlaps(at.spans, region)
	})

/** Each of a skill's criteria, as the skill tools read them (`criteriaItems`), by the name of what holds it (R43). */
function heldCriteria(
	skill: SkillFiles,
	modelIn: (file: string) => InstructionModel | undefined,
): (HeldCriterion & { at: string })[] {
	const items = criteriaItems(skill)?.items ?? []
	if (!items.length) return []
	// The reader counts the lines of `SKILL.md` from its body, which ends the file.
	const lineCount = (text: string) => text.split('\n').length
	const front = lineCount(readFileSync(join(skill.folder, 'SKILL.md'), 'utf8')) - lineCount(skill.body)
	return items.map(({ id, file, line }) => {
		const at = (file === 'SKILL.md' ? front : 0) + line + 1
		const model = modelIn(file)
		const owner = model?.owned.sections.find((item) =>
			item.ranges.some((range) => at >= range.startLine && at <= range.endLine),
		)
		return {
			...(id === undefined ? {} : { id }),
			line: at,
			at: owner ? `${file}#${model?.sections[owner.section]?.name}` : file,
		}
	})
}

/** What a change to a region of the file would make stale in one skill, by the text each input hashes. */
function staleIn(reader: Reader, region: Span[], path: string) {
	const parts = new Map<string, Set<string>>()
	const reads: { scope: string; spans: Span[] }[] = []
	let unplaced = false
	let front = false
	for (const [name, scope] of Object.entries(reader.closures.scopes)) {
		const found = readsOf(reader, scope, region)
		if (found.inputs.length) reads.push({ scope: name, spans: found.spans })
		if (found.unplaced) unplaced = true
		if (found.front) front = true
		for (const input of found.inputs) parts.set(input, (parts.get(input) ?? new Set()).add(name))
	}
	const scopes = [...new Set([...parts.values()].flatMap((names) => [...names]))].sort()
	const ownDefinition = owningCases(reader.closures, path)
	const criteriaList = holdsCriteria(reader, region) ? reader.closures.criteria.cases : []
	const cases = [
		...new Set([
			...Object.entries(reader.closures.scopeOf)
				.filter(([, scope]) => scopes.includes(scope))
				.map(([id]) => id),
			...ownDefinition,
			...criteriaList,
		]),
	].sort()
	const byPart = [...parts]
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([input, names]): ReadPart => ({ input, scopes: [...names].sort() }))
	// A change stales only the scopes that read the part it is in: exact when every stretch of the text is read by every
	// scope listed, else the list may hold more.
	const split = byPart.length > 0 && !evenlyRead(region, reads)
	const mayListMore: MayListMore[] = [
		...(split ? (['parts'] as const) : []),
		...(criteriaList.length ? (['criteria-ids'] as const) : []),
		...(unplaced ? (['unplaced'] as const) : []),
		...(front ? (['reference-front-matter'] as const) : []),
	]
	return { scopes, cases, ownDefinition, criteriaList, parts: byPart, mayListMore }
}

/** The names the file goes by in the skill: its path in the skill, then `reference <name>` for each named reference a run reads from it. */
function labelsOf(request: ExplainRequest, rel: string, closures: ScopeClosures | undefined, models: Models): string[] {
	const { sourcesOf } = request
	if (!sourcesOf) return [rel]
	const names = new Set<string>()
	for (const scope of Object.values(closures?.scopes ?? {}))
		for (const coverage of Object.values(scope.covers))
			for (const text of coverage.texts) if (text.file.startsWith('ref:')) names.add(text.file.slice('ref:'.length))
	for (const file of models.files) for (const edge of file.edges) if (edge.reference) names.add(edge.reference)
	const own = realPath(request.path)
	const aliases = [...names]
		.sort()
		.filter((name) => sourcesOf(name).some((path) => realPath(path) === own))
		.map((name) => `reference ${name}`)
	return [rel, ...aliases]
}

function closuresOf(skill: SkillFiles, inputs: InputOptions | undefined): ScopeClosures | ExplainFailure {
	// The criteria a case with no `criteria` of its own tests, as `skill test` takes them.
	const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
	const read = scopeClosures(skill, inputs ?? {}, criteria)
	return 'problem' in read ? { code: read.code, problem: read.problem } : read
}

/** The readers of each of the skills whose evals can be read. */
function readersOf(contexts: SkillContext[] | undefined, request: ExplainRequest, text: string): Reader[] {
	return (contexts ?? []).flatMap((context) => {
		const closures = closuresOf(context.skill, context.inputs)
		return 'problem' in closures ? [] : [readerOf(context, closures, request.path, text)]
	})
}

/** The section that holds the one at `index`: the nearest heading above it of a higher level. */
function parentOf(model: InstructionModel, index: number): number | undefined {
	const level = model.sections[index]?.level ?? 1
	for (let i = index - 1; i >= 0; i--) if ((model.sections[i]?.level ?? level) < level) return i
	return undefined
}

/** Finds the section an address names in a model, or why it cannot, as `instruction find` does. */
function sectionOf(request: ExplainRequest, model: InstructionModel, address: string): number | ExplainFailure {
	const match = matchAddress(model, address)
	if (match.status === 'found') {
		if (match.kind === 'section') return match.index
		// An entry's facts are those of the section with an id that holds it: the one its address borrows (instruction-explain
		// R5, R40; instruction-model R49), not a subsection with no id it may sit in.
		const entry = model.entries?.[match.index]
		let owner = entry?.section
		while (owner !== undefined && !model.sections[owner]?.unit) owner = parentOf(model, owner)
		const held = owner ?? entry?.section
		if (held !== undefined) return held
		return {
			code: 'section-not-found',
			problem: `the address ${address} names an entry of ${request.file} that no section holds, so it has no section to explain`,
		}
	}
	if (match.status === 'ambiguous')
		return {
			code: 'section-ambiguous',
			problem: `the address ${address} matches more than one section or entry of ${request.file}`,
			paths: match.paths,
		}
	return { code: 'section-not-found', problem: `no section or entry of ${request.file} matches the address ${address}` }
}

/** The reference a file is a layer of, and what it is composed from, lowest layer first. */
const layerWords = ({ reference, layers }: ComposedReference) =>
	`a layer of the reference ${reference}, composed, lowest first, from ${layers.join(', ')}`

/** The statement for a layer of a composed reference that opts in: the layers, and where the opt-in came from (R41). */
const composedNote = (composed: ComposedReference) =>
	`the file is ${layerWords(composed)}; the opt-in comes from ${composed.optInFrom === undefined ? 'the comment form in the composed text' : `the front matter of ${composed.optInFrom}`}`

const notOptedIn = ({ file, composed }: ExplainRequest): ExplainFailure => ({
	code: 'not-opted-in',
	problem: composed
		? `${file} is ${layerWords(composed)}, which does not opt in to the instruction language, so it has no model to explain`
		: `${file} does not opt in to the instruction language, so it has no model to explain`,
})

/** The stored comparisons a change to one entry would make stale, and those of it already out of date (R45). */
function comparisonsOf(
	measured: MeasuredText[],
	entry: Pick<SectionFacts, 'name' | 'stale'>,
	regionIn: (name: string) => Span[],
): Pick<ExplainedSection, 'comparisons' | 'outdated'> {
	const region = regionIn(entry.name)
	const comparisons = measured.flatMap(({ name, at, winner, wordings, span, current }): StaleComparison[] => {
		if (!current) return []
		if (overlaps([span], region)) return [{ name, at, winner, wordings }]
		const through = entry.stale.filter((other) => overlaps([span], regionIn(other)))
		return through.length ? [{ name, at, winner, wordings, through }] : []
	})
	const outdated = measured
		// The entry whose text starts what it compared: a whole file's is the root, a section's the one with its id.
		.filter(({ span, current }) => !current && overlaps([{ start: span.start, end: span.start + 1 }], region))
		.map(({ name }) => name)
	return { comparisons, ...(outdated.length ? { outdated } : {}) }
}

/** The text an entry owns: for a section with an id, its own and that of its subsections with no id; for the root, the rest. */
function regionOf(model: InstructionModel, text: string, section: number | undefined): Span[] {
	const spans = (ranges: { start: number; end: number }[]) => ranges.map(({ start, end }) => ({ start, end }))
	if (section !== undefined) return spans(model.owned.sections.find((item) => item.section === section)?.ranges ?? [])
	const bodyStart = bodyStartOf(text)
	return [...(bodyStart ? [{ start: 0, end: bodyStart }] : []), ...spans(model.owned.root)]
}

/**
 * A statement said once for every explanation of sections: what the lists are for. An edit that changes what an input
 * is, such as a new link, a router row's target, or a heading the criteria list is read from, is outside them.
 */
const textEdits =
	'what a change would make stale is for an edit that adds, removes, or changes no id, edge, link, router row, or heading'

/**
 * The statement for a file of no skill: any skill may load it by a reference name, or hold it in a case's own files,
 * and none is searched (R32).
 */
const notSearched =
	'the file is in no skill: skills that load it by a reference name, and skills whose cases hold it in their own files, are not searched, so a change may stale cases of theirs that are not listed'

/** The skills a file of no skill may stale cases of, which are not searched: all, or those outside the plugin searched. */
const unsearched = (searched: string | undefined) =>
	`the ${searched === undefined ? 'skills' : `skills outside the plugin ${searched}`} that load the file by a reference name or hold it in a case's own files`

/** The statements for a plugin's shared reference: which skills are searched, and which of them cannot be (R42). */
function sharedNotes({ plugin, skills }: SharedIn): string[] {
	const unread = skills.flatMap(({ skill, inputs }) => {
		const read = closuresOf(skill, inputs)
		// A skill with no evals has no case a change could stale, so only evals that do not read are worth a word.
		return 'problem' in read && read.code === 'evals-invalid'
			? [
					`the evals of the skill ${skill.folderName} cannot be read (${read.problem}), so no scope or case of it is listed`,
				]
			: []
	})
	return [
		`the file is a shared reference of the plugin ${plugin}, whose skills are searched for scopes and cases that read it: ${unsearched(plugin)} are not searched, so a change may stale cases of theirs that are not listed`,
		...unread,
	]
}

/** Explains a file's sections, one section, or an eval case, from the file's model and, in a skill, its scopes. */
export function explainInstruction(request: ExplainRequest): SectionsExplanation | CaseExplanation | ExplainFailure {
	const { skill } = request
	const rel = skill ? inSkill(skill, request.path) : basename(request.path)
	const read = (givenOf?: GivenFront) =>
		skill
			? skillFileModels(skill, request.inputs ?? {}, givenOf)
			: folderModels(dirname(request.path), request.assets, givenOf)
	const models = read()
	const model = modelOf(request, models, rel, read)
	const text = modelText(request.text)
	if (request.case !== undefined) return explainCase(request, model, text)
	if (!model) return notOptedIn(request)
	let only: number | undefined
	if (request.section !== undefined) {
		const found = sectionOf(request, model, request.section)
		if (typeof found !== 'number') return found
		only = found
	}
	const closures = skill ? closuresOf(skill, request.inputs) : undefined
	const scoped = closures && !('problem' in closures) ? closures : undefined
	const reader =
		skill && scoped
			? readerOf(
					{ skill, inputs: request.inputs ?? {}, sourcesOf: request.sourcesOf ?? (() => []) },
					scoped,
					request.path,
					text,
				)
			: undefined
	const enclosing = skill ? readersOf(request.enclosing, request, text) : []
	const shared = skill ? undefined : request.shared
	const loaders = readersOf(shared?.skills, request, text)
	const labels = labelsOf(request, rel, scoped, models)
	const facts = sectionDependencies(model, models.files, (key) => models.model(key), labels.slice(1))
	const keys = frontKeySpans(text) ?? {}
	const held = skill ? heldCriteria(skill, (file) => (file === rel ? model : models.model(file))) : []
	const measured = skill || !request.saved ? undefined : measuredTexts(request.path, text, model, request.saved)
	const sectionByName = new Map(facts.map((item) => [item.name, item.section]))
	const declarations = declarationsRead(model, text, reader, loaders)
	const regionIn = (name: string) => (sectionByName.has(name) ? regionOf(model, text, sectionByName.get(name)) : [])
	const sections = facts
		.filter((item) => only === undefined || item.section === only)
		.map(({ stale, staleByEntry, ...item }): ExplainedSection => {
			const byEntry = staleByEntry ? { byEntry: staleByEntry } : {}
			const declared = item.section === undefined && declarations.length ? { declarations } : {}
			const section = item.section === undefined ? undefined : model.sections[item.section]
			const heading = section?.heading
			const criteria = held.filter(({ at }) => at === item.name).map(({ at: _at, ...criterion }) => criterion)
			const named = {
				...item,
				...(heading === undefined ? {} : { heading }),
				...(criteria.length ? { criteria } : {}),
			}
			const region = regionOf(model, text, item.section)
			const outer = enclosing.flatMap((other): EnclosingStale[] => {
				const found = staleIn(other, region, request.path)
				return found.cases.length
					? [{ skill: other.skill.folderName, cases: found.cases, ownDefinition: found.ownDefinition }]
					: []
			})
			// A skill above that reads the file through a scope, not its own definition, may read only a part of it.
			const outerParts = outer.some((other) => other.cases.length > other.ownDefinition.length)
			if (!reader) {
				const loaded = loaders.map((other) => ({
					skill: other.skill.folderName,
					...staleIn(other, region, request.path),
				}))
				const loadedBy = loaded
					.filter((found) => found.cases.length || found.scopes.length)
					.map(
						({ skill, scopes, cases, ownDefinition, parts }): LoadedByStale => ({
							skill,
							scopes,
							cases,
							...(ownDefinition.length ? { ownDefinition } : {}),
							parts,
						}),
					)
				const mayListMore = [...new Set(loaded.flatMap((found) => found.mayListMore))]
				return {
					...named,
					stale: {
						sections: stale,
						...byEntry,
						...(loadedBy.length ? { loadedBy } : {}),
						...declared,
						...(mayListMore.length ? { mayListMore } : {}),
						...(outer.length ? { enclosing: outer, ...(outerParts ? { mayListMore: ['parts' as const] } : {}) } : {}),
					},
					...(measured ? comparisonsOf(measured, { name: item.name, stale }, regionIn) : {}),
				}
			}
			const found = staleIn(reader, region, request.path)
			const isRoot = item.section === undefined
			const unread = isRoot
				? Object.entries(keys)
						.filter(([, span]) => !someInputReads(reader, [span]))
						.map(([key]) => key)
						.sort()
				: []
			const mayListMore = [...new Set<MayListMore>([...found.mayListMore, ...(outerParts ? (['parts'] as const) : [])])]
			const description = isRoot && rel === 'SKILL.md' && keys['description'] !== undefined
			return {
				...named,
				stale: {
					sections: stale,
					...byEntry,
					scopes: found.scopes,
					cases: found.cases,
					...(found.ownDefinition.length ? { ownDefinition: found.ownDefinition } : {}),
					...(found.criteriaList.length ? { criteriaList: found.criteriaList } : {}),
					...(outer.length ? { enclosing: outer } : {}),
					...(isRoot || mayListMore.includes('parts') || found.parts.length > 1 ? { parts: found.parts } : {}),
					...(unread.length ? { unread } : {}),
					...declared,
					...(description
						? {
								notListed: [
									'the trigger scopes of the other skills that run beside this one, which read its description',
								],
							}
						: {}),
					...(mayListMore.length ? { mayListMore } : {}),
				},
			}
		})
	return {
		file: request.file,
		...(skill ? { skill: skill.folderName } : {}),
		...(closures && 'problem' in closures ? { evals: { problem: closures.problem } } : {}),
		...(shared ? { searched: shared.plugin } : {}),
		notes: [
			textEdits,
			...(skill ? [] : shared ? sharedNotes(shared) : [notSearched]),
			...(request.composed ? [composedNote(request.composed)] : []),
		],
		...(request.composed ? { composed: request.composed } : {}),
		model,
		sections,
	}
}

/**
 * The scopes of a skill a dependency written with the short key belongs to: those that read the text the dependency is
 * in, or, for one of an entry, that read that entry (skill-design/test R239). A skill that does not opt in takes no input
 * from a dependency (R178), so none of its scopes reads what the key stands for.
 */
function scopesUsing(reader: Reader, model: InstructionModel, text: string, key: string): string[] {
	const opted = parseInstructionFile(readFileSync(join(reader.skill.folder, 'SKILL.md'), 'utf8'), 'SKILL.md')
	if (opted === undefined) return []
	const lines = text.split('\n')
	const startOf = (line: number) => lines.slice(0, line - 1).reduce((at, one) => at + one.length + 1, 0)
	const uses = model.edges.filter((edge) => edge.key === key)
	const ofThisFile = (scope: ScopeInputs, input: string) =>
		(scope.covers[input]?.texts ?? []).some((covered) => reader.place(covered) !== undefined)
	const reads = (scope: ScopeInputs, edge: InstructionEdge) => {
		if (edge.entry === undefined) {
			const start = startOf(edge.line)
			return readsOf(reader, scope, [{ start, end: start + (lines[edge.line - 1]?.length ?? 0) }]).inputs.length > 0
		}
		const at = model.entries?.[edge.entry]?.range.start ?? -1
		const holding = (model.entries ?? []).filter(({ range }) => at >= range.start && at < range.end)
		return Object.keys(scope.covers).some((input) =>
			holding.some(({ name }) => name !== undefined && input.endsWith(`#${name}`) && ofThisFile(scope, input)),
		)
	}
	return Object.entries(reader.closures.scopes)
		.filter(([, scope]) => uses.some((edge) => reads(scope, edge)))
		.map(([name]) => name)
		.sort()
}

/** Each declaration of the file with the scopes that read it, when some skill's scopes are known; none otherwise (R35). */
function declarationsRead(
	model: InstructionModel,
	text: string,
	own: Reader | undefined,
	loaders: Reader[],
): ReadDeclaration[] {
	if (!own && !loaders.length) return []
	return (model.declarations ?? []).map(({ key, kind, target, line }) => {
		const scopesOf = (reader: Reader) => (key === undefined ? [] : scopesUsing(reader, model, text, key))
		const loadedBy = loaders
			.map((other) => ({ skill: other.skill.folderName, scopes: scopesOf(other) }))
			.filter(({ scopes }) => scopes.length > 0)
		return {
			...(key === undefined ? {} : { key }),
			kind,
			target,
			line,
			scopes: own ? scopesOf(own) : [],
			...(loadedBy.length ? { loadedBy } : {}),
		}
	})
}

/** Whether some input of some scope hashes text in the spans. */
function someInputReads(reader: Reader, spans: Span[]): boolean {
	return Object.values(reader.closures.scopes).some((scope) => readsOf(reader, scope, spans).inputs.length > 0)
}

function explainCase(
	request: ExplainRequest,
	model: InstructionModel | undefined,
	text: string,
): CaseExplanation | ExplainFailure {
	const { skill } = request
	if (!skill)
		return {
			code: 'no-skill',
			problem: `${request.file} belongs to no skill: no folder above it holds a SKILL.md that lists it, so it has no eval cases`,
		}
	const closures = closuresOf(skill, request.inputs)
	const name = request.case as string
	const holding = readersOf(request.enclosing, request, text)
	const own =
		'problem' in closures
			? undefined
			: readerOf(
					{ skill, inputs: request.inputs ?? {}, sourcesOf: request.sourcesOf ?? (() => []) },
					closures,
					request.path,
					text,
				)
	// A case the file's own skill does not have, or cannot read, may be one of a skill above it that holds the file; a
	// case both have answers for the own skill, and says which others have it too.
	const has = (reader: Reader) => reader.closures.scopeOf[name] !== undefined
	const reader = own && has(own) ? own : holding.find(has)
	if (!reader) {
		if ('problem' in closures && !holding.length) return closures
		const casesOf = (other: Reader) => Object.keys(other.closures.scopeOf).sort().join(', ')
		return {
			code: 'unknown-case',
			problem: [
				`no case ${name} in the skill ${skill.folderName}${holding.length ? ' or a skill that holds it' : ''}`,
				own
					? `the cases are ${casesOf(own)}`
					: `the evals of the skill ${skill.folderName} cannot be read (${(closures as ExplainFailure).problem})`,
				...holding.map(
					(other) => `the skill ${other.skill.folderName}, which holds it, has the cases ${casesOf(other)}`,
				),
			].join('; '),
		}
	}
	const alsoIn = reader === own ? holding.filter(has).map((other) => other.skill.folderName) : []
	const scopeName = reader.closures.scopeOf[name] as string
	const scope = reader.closures.scopes[scopeName]
	if (!scope)
		return {
			code: 'unknown-case',
			problem: `no case ${name} in the skill ${reader.skill.folderName}; the cases are ${Object.keys(reader.closures.scopeOf).sort().join(', ')}`,
		}
	const follows = reader.closures.criteria.cases.includes(name)
	const names = reader.closures.named[name]
	const held = names ? heldCriteria(reader.skill, skillFileModels(reader.skill, reader.inputs).model) : []
	const criteria = names?.map((id): NamedCriterion => ({ ...held.find((item) => item.id === id), id }))
	let section: CaseExplanation['section']
	if (request.section !== undefined) {
		if (!model) return notOptedIn(request)
		const found = sectionOf(request, model, request.section)
		if (typeof found !== 'number') return found
		const region = regionOf(model, text, found)
		const read = readsOf(reader, scope, region)
		const criteriaList = follows && holdsCriteria(reader, region)
		const mayListMore: MayListMore[] = [
			...(read.inputs.length && uncovered(region, read.spans) > 0 ? (['parts'] as const) : []),
			...(criteriaList ? (['criteria-ids'] as const) : []),
			...(read.unplaced ? (['unplaced'] as const) : []),
			...(read.front ? (['reference-front-matter'] as const) : []),
		]
		section = {
			name: `${inSkill(reader.skill, request.path)}#${model.sections[found]?.name ?? (model.sections[found]?.idPath as string)}`,
			inClosure: read.inputs.length > 0,
			through: read.inputs,
			ownDefinition: owningCases(reader.closures, request.path).includes(name),
			...(criteriaList ? { criteriaList: true as const } : {}),
			...(mayListMore.length ? { mayListMore } : {}),
		}
	}
	return {
		file: request.file,
		skill: reader.skill.folderName,
		case: name,
		scope: scopeName,
		inputs: Object.keys(scope.inputs).sort(),
		whole: scope.whole,
		rootOnly: scope.root,
		unresolved: scope.unresolved,
		definition: reader.closures.definitions[name] as CaseDefinition,
		...(follows ? { followsCriteria: true as const } : {}),
		...(criteria?.length ? { criteria } : {}),
		...(alsoIn.length ? { alsoIn } : {}),
		...(section ? { section } : {}),
		...(request.composed ? { composed: request.composed } : {}),
		...(model ? { model } : {}),
	}
}

const list = (names: string[]) => (names.length ? names.join(', ') : 'none')

/** The words for what `skill test` hashes with a case, beside its scope's inputs (R180). */
const ownDefinitionWords = "the case's own definition, which skill test hashes with the case"

/** The words for each reason a list may hold more than one edit stales. */
const mayListMoreWords: Record<MayListMore, string> = {
	parts: 'a change stales only the scopes that read the part of the text it is in',
	'criteria-ids': 'a change that keeps every criterion id stales none of the cases that follow the criteria list',
	unplaced: "a named reference's text could not be placed in the file, so it counts as read anywhere in it",
	'reference-front-matter':
		'the front matter counts as read by every scope that reads the named reference this file resolves: when the reference opts in, any key of it but `description`, the declarations of short keys, and the record keys (' +
		instructionRecordKeys.map((key) => `\`${key}\``).join(', ') +
		') is an input of its own, and a record key, or any key of one that did not opt in, stales them only through what the reference resolves to',
}

const reasons = (items: MayListMore[]) => items.map((item) => mayListMoreWords[item]).join('; ')

/** How one edge a section declares reads: where it leads, or why it leads nowhere, with the model's own message. */
function readLine(read: SectionRead, model: InstructionModel): string {
	const part = read.address === undefined ? '' : `\`${read.address}\` of `
	const written = `line ${read.line}: ${read.target}${read.standsFor === undefined ? '' : ` (${part}${read.standsFor})`}`
	if (read.leadsTo !== undefined && isUrl(read.leadsTo)) return `${written} (a URL, not followed)`
	if (read.leadsTo !== undefined) return `${written} -> ${read.leadsTo}`
	if (read.status === 'unchecked') return `${written}: not checked`
	const problem = model.problems.find(
		(item) =>
			item.code === 'unresolved-edge' &&
			item.line === read.line &&
			item.message.startsWith(`the edge \`${read.target}\``),
	)
	return `${written}: unresolved, ${problem?.message ?? read.reason ?? 'it names nothing'}`
}

/** A stored comparison in the text report: its name, what it found, and why a change here reaches it. */
const comparisonWords = ({ name, winner, at, through }: StaleComparison) =>
	`${name} (winner ${winner}, saved ${at}${through ? `, measures ${through.join(', ')}, which depends on this` : ''})`

/** One declaration of a short key, with the scopes that read it. */
function declarationLine({ key, kind, target, line, scopes, loadedBy }: ReadDeclaration): string {
	const readBy = [
		...(scopes.length ? [scopes.join(', ')] : []),
		...(loadedBy ?? []).map((other) => `${other.scopes.join(', ')} of the skill ${other.skill}`),
	]
	const what = key === undefined ? `implements ${target}` : `${key} (${kind}) ${target}`
	return `      line ${line}: ${what}: ${readBy.length ? `read by ${readBy.join('; ')}` : 'read by no scope'}`
}

function sectionText(
	item: ExplainedSection,
	{ model, skill, searched }: Pick<SectionsExplanation, 'model' | 'skill' | 'searched'>,
): string[] {
	// What a file of no skill stales is never known whole, as some skills are not searched.
	const unknown = skill === undefined
	const lines = [item.section === undefined ? `${item.name} (file root)` : `${item.name} (${item.heading})`]
	const {
		sections,
		byEntry,
		scopes,
		cases,
		ownDefinition,
		criteriaList,
		enclosing,
		loadedBy,
		parts,
		unread,
		declarations,
		notListed,
		mayListMore,
	} = item.stale
	const staleNothing = !sections.length && !scopes?.length && !cases?.length && !enclosing?.length
	// Said only when it is true: nothing it reads, and nothing, section, scope, or case, that would go stale.
	if (!item.reads.length && !item.dependedOnBy.length && staleNothing && !unknown)
		lines.push('  no edge, and nothing depends on it')
	else {
		if (item.reads.length) lines.push('  reads directly:', ...item.reads.map((read) => `    ${readLine(read, model)}`))
		else lines.push('  reads directly: none')
		lines.push(`  reaches: ${list(item.reaches)}`, `  depended on by: ${list(item.dependedOnBy)}`)
	}
	if (item.criteria?.length)
		lines.push(`  criteria: ${item.criteria.map(({ id, line }) => `${id ?? 'no id'} (line ${line})`).join(', ')}`)
	const stale = [
		...(sections.length ? [`    sections: ${sections.join(', ')}`] : []),
		...(byEntry?.length
			? [`      ${byEntry.join(', ')}: only a change to the entry it reads, not to the rest of this text`]
			: []),
		...(scopes?.length ? [`    scopes: ${scopes.join(', ')}`] : []),
		...(cases?.length ? [`    cases: ${cases.join(', ')}`] : []),
		...(ownDefinition?.length
			? [`      ${ownDefinition.join(', ')}: the file is part of ${ownDefinitionWords}, not something its scope reads`]
			: []),
		...(criteriaList?.length
			? [
					`      ${criteriaList.join(', ')}: the rubrics it tests follow the skill's criteria list, which this text holds`,
				]
			: []),
		...(enclosing ?? []).flatMap((other) => [
			`    cases of the skill ${other.skill}, which holds this one: ${other.cases.join(', ')}`,
			...(other.ownDefinition.length
				? [
						`      ${other.ownDefinition.join(', ')}: the file is part of ${ownDefinitionWords}, not something its scope reads`,
					]
				: []),
		]),
		...(loadedBy ?? []).flatMap((other) => [
			...(other.scopes.length ? [`    scopes of the skill ${other.skill}: ${other.scopes.join(', ')}`] : []),
			...(other.cases.length ? [`    cases of the skill ${other.skill}: ${other.cases.join(', ')}`] : []),
			...(other.ownDefinition?.length
				? [
						`      ${other.ownDefinition.join(', ')}: the file is part of ${ownDefinitionWords}, not something its scope reads`,
					]
				: []),
		]),
		...(notListed ?? []).map((line) => `    not listed: ${line}`),
		...(mayListMore?.length ? [`    may list more: ${reasons(mayListMore)}`] : []),
		...(parts?.length
			? [
					item.section === undefined ? '    by part of the file root:' : '    by part of the section:',
					...parts.map((part) => `      ${part.input}: ${part.scopes.join(', ')}`),
				]
			: []),
		...(unread?.length ? [`    read by no scope: ${unread.join(', ')} in the front matter`] : []),
		...(declarations?.length ? ['    declarations of short keys:', ...declarations.map(declarationLine)] : []),
	]
	const here = searched === undefined ? 'no section here' : `no section here, and no case of the plugin ${searched}`
	const none = unknown ? `${here}; not searched: ${unsearched(searched)}` : 'nothing'
	lines.push(
		stale.length ? '  a change would make stale:' : `  a change would make stale: ${none}`,
		...stale,
		...(stale.length && unknown ? [`    not searched: ${unsearched(searched)}`] : []),
		...(item.comparisons
			? [`  stored comparisons of this file it would make stale: ${list(item.comparisons.map(comparisonWords))}`]
			: []),
		...(item.outdated ? [`  stored comparisons already out of date: ${item.outdated.join(', ')}`] : []),
	)
	return lines
}

/** The text report of an explanation: plain, sorted, and the same each time for the same files. */
export function explainText(explained: SectionsExplanation | CaseExplanation): string {
	if ('case' in explained) {
		const lines = [
			`case ${explained.case} of the skill ${explained.skill}, scope ${explained.scope}: ${explained.inputs.length} inputs (marked [whole] when read whole, [root only] when read at its root only: the text before its first ## heading and the text no ## or deeper section with an id owns; --section tells whether a section is read)`,
			...(explained.alsoIn?.length
				? [
						`${explained.alsoIn.length > 1 ? 'the skills' : 'the skill'} ${explained.alsoIn.join(', ')}, which ${explained.alsoIn.length > 1 ? 'hold this one, also have' : 'holds this one, also has'} a case ${explained.case}; this answers for the skill ${explained.skill}`,
					]
				: []),
			...explained.inputs.map(
				(name) =>
					`  ${name}${explained.whole.includes(name) ? ' [whole]' : explained.rootOnly.includes(name) ? ' [root only]' : ''}`,
			),
			explained.unresolved.length ? 'edges that did not resolve:' : 'edges that did not resolve: none',
			...explained.unresolved.map((line) => `  ${line}`),
		]
		const { definition } = explained
		lines.push(
			`${ownDefinitionWords}:`,
			`  its entry in ${definition.entry}`,
			`  the rubrics it tests, in evals/evals.yaml: ${list(definition.rubrics)}${explained.followsCriteria ? " (the skill's criteria list, as its entry names no criteria)" : ''}`,
			...(explained.criteria
				? [
						`  the criteria it names: ${explained.criteria.map(({ id, at, line }) => (at === undefined ? `${id}, not in the skill's criteria list` : `${id} in ${at} (line ${line})`)).join('; ')}`,
					]
				: []),
			...(definition.files === undefined ? [] : [`  its files folder ${definition.files}`]),
			...(definition.setup === undefined ? [] : [`  its setup script ${definition.setup}`]),
			...(definition.stubs.length ? [`  its stubs, named in its entry: ${definition.stubs.join(', ')}`] : []),
		)
		const { section } = explained
		if (section)
			lines.push(
				[
					`section ${section.name}: ${section.inClosure ? `in the closure, read through ${section.through.join(', ')}` : 'not in the closure'}`,
					...(section.ownDefinition ? [`the file is part of ${ownDefinitionWords}`] : []),
					...(section.criteriaList ? ["it holds the skill's criteria list, which the case's rubrics follow"] : []),
					...(section.mayListMore?.length ? [`may list more: ${reasons(section.mayListMore)}`] : []),
				].join('; '),
				...(explained.composed ? [`note: ${composedNote(explained.composed)}`] : []),
			)
		return `${lines.join('\n')}\n`
	}
	const head = explained.skill
		? explained.evals
			? `${explained.model.path}: in the skill ${explained.skill}, whose evals cannot be read (${explained.evals.problem}), so no scope or case`
			: `${explained.model.path}: in the skill ${explained.skill}`
		: explained.searched === undefined
			? `${explained.model.path}: in no skill, so no scope or case`
			: `${explained.model.path}: in no skill, a shared reference of the plugin ${explained.searched}`
	const lines = [
		head,
		...explained.notes.map((note) => `note: ${note}`),
		...explained.sections.flatMap((item) => sectionText(item, explained)),
	]
	return `${lines.join('\n')}\n`
}
