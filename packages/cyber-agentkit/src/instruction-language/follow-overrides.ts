import type { Declaration } from './declaration.js'
import { renamedDeclaration } from './declaration-edit.js'
import { followed, type InstructionFileText, otherFiles, renamedAddress, under, usesOf } from './find-uses.js'
import { isIdentifier } from './identifier.js'
import { type InstructionHome, instructionHome } from './instruction-home.js'
import type { InstructionModel, InstructionSection } from './instruction-model.js'
import { matchedSections, modeOf, parentOf, placesOver, type ReadInstruction, readInstruction } from './overrides.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { placeSection } from './place-section.js'
import { everySeal, type InstructionResealed, resealedIn, sealsWithin } from './renew-seals.js'
import { changeDeclarations } from './rewrite-uses.js'
import { headingAnchor, matchAddress } from './section-address.js'
import { sectionsEnd, subtreeEnd } from './shift-headings.js'
import { asWritten, normalizedText, replaceSpans } from './source-text.js'
import { type InstructionWrittenOver, writeWrittenOver } from './written-over.js'

/*
 * A change to a file's declarations also changes the files laid over it, so that each still says the same of the same
 * statements (instruction-model/rename-across-files R20 to R23, and the like of move, split, and merge).
 */

/** An override that would not stand over the same statements after a change, so no file is changed. */
export type InstructionBrokenOverride = { status: 'broken-override'; path: string }

/** What a change did to the declarations of the file below. */
export type InstructionFollowed = {
	/** The id path a declaration has afterwards, by the one it had. */
	moved: (idPath: string) => string
	/** The declaration the change gave another id, by the id and the id path it had. */
	renamed?: { kind: 'section' | 'entry'; id: string; idPath: string; nextId: string } | undefined
}

/** A change that was made: the text of the changed file, and of each other file it rewrote. */
export type InstructionRewrittenAcross = {
	status: 'rewritten'
	text: string
	others: InstructionFileText[]
	resealed?: InstructionResealed[]
	/** The named files that may be overrides of the changed file: they do not show which one applies above the other. */
	unclear?: string[]
}
type Rewritten = InstructionRewrittenAcross

/** Thrown inside this module when an override cannot follow, and answered as a refusal that names it. */
class NotFollowed extends Error {}

/** The answer of a change with each override of the changed file brought along, or a refusal that names one that cannot be. */
export function followOverrides<Answer extends { status: string }>(
	home: InstructionHome,
	others: readonly InstructionFileText[],
	answer: Answer | Rewritten,
	change: InstructionFollowed,
): Answer | Rewritten | InstructionBrokenOverride {
	if (answer.status !== 'rewritten') return answer
	const rewritten: Rewritten = { ...(answer as Rewritten), ...unclearOf(home) }
	if (home.overrides.length === 0) return rewritten
	const below = readInstruction(home.text, home.path)
	const after = readInstruction(normalizedText(rewritten.text), home.path)
	if (below === undefined || after === undefined) return rewritten
	const files = new Files(home, others, rewritten)
	for (const { path, text } of home.overrides) {
		const before = readInstruction(normalizedText(text), path)
		if (before === undefined) continue
		const said = standingOver(before, below, home.reference, change.moved)
		try {
			follow(files, path, below, after, change)
		} catch (error) {
			if (error instanceof NotFollowed) return { status: 'broken-override', path }
			throw error
		}
		const says = standingOver(files.read(path), after, home.reference)
		if (says.length !== said.length || says.some((line, index) => line !== said[index]))
			return { status: 'broken-override', path }
	}
	return files.answer()
}

/** The files that could not be told, as a field of an answer, left out when there are none. */
const unclearOf = ({ unclear }: InstructionHome) => (unclear.length === 0 ? {} : { unclear: [...unclear] })

