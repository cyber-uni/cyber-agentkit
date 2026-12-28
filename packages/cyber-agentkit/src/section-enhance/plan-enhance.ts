import { optInMarker } from '../instruction-language/language-version.js'
import type { DeclaredSections, SectionDestination, SectionMetadata } from '../section-history/declared-sections.js'
import { normalizeText } from '../section-history/declared-sections.js'
import {
	type InvalidHistory,
	type JudgedSection,
	type JudgeResult,
	judgeSections,
	type MisplacedSection,
	sameText,
	type UnjudgedSection,
	type VerdictCollision,
} from '../section-judge/judge-sections.js'
import { type RecognisedSection, recogniseSections } from './recognise-sections.js'

/** The file an offer is written to: the repository's `AGENTS.md`, or the global agent instructions file. */
export type EnhanceFile = 'repository' | 'global'

/**
 * What `enhance` does with one plugin section (instruction-enhance UC4):
 * - `offer`: the newer wording merged with the owner's sentences, for the owner to approve (R47, R48);
 * - `add`: a section the file lacks, for its destination, once the skill's agent finds the owner does not already
 *   cover it (R45, R46);
 * - `ask`: the owner is asked what to keep before anything is written (R20);
 * - `leave`: the owner's own section, left alone (R17);
 * - `already-global`: held by the global file at its current wording, reported and not offered again (R44);
 * - `nothing`: current, or the merged text equals what the file holds (R47);
 * - `tell-where`: the file it belongs in does not opt in, or was not given; the owner is told where it belongs (R21),
 *   with the destination's reason, and for the global file is offered the repository's `AGENTS.md` instead (R56);
 * - `tag`: the file, which opts in, holds the section without an id, recognised by its text; it is not added a second
 *   time, and the owner is offered the tagging in the plan's `adopt` (R68);
 * - `unresolved`: the file holds it twice or where the model accepts none; nothing is offered.
 */
export type EnhanceAction =
	| 'offer'
	| 'add'
	| 'ask'
	| 'leave'
	| 'already-global'
	| 'nothing'
	| 'tell-where'
	| 'tag'
	| 'unresolved'

export type EnhanceItem = {
	plugin: string
	/** The history key, `<plugin>:<id path>`; it is also the address the section is found by. */
	key: string
	id: string
	action: EnhanceAction
	/**
	 * The file a write for this item goes to, for `offer`, `add`, and `ask`, and the file that holds a `nothing` or
	 * `already-global` section; the file it belongs in, for `tell-where`.
	 */
	file?: EnhanceFile
	/** The verdict of the section in the file that holds it, when it is judged there. */
	verdict?: JudgedSection['verdict']
	/** The section's text in the file, without its heading line. */
	found?: string
	/** For `offer`: the text to write, without the heading line. */
	merged?: string
	/**
	 * The section as the plugin ships it now, heading line included: for `add`, what is added; for a section the file
	 * holds, the newer wording the skill's agent may offer when the plugin's `staleWhen` test is met (R57).
	 */
	text?: string
	/** For `ask`: where the owner's change and the plugin's collide. */
	collisions?: VerdictCollision[]
	/** The section's destination, from its front matter, defaulting to the repository. */
	destination: SectionDestination
	/** The reason the front matter gives after the destination, for the skill to show the owner (R42, R56). */
	destinationReason?: string
	/**
	 * For `tell-where` of a section that belongs in the global file: the file the owner may pick instead, the
	 * repository's `AGENTS.md`; it is written only if the owner picks it (R56). The section's wording is in `text`.
	 */
	alternative?: EnhanceFile
	/** The plugin's coverage test and staleness guidance for the section (K7), for the skill's agent. */
	coveredWhen?: string
	staleWhen?: string
	/** For `tell-where`, `unresolved`: why. */
	reason?: string
}

/**
 * What the owner may approve for one file that does not opt in, or that holds recognised sections without an id
 * (instruction-enhance#R64, R68): the opt-in marker, and an id for each section recognised by its text (one approval,
 * R72), and for each section matching by heading only a confirmation of its own (R67). It is offered even when no
 * section is recognised (R71).
 */
export type AdoptOffer = {
	file: EnhanceFile
	path?: string
	/** Whether the file lacks the opt-in marker. */
	optIn: boolean
	/** The sections recognised by their text, given an id by the one approval. */
	tag: RecognisedSection[]
	/** The sections matching by heading only, each given an id only when the owner confirms it. */
	confirm: RecognisedSection[]
	/** Set when the offer cannot be written, and why. */
	blocked?: string
}