/** The named files as the change leaves them, each once, the changed one first. */
class Files {
	private readonly texts: Map<string, InstructionFileText>
	private readonly before: Map<string, string>
	private readonly seals: { path: string; seal: string }[] = []

	constructor(
		private readonly home: InstructionHome,
		others: readonly InstructionFileText[],
		rewritten: Rewritten,
	) {
		const named = otherFiles(home, others)
		this.before = new Map(named.map(({ path, text }) => [path, text]))
		this.texts = new Map([
			[home.path, { path: home.path, text: rewritten.text }],
			...named.map(({ path, text }) => [path, { path, text }] as const),
		])
		this.take(rewritten)
	}

	read(path: string): ReadInstruction {
		const read = readInstruction(normalizedText(this.text(path)), path)
		if (read === undefined) throw new NotFollowed()
		return read
	}

	text(path: string): string {
		return this.texts.get(path)?.text ?? ''
	}

	/** Takes the next text of a file, given with `\n` line breaks, and keeps the ones the file has. */
	write(path: string, next: string): void {
		this.texts.set(path, { path, text: asWritten(this.text(path), next) })
	}

	/** The file at `path` as the one whose declarations change, among the others. */
	homeAt(path: string): { home: InstructionHome; others: InstructionFileText[]; read: ReadInstruction } {
		const read = this.read(path)
		const others = [...this.texts.values()].filter((one) => one.path !== path)
		const { fileOf, cites } = this.home
		return { home: instructionHome(path, read.model, others, fileOf, read.text, cites), others, read }
	}

	/** Takes what a change made, or stops when the change was refused. */
	take(changed: Rewritten | { status: string }, path = this.home.path): void {
		if (changed.status !== 'rewritten') throw new NotFollowed()
		const { text, others, resealed = [] } = changed as Rewritten
		this.texts.set(path, { path, text })
		for (const other of others) this.texts.set(other.path, other)
		for (const { path, line } of resealed) {
			const model = parseInstructionFile(this.text(path), path)
			const at = [...(model?.sections ?? []), ...(model?.entries ?? [])]
			const seal = at.find((one) => ('heading' in one ? one.range.startLine : one.line) === line)?.seal
			if (seal !== undefined) this.seals.push({ path, seal })
		}
	}

	answer(): Rewritten {
		const { path: homePath } = this.home
		const resealed = [...this.texts].flatMap(([path, { text }]) =>
			resealedIn(
				normalizedText(text),
				path,
				this.seals.flatMap((one) => (one.path === path ? [one.seal] : [])),
			),
		)
		return {
			status: 'rewritten',
			text: this.text(homePath),
			others: [...this.texts.values()].filter(({ path, text }) => path !== homePath && text !== this.before.get(path)),
			...(resealed.length === 0 ? {} : { resealed }),
			...unclearOf(this.home),
		}
	}
}

/** Changes one override as the file below was changed: its `over` values, its labels, and where its sections stand. */
function follow(
	files: Files,
	path: string,
	below: ReadInstruction,
	after: ReadInstruction,
	{ moved, renamed }: InstructionFollowed,
): void {
	followOvers(files, path, below, after, moved)
	const links = [...matchedSections(files.read(path).model, below.model)].flatMap(([own, of]): Link[] => {
		const [section, matched] = [files.read(path).model.sections[own], below.model.sections[of]]
		return section?.idPath === undefined || matched?.idPath === undefined
			? []
			: [{ own: section.idPath, below: moved(matched.idPath) }]
	})
	if (renamed !== undefined) followRename(files, path, below, renamed, links)
	followPlaces(files, path, after, links)
}

/** A section of an override, and the one it matches as the change leaves it, each by its id path. */
type Link = { own: string; below: string }

/** Writes each `over` again that matched the statement below, whose words the change then changed (rename-across-files R21). */
function followOvers(
	files: Files,
	path: string,
	below: ReadInstruction,
	after: ReadInstruction,
	moved: (idPath: string) => string,
): void {
	const override = files.read(path)
	const printAfter = new Map(after.model.entries?.map(({ idPath }, index) => [idPath, after.printOf(index)]))
	const nextOver = (over: string | undefined, index: number) => {
		const idPath = below.model.entries?.[index]?.idPath
		return over === undefined || over !== below.printOf(index) || idPath === undefined
			? over
			: printAfter.get(moved(idPath))
	}
	const next = new Map<InstructionModel | object, string | undefined>()
	const records: InstructionWrittenOver[] = []
	for (const { of, entry, section, removal } of placesOver(override, below)) {
		if (removal !== undefined) next.set(removal, nextOver(removal.over, of.index))
		const own = entry === undefined ? undefined : override.model.entries?.[entry]
		const over = own === undefined ? undefined : nextOver(own.over, of.index)
		if (own?.id !== undefined && over !== undefined && over !== own.over)
			records.push({ section, id: own.id, over, removes: false })
	}
	for (const [section, { removes = [] }] of override.model.sections.entries()) {
		const overs = removes.map((one) => ({ one, over: next.get(one) ?? one.over }))
		if (overs.every(({ one, over }) => over === one.over)) continue
		for (const { one, over } of overs)
			if (over !== undefined) records.push({ section, id: one.id, over, removes: true })
	}
	if (records.length > 0) files.write(path, normalizedText(writeWrittenOver(files.text(path), path, records)))
}

/** Gives the override's own label, or the `remove` of it, the new id. */
function followRename(
	files: Files,
	path: string,
	below: ReadInstruction,
	{ kind, id, idPath, nextId }: NonNullable<InstructionFollowed['renamed']>,
	links: Link[],
): void {
	const read = files.read(path)
	const isRenamed = (of: { kind: string; index: number }) =>
		of.kind === kind &&
		(of.kind === 'entry' ? below.model.entries : below.model.sections)?.[of.index]?.idPath === idPath
	const places = placesOver(read, below).filter(({ of }) => isRenamed(of))
	const spans = places.flatMap(({ removal }) => {
		if (removal === undefined) return []
		// A range writes its ends only, so no one id of it can be changed.
		if (removal.written === 'range' || !read.text.slice(removal.range.start, removal.range.end).endsWith(id))
			throw new NotFollowed()
		return [{ start: removal.range.end - id.length, end: removal.range.end, text: nextId }]
	})
	if (spans.length > 0) files.write(path, replaceSpans(read.text, spans))
	const labelled = places.find((one) => one.kind === 'replacement')
	const index = kind === 'entry' ? labelled?.entry : labelled?.section
	const { home, others, read: now } = files.homeAt(path)
	const own = index === undefined ? undefined : (kind === 'entry' ? now.model.entries : now.model.sections)?.[index]
	// A section can match by its heading alone, and its id is then another one.
	if (index === undefined || own?.idPath === undefined || own.id !== id) return
	const declaration: Declaration = { kind, index, id, idPath: own.idPath, range: own.range }
	const segment = isIdentifier(nextId) ? nextId : headingAnchor(nextId)
	const nextPath = `${own.idPath.slice(0, -id.length)}${segment}`
	files.take(
		changeDeclarations(files.text(path), home, others, {
			bare: 'renamed',
			resealEdit: everySeal,
			address: (use) => renamedAddress(use, own.idPath as string, segment as string),
			idPath: (use) => followed(use, own.idPath as string, nextPath) ?? use.idPath,
			edit: (source) => {
				const span = renamedDeclaration(source, path, declaration, nextId)
				return span === undefined ? { status: 'not-found' as const } : replaceSpans(source, [span])
			},
		}),
		path,
	)
	relink(links, own.idPath, nextPath)
}

/** Follows a section of the override to its new id path, with what is under it. */
function relink(links: Link[], from: string, to: string): void {
	for (const link of links) if (under(link.own, from)) link.own = `${to}${link.own.slice(from.length)}`
}