export type EnhanceFileState = {
	status: JudgeResult['status'] | 'not-given'
	path?: string
	/** With `repeated-declaration`, a file that cannot be read: the line of the second declaration, and what is wrong. */
	line?: number
	message?: string
}

export type EnhancePlan = {
	repository: EnhanceFileState
	global: EnhanceFileState
	items: EnhanceItem[]
	/** The opt-in and tagging each file offers the owner (R64, R68); empty when none is needed. */
	adopt: AdoptOffer[]
	invalidHistory: InvalidHistory[]
	unjudged: UnjudgedSection[]
}

export type EnhanceInput = {
	repository: { text: string; path: string }
	global?: { text: string; path: string } | undefined
	plugins: readonly DeclaredSections[]
}

/** Whether the text carries the section's claim, as `<!-- ail plugin: name:section -->`, in a file that is not judged. */
const holdsId = (text: string, key: string) =>
	new RegExp(`<!--\\s*ail\\s[^>]*\\bplugin:\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:;|-->)`).test(text)

const byKey = (a: { key: string }, b: { key: string }) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)

/**
 * Plans what `enhance` does with each plugin section of the repository's `AGENTS.md` and, when given, the global agent
 * instructions file (instruction-enhance#R17, R21, R44, R45, R47, R48). Pure: it reads and writes nothing, and the same
 * inputs give the same plan (R2). Whether the owner already covers a `missing` section is the skill's agent's to decide
 * (R46); the plan names the plugin's coverage test beside the `add`.
 */
export function planEnhance(input: EnhanceInput): EnhancePlan {
	const repo = judgeSections({ ...input.repository, plugins: input.plugins })
	// A file that does not opt in gives no verdicts; judging a file that holds nothing lists the sections that can be judged.
	const probe =
		repo.status === 'judged'
			? repo
			: judgeSections({ text: `${optInMarker}\n`, path: 'AGENTS.md', plugins: input.plugins })
	const global = input.global ? judgeSections({ ...input.global, plugins: input.plugins }) : undefined
	const metaOf = new Map<string, { meta: SectionMetadata; text: string }>()
	for (const plugin of input.plugins)
		for (const [id, section] of plugin.sections)
			metaOf.set(`${plugin.plugin}:${id}`, { meta: section.meta ?? {}, text: normalizeText(section.text) })
	const state = (judged: typeof repo | undefined, path: string | undefined): EnhanceFileState =>
		judged === undefined
			? { status: 'not-given' }
			: {
					status: judged.status,
					...(path ? { path } : {}),
					...(judged.line === undefined ? {} : { line: judged.line }),
					...(judged.message === undefined ? {} : { message: judged.message }),
				}
	/** Why nothing is written to a file that is not judged. */
	const notWritten = (judged: typeof repo) =>
		judged.status === 'repeated-declaration'
			? `cannot be read, so nothing is written to it: ${judged.message}`
			: 'does not opt in to the instruction language, so nothing is written to it unless the owner approves its opt-in'
	const adopt: AdoptOffer[] = []
	const untagged = new Map<EnhanceFile, Set<string>>()
	for (const [file, given, judged] of [
		['repository', input.repository, repo],
		['global', input.global, global],
	] as const) {
		// A file that cannot be read takes no opt-in and no id.
		if (!given || !judged || judged.status === 'repeated-declaration') continue
		const found = recogniseSections({ text: given.text, path: given.path, plugins: input.plugins })
		untagged.set(file, new Set(found.recognised.map((one) => one.key)))
		const optIn = !found.optedIn
		if (!optIn && found.recognised.length === 0 && found.headingOnly.length === 0) continue
		adopt.push({
			file,
			path: given.path,
			optIn,
			tag: found.recognised,
			confirm: found.headingOnly,
			...(found.blocked === undefined ? {} : { blocked: found.blocked }),
		})
	}
	const items: EnhanceItem[] = []
	const keys = new Map<string, { plugin: string; id: string }>()
	for (const judged of [probe, repo, global])
		for (const one of [...(judged?.verdicts ?? []), ...(judged?.misplaced ?? [])])
			keys.set(one.key, { plugin: one.plugin, id: one.id })
	for (const [key, { plugin, id }] of keys) {
		const declared = metaOf.get(key)
		const destination: SectionDestination = declared?.meta.destination ?? 'repository'
		const base = {
			plugin,
			key,
			id,
			destination,
			...(declared?.meta.destinationReason === undefined ? {} : { destinationReason: declared.meta.destinationReason }),
			...(declared?.meta.coveredWhen === undefined ? {} : { coveredWhen: declared.meta.coveredWhen }),
			...(declared?.meta.staleWhen === undefined ? {} : { staleWhen: declared.meta.staleWhen }),
		}
		const misplaced = (judged: typeof repo | undefined): MisplacedSection | undefined =>
			judged?.misplaced.find((one) => one.key === key)
		const inRepo = repo.verdicts.find((one) => one.key === key && one.verdict !== 'missing')
		// the repository's copy decides when it holds the section (R52); the global file's placement matters only without one
		const placed = misplaced(repo) ?? (inRepo ? undefined : misplaced(global))
		if (placed) {
			items.push({ ...base, action: 'unresolved', reason: `${placed.case}: ${placed.message}` })
			continue
		}
		const inGlobal = global?.verdicts.find((one) => one.key === key && one.verdict !== 'missing')
		const held = inRepo ?? inGlobal
		if (held) {
			const file: EnhanceFile = inRepo ? 'repository' : 'global'
			items.push({
				...base,
				...decide(held, file, file === 'global'),
				...(declared === undefined ? {} : { text: declared.text }),
			})
			continue
		}
		// A file holds it without an id, recognised by its text, whichever file it belongs in and whether or not that
		// file opts in: tag it where it is held, never add it a second time or tell where it belongs (R68, R73)
		const tagIn = (['repository', 'global'] as const).find((file) => untagged.get(file)?.has(key))
		if (tagIn !== undefined) {
			items.push({
				...base,
				action: 'tag',
				file: tagIn,
				reason: `the ${tagIn} file holds this section without an id, recognised by its text; it is given its id by the owner's approval of the tagging, and is not added a second time`,
			})
			continue
		}
		// The file lacks the section: it is an addition for its destination.
		const wording = declared?.text ?? ''
		const invalid = declared?.meta.invalidDestination
		if (invalid !== undefined) {
			items.push({
				...base,
				action: 'unresolved',
				reason: `the section names the destination "${invalid}", which is neither global nor repository, so it is not offered anywhere`,
			})
			continue
		}
		if (destination === 'repository') {
			items.push(
				repo.status === 'judged'
					? { ...base, action: 'add', file: 'repository', verdict: 'missing', text: wording }
					: {
							...base,
							action: 'tell-where',
							file: 'repository',
							reason: `the repository file ${notWritten(repo)}`,
						},
			)
		} else if (global?.status === 'judged') {
			items.push({ ...base, action: 'add', file: 'global', verdict: 'missing', text: wording })
		} else if (input.global && global && holdsId(input.global.text, key)) {
			// Reading a file is not writing it (R21): a global file with no model gives no verdicts, but a section it
			// carries under the plugin's id is still held there, so it is reported and never offered again (R44, R46).
			items.push({
				...base,
				action: 'already-global',
				file: 'global',
				reason: `the global agent instructions file holds this section by its id, and its wording is not judged; the file ${notWritten(global)}`,
			})
		} else {
			const because = declared?.meta.destinationReason === undefined ? '' : ` (${declared.meta.destinationReason})`
			items.push({
				...base,
				action: 'tell-where',
				file: 'global',
				text: wording,
				...(repo.status === 'judged' ? { alternative: 'repository' as const } : {}),
				reason: `${
					global
						? `the section belongs in the global agent instructions file, which ${notWritten(global)}`
						: 'the section belongs in the global agent instructions file, which was not given'
				}${because}${repo.status === 'judged' ? "; the repository's AGENTS.md is the alternative, written only if the owner picks it" : ''}`,
			})
		}
	}
	items.sort(byKey)
	return {
		repository: state(repo, input.repository.path),
		global: state(global, input.global?.path),
		items,
		adopt,
		invalidHistory: probe.invalidHistory,
		unjudged: probe.unjudged,
	}
}

/** The action for a section the file holds, from its verdict (R17, R20, R44, R47, R48). */
export function decide(
	held: JudgedSection,
	file: EnhanceFile,
	inGlobal: boolean,
): Pick<EnhanceItem, 'action' | 'file' | 'verdict' | 'found' | 'merged' | 'collisions'> {
	const seen = { verdict: held.verdict, ...(held.found === undefined ? {} : { found: held.found }) }
	switch (held.verdict) {
		case "owner's own":
			return { ...seen, action: 'leave', file }
		case 'current':
			return { ...seen, action: inGlobal ? 'already-global' : 'nothing', file }
		case 'outdated':
		case 'edited':
			if (held.merged === undefined)
				return {
					...seen,
					action: 'ask',
					file,
					...(held.collisions === undefined ? {} : { collisions: held.collisions }),
				}
			if (sameText(held.merged, held.found ?? '')) return { ...seen, action: 'nothing', file }
			return { ...seen, action: 'offer', file, merged: held.merged }
		default:
			return { ...seen, action: 'ask', file }
	}
}