/** Moves each section of the override to the one that matches the place its counterpart below now has. */
function followPlaces(files: Files, path: string, after: ReadInstruction, links: Link[]): void {
	const aboveBelow = (idPath: string) => {
		const at = after.model.sections.findIndex((one) => one.idPath === idPath)
		if (at < 0) throw new NotFollowed()
		const above = parentOf(after.model, at)
		return above === undefined ? undefined : after.model.sections[above]?.idPath
	}
	for (const link of [...links]) {
		const wanted = aboveBelow(link.below)
		const model = files.read(path).model
		const at = parentOf(model, sectionAt(model, link.own))
		const from = at === undefined ? undefined : model.sections[at]?.idPath
		if (wanted === (from === undefined ? undefined : links.find(({ own }) => own === from)?.below)) continue
		const to = wanted === undefined ? undefined : headingFor(files, path, after, links, wanted, aboveBelow)
		moveSection(files, path, link.own, to, links)
		if (from !== undefined) dropEmptied(files, path, from)
	}
}

const sectionAt = ({ sections }: InstructionModel, idPath: string): number => {
	const at = sections.findIndex((one) => one.idPath === idPath)
	if (at < 0) throw new NotFollowed()
	return at
}

/** The override's section for one of the file below, whose heading is added when the override has none. */
function headingFor(
	files: Files,
	path: string,
	after: ReadInstruction,
	links: Link[],
	wanted: string,
	aboveBelow: (idPath: string) => string | undefined,
): string {
	const linked = links.find(({ below }) => below === wanted)
	if (linked !== undefined) return linked.own
	const above = aboveBelow(wanted)
	const parent = above === undefined ? undefined : headingFor(files, path, after, links, above, aboveBelow)
	const { heading, level } = after.model.sections[sectionAt(after.model, wanted)] as InstructionSection
	const { text, model } = files.read(path)
	const at = parent === undefined ? undefined : sectionAt(model, parent)
	const end =
		(at === undefined ? undefined : model.sections[subtreeEnd(model.sections, at)]?.range.start) ??
		sectionsEnd(text, model)
	const own = '#'.repeat(at === undefined ? level : (model.sections[at] as InstructionSection).level + 1)
	const [lead, rest] = [text.slice(0, end).trimEnd(), text.slice(end)]
	files.write(path, `${lead}\n\n${own} ${heading}\n${rest === '' ? '' : `\n${rest}`}`)
	const { sections } = files.read(path).model
	const added = sections.find(({ range }) => range.start === lead.length + 2)?.idPath
	if (added === undefined || sections.filter(({ idPath }) => idPath === added).length > 1) throw new NotFollowed()
	links.push({ own: added, below: wanted })
	return added
}

/** Moves one section of an override under another, or to the root, with every citation of what it holds. */
function moveSection(files: Files, path: string, from: string, parent: string | undefined, links: Link[]): void {
	const { home, others, read } = files.homeAt(path)
	const at = sectionAt(read.model, from)
	const under = parent === undefined ? undefined : sectionAt(read.model, parent)
	const own = from.slice(from.lastIndexOf('/') + 1)
	const to = parent === undefined ? own : `${parent}/${own}`
	files.take(
		changeDeclarations(files.text(path), home, others, {
			address: (use) => followed(use, from, to),
			idPath: (use) => followed(use, from, to) ?? use.idPath,
			once: true,
			resealEdit: (before, after) => sealsWithin(before, at, after, to),
			edit: (source) => {
				// A section at the end of the file has no blank line after it, which it needs where it goes, and the other way round.
				const placed = placeSection(`${source.trimEnd()}\n\n`, path, at, under)
				return typeof placed === 'string' ? `${placed.trimEnd()}\n` : placed
			},
		}),
		path,
	)
	relink(links, from, to)
}

/** Takes out a heading that a move left with nothing under it, and then the ones above it. One that is cited stays. */
function dropEmptied(files: Files, path: string, idPath: string): void {
	const { home, others, read } = files.homeAt(path)
	const at = read.model.sections.findIndex((one) => one.idPath === idPath)
	const section = read.model.sections[at]
	if (section === undefined || read.bodies[at] !== '' || subtreeEnd(read.model.sections, at) > at + 1) return
	const isCited = [{ path, text: read.text }, ...otherFiles(home, others)].some((file) => {
		const model = parseInstructionFile(file.text, file.path)
		return model !== undefined && usesOf(normalizedText(file.text), model, home).some((use) => use.idPath === idPath)
	})
	if (isCited) return
	const [before, rest] = [read.text.slice(0, section.range.start), read.text.slice(section.range.end)]
	const above = parentOf(read.model, at)
	const next = above === undefined ? undefined : read.model.sections[above]?.idPath
	files.write(path, rest === '' ? `${before.trimEnd()}\n` : `${before}${rest}`)
	if (next !== undefined) dropEmptied(files, path, next)
}

/** Everything a section holds, itself included, each by its id path. */
function heldUnder({ sections, entries = [] }: InstructionModel, index: number): string[] {
	const end = subtreeEnd(sections, index)
	const isIn = (at: number | undefined) => at !== undefined && at >= index && at < end
	return [
		...sections.flatMap(({ idPath, heading }, at) => (isIn(at) ? [idPath ?? heading] : [])),
		...entries.flatMap(({ section, idPath }) => (isIn(section) && idPath !== undefined ? [idPath] : [])),
	]
}

/**
 * All an override says of the file below, as one line for each thing it says, so that two states of both files can be
 * compared. `moved` gives a declaration of the file below the id path it is told by.
 */
function standingOver(
	override: ReadInstruction,
	below: ReadInstruction,
	cited: string | undefined,
	moved: (idPath: string) => string = (idPath) => idPath,
): string[] {
	const { model, bodies } = override
	const said: string[] = []
	const all = (index: number) => heldUnder(below.model, index).map(moved).sort().join(', ')
	for (const { relation, reference, id } of model.edges) {
		if (relation !== 'extends' || id === undefined || reference === undefined || reference !== cited) continue
		const match = matchAddress(below.model, id)
		said.push(match.status === 'found' && match.kind === 'section' ? `takes ${all(match.index)}` : 'takes nothing')
	}
	const matched = matchedSections(model, below.model)
	const places = placesOver(override, below)
	const pathOf = ({ kind, index }: { kind: 'section' | 'entry'; index: number }) => {
		const one = kind === 'section' ? below.model.sections[index] : below.model.entries?.[index]
		return one?.idPath === undefined ? '?' : moved(one.idPath)
	}
	const nameOf = (section: number | undefined) => {
		if (section === undefined) return 'the start'
		const index = matched.get(section)
		return index === undefined ? 'a section of its own' : pathOf({ kind: 'section', index })
	}
	for (const [index, { removes = [] }] of model.sections.entries()) {
		const under = matched.get(index)
		const mode = modeOf(override, index)
		if (under === undefined) said.push(`adds a section in ${nameOf(parentOf(model, index))}`)
		else if (mode === 'replace' || mode === 'remove') said.push(`${mode}s ${all(under)}`)
		else if (bodies[index]) said.push(`says something in ${nameOf(index)}`)
		for (const removal of removes) {
			const place = places.find((one) => one.removal === removal)
			said.push(place === undefined ? 'removes nothing' : `removes ${pathOf(place.of)}`)
		}
	}
	for (const [index, { section }] of (model.entries ?? []).entries()) {
		const place = places.find(({ entry }) => entry === index)
		said.push(place === undefined ? `adds a statement in ${nameOf(section)}` : `replaces ${pathOf(place.of)}`)
	}
	return said.sort()
}
