import { withoutKey } from '../instruction-language/annotations.js'
import { declarationFinder } from '../instruction-language/declaration.js'
import { boldIdentifierPattern } from '../instruction-language/identifier.js'
import type { InstructionEdge, InstructionModel, InstructionRange } from '../instruction-language/instruction-model.js'
import { languageVersion } from '../instruction-language/language-version.js'
import { commentMetadata } from '../instruction-language/merge-declarations.js'
import { type InstructionLayoutComment, readInstructionLayout } from '../instruction-language/parse-instruction-file.js'
import { targetMembers } from '../instruction-language/parse-target.js'
import type { WarnFn } from './reference-codes.js'
import type { ReferenceLayer } from './reference-layers.js'
import type { RemovedStatement, SectionOverride } from './reference-statements.js'

/*
 * A citation names a declaration of a file, and the guide an agent gets is made of several (statement-override R263 to
 * R266, R282). So each file's citations are held apart while the files are laid over each other, and each is written
 * once the guide is known: as an address of the guide when that has what it names, and as its author wrote it otherwise.
 */

/** A file whose citations are read: a layer's, or a project section's. */
export type CitingFile = {
	label: string
	layer?: ReferenceLayer | undefined
	/** `<plugin>/<name>`, or `default/<name>`, that another file cites it by; a tier's or a project section's has none. */
	reference?: string | undefined
	/** Its text as written, without its front matter. */
	body: string
	metadata: Record<string, unknown>
	model: InstructionModel
	/** A project section, which is read apart from the main document, with its own short keys. */
	apart?: boolean
}

type Citation = {
	raw: string
	by: CitingFile
	/** The short key it is written with, and what the file declares that key to stand for. */
	key?: string
	standsFor?: string
	/** The reference it names, when it names one; a citation of the file's own text has neither this nor a key. */
	reference?: string
	/** The addresses it names, more than one for a group; none for a citation of the whole file. */
	addresses: string[]
}

/** An override's text ready to be laid over another, and what it says of the sections below by the line of its heading, from 0. */
export type PreparedText = {
	body: string
	metadata: Record<string, unknown>
	overrides: ReadonlyMap<number, SectionOverride>
	/** The index of each section in the model of the text, by the same lines. */
	sections: ReadonlyMap<number, number>
}

/** The line key of the text before the first heading in `PreparedText.overrides`. */
export const beforeHeadings = -1

const tokenPattern = /\uE000(\d+)\uE001/g
const overrideKeys = ['extends', 'remove', 'over']

const isMap = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

/** The declared keys a file keeps to itself: those of a file it lists in `ail.extends` (instruction-model/imports R11). */
const privateKeys = (model: InstructionModel) =>
	new Set(model.edges.flatMap(({ relation, key }) => (relation === 'extends' && key !== undefined ? [key] : [])))

/** What a target stands for without its address. */
const fileOf = (target: string) => target.replace(/#.*$/s, '')

/** Holds the citations of the files a guide is made of, and writes them once the guide is known. */
export class Citations {
	readonly #held: Citation[] = []

	get isEmpty(): boolean {
		return this.#held.length === 0
	}

	/** What each short key of the guide stands for: the highest layer's declaration that is not private to it. */
	readonly #keys = new Map<string, { standsFor: string; reference?: string }>()

	/**
	 * A file's text with its citations held and its `extends`, `remove`, and `over` taken out (statement-override R256).
	 * Files are given bottom first. `cut` is the text of only the sections a step takes, whose short keys are the file's.
	 */
	prepare(file: CitingFile, cut?: string): PreparedText {
		const inner = isMap(file.metadata['metadata']) ? file.metadata['metadata'] : {}
		const own = 'ail' in inner ? file.metadata : { metadata: { ail: languageVersion, ...commentMetadata(file.body) } }
		const read = cut === undefined ? undefined : readInstructionLayout(cut, 'reference.md', own)
		const model = read?.model ?? file.model
		const kept = privateKeys(file.model)
		for (const { key, target, reference } of file.model.declarations ?? [])
			if (key !== undefined && !kept.has(key) && !file.apart)
				this.#keys.set(key, { standsFor: target, ...(reference === undefined ? {} : { reference }) })
		const held = this.#hold(cut ?? file.body, model, file)
		const front = cut === undefined ? file.metadata : own
		const stripped = withoutOverrideKeys(held, front, kept, model)
		const metadata = isMap(file.metadata['metadata'])
			? { ...file.metadata, metadata: this.#holdFront(inner, file, kept) }
			: file.metadata
		return { ...stripped, metadata }
	}

	/** The text with each citation as its author wrote it. */
	restore(text: string): string {
		return text.includes('\uE000') ? text.replace(tokenPattern, (_, at) => (this.#held[at] as Citation).raw) : text
	}

	#token(citation: Citation): string {
		this.#held.push(citation)
		return `\uE000${this.#held.length - 1}\uE001`
	}

	#hold(body: string, model: InstructionModel, by: CitingFile): string {
		const spans = new Map<number, { end: number; citation: Citation }>()
		for (const edge of [...model.edges, ...(model.mentions ?? [])]) {
			if (edge.relation !== undefined || edge.range === undefined || !isCitation(edge)) continue
			const raw = edge.group ?? edge.target
			const start = startOf(body, edge, raw)
			if (start === undefined || spans.has(start)) continue
			spans.set(start, { end: start + raw.length, citation: citationOf(edge, raw, by) })
		}
		return [...spans]
			.sort(([a], [b]) => b - a)
			.reduce(
				(text, [start, { end, citation }]) =>
					text.slice(0, start) +
					this.#token(citation) +
					'\n'.repeat(citation.raw.split('\n').length - 1) +
					text.slice(end),
				body,
			)
	}

	/** The `metadata` map with the citations of `ail.depends` held, and without the list and the file's private keys. */
	#holdFront(inner: Record<string, unknown>, by: CitingFile, kept: ReadonlySet<string>): Record<string, unknown> {
		const hold = (item: unknown) => {
			if (typeof item !== 'string') return item
			const edges = by.model.edges.filter((edge) => edge.relation === undefined && (edge.group ?? edge.target) === item)
			const [edge] = edges
			return edge && isCitation(edge) ? this.#token(citationOf(edge, item, by)) : item
		}
		return Object.fromEntries(
			Object.entries(inner).flatMap(([key, value]) => {
				const declared = /^ail\.(?:imports|implements)\.(.+)$/.exec(key)?.[1]
				if (key === 'ail.extends' || (declared !== undefined && kept.has(declared))) return []
				if (key !== 'ail.depends') return [[key, value]]
				if (Array.isArray(value)) return [[key, value.map(hold)]]
				if (typeof value !== 'string') return [[key, value]]
				return [[key, value.replace(/[^\s,{}]+(?:\{[^}]*\})?/g, (item) => hold(item) as string)]]
			}),
		)
	}

	/**
	 * A text with each citation it holds written for the agent, as an address of the guide where that has what it names.
	 */
	settle(
		text: string,
		metadata: Record<string, unknown>,
		guide: GuideText,
		warnAt: (where: string) => WarnFn,
	): Settled {
		const writes = new Map<number, string>()
		const written = (_: string, at: string) => {
			const index = Number(at)
			const made = writes.get(index) ?? this.#write(this.#held[index] as Citation, guide, warnAt)
			writes.set(index, made)
			return made
		}
		const all = (value: string) => value.replace(tokenPattern, written)
		const settled = all(text)
		const inner = metadata['metadata']
		const depends = isMap(inner) ? inner['ail.depends'] : undefined
		const front =
			isMap(inner) && depends !== undefined
				? {
						...metadata,
						metadata: {
							...inner,
							'ail.depends': Array.isArray(depends)
								? depends.map((one) => (typeof one === 'string' ? all(one) : one))
								: typeof depends === 'string'
									? all(depends)
									: depends,
						},
					}
				: metadata
		return { text: this.#sealed(settled, this.restore(text), front), metadata: front }
	}

	/** A citation as the guide holds it; as its author wrote it, with a warning, when it names no single place there. */
	#write(citation: Citation, guide: GuideText, warnAt: (where: string) => WarnFn): string {
		const { raw, by, key, addresses } = citation
		const isPrivate = key !== undefined && privateKeys(by.model).has(key)
		const shared = key !== undefined && !isPrivate && !by.apart ? this.#keys.get(key) : undefined
		const standsFor = shared
			? shared.standsFor + raw.slice(raw.indexOf('#') === -1 ? raw.length : raw.indexOf('#'))
			: citation.standsFor
		const reference = shared ? shared.reference : citation.reference
		const isOwn = key === undefined && reference === undefined
		const files = isOwn ? [by] : guide.files.filter((file) => file.reference === reference)
		if (!isOwn && (reference === undefined || files.length === 0)) {
			const { keys } = guide.beside?.text ?? guide
			if (key === undefined || (by.apart ? !isPrivate : shared && keys.get(key) === shared.standsFor)) return raw
			return standsFor ?? raw
		}
		if (addresses.length === 0) return isOwn ? raw : `ref:${guide.name}`
		const warn = warnAt(by.label)
		// A project section's own citation is of its own text first, and any other one of the main document.
		const views = guide.beside ? [guide, guide.beside.text] : [guide]
		if (isOwn && guide.beside?.file === by) views.reverse()
		const places: string[] = []
		for (const address of addresses) {
			const path = pathIn(files, address, guide)
			const [seen] = views.flatMap((view) => {
				const found = path === undefined ? view.find(address) : view.at(path)
				return found.status === 'none' ? [] : [{ view, found }]
			})
			if (seen?.found.status === 'found') {
				const { view, found } = seen
				places.push(isOwn && view.names(address, found.path) ? address : view.shortest(found.path))
				continue
			}
			const at = addresses.length > 1 ? `\`${address}\` of \`${raw}\`` : `\`${raw}\``
			const removal = seen === undefined ? guide.removalOf(path ?? address) : undefined
			if (removal)
				warn(
					'citation-removed',
					`it cites ${at}, which ${removal.by} removes; the citation is left as it was written`,
					{
						layer: by.layer,
						removedBy: removal.layer,
					},
				)
			else
				warn(
					'citation-unresolved',
					`it cites ${at}, which names ${seen === undefined ? 'nothing' : 'more than one place'} in the guide; the citation is left as it was written`,
					{ layer: by.layer },
				)
			return raw
		}
		if (places.every((place, at) => place === addresses[at])) return raw.slice(raw.indexOf('#'))
		const [only] = places
		return places.length === 1 ? `#${only}` : `#{${places.join(', ')}}`
	}

	/**
	 * The settled text with each seal made valid again that is valid over the text as its author wrote it, so only a
	 * citation written in it for the guide changed what it covers (statement-override R282).
	 */
	#sealed(settled: string, restored: string, metadata: Record<string, unknown>): string {
		if (settled === restored || !settled.includes('seal')) return settled
		const read = (text: string) => {
			const model =
				readInstructionLayout(text, 'reference.md', metadata)?.model ??
				readInstructionLayout(text, 'reference.md', { metadata: { ail: languageVersion } })?.model
			return [...(model?.sections ?? []), ...(model?.entries ?? [])]
		}
		const before = read(restored)
		const after = read(settled)
		if (before.length !== after.length) return settled
		const puts: { range: InstructionRange; value: string }[] = []
		for (const [at, one] of after.entries()) {
			const was = before[at]
			const range = one.sealRanges?.valueRange
			if (!range || one.covered === undefined || one.seal === one.covered) continue
			if (was?.seal !== undefined && was.seal === was.covered) puts.push({ range, value: one.covered })
		}
		return puts
			.sort((a, b) => b.range.start - a.range.start)
			.reduce((text, { range, value }) => text.slice(0, range.start) + value + text.slice(range.end), settled)
	}
}

export type Settled = { text: string; metadata: Record<string, unknown> }

/** Whether a target may name a file the guide is made of, or is written with a short key the guide may not have. */
const isCitation = ({ target, key, reference }: InstructionEdge) =>
	key !== undefined || reference !== undefined || target.startsWith('#')

function citationOf(edge: InstructionEdge, raw: string, by: CitingFile): Citation {
	const at = raw.indexOf('#')
	const { key, reference, standsFor } = edge
	return {
		raw,
		by,
		...(key === undefined ? {} : { key }),
		...(reference === undefined ? {} : { reference }),
		...(standsFor === undefined ? {} : { standsFor: fileOf(standsFor) + (at === -1 ? '' : raw.slice(at)) }),
		addresses: at === -1 ? [] : targetMembers(raw).map(({ target }) => target.slice(target.indexOf('#') + 1)),
	}
}

/** Where the whole target of an edge is written: a member of a group is found from where the group writes it. */
function startOf(body: string, edge: InstructionEdge, raw: string): number | undefined {
	const at = (edge.range as InstructionRange).start
	return (edge.group === undefined ? [0] : targetMembers(raw).map(({ start }) => start))
		.map((offset) => at - offset)
		.find((start) => body.startsWith(raw, start))
}

/** By model, which nothing changes once it is read. */
const finders = new WeakMap<InstructionModel, ReturnType<typeof declarationFinder>>()

/** Finds the declarations of a file, whose model is read once and held against each citation. */
function finderOf(model: InstructionModel): ReturnType<typeof declarationFinder> {
	const finder = finders.get(model) ?? declarationFinder(model)
	finders.set(model, finder)
	return finder
}

/** The full id path of what an address names in the cited file, else in the nearest file below it in the guide. */
function pathIn(files: readonly CitingFile[], address: string, { files: all }: GuideText): string | undefined {
	const from = Math.max(...files.map((file) => all.indexOf(file)))
	for (const file of [...files, ...all.slice(0, Math.max(0, from)).reverse()]) {
		const found = finderOf(file.model)(address)
		if (found.status === 'found') return found.idPath
	}
	return undefined
}

type Place = { status: 'found'; path: string } | { status: 'none' | 'several' }

/** The guide a citation is written for. */
export type GuideText = {
	/** The name of the reference. */
	name: string
	files: readonly CitingFile[]
	/** What each short key the guide declares stands for. */
	keys: ReadonlyMap<string, string>
	/** The one place a full id path names. */
	at: (path: string) => Place
	/** The one place an address names. */
	find: (address: string) => Place
	/** Whether an address names the place of this path, and no other. */
	names: (address: string, path: string) => boolean
	shortest: (path: string) => string
	removalOf: (path: string) => { by: string; layer?: ReferenceLayer | undefined } | undefined
	/** A project section's text, when it is that one whose citations are written. */
	beside?: { file: CitingFile; text: GuideText }
}

/** Reads a text an agent gets for what a citation can name in it; `files` are those it was built from, bottom first. */
export function guideText(
	name: string,
	files: readonly CitingFile[],
	{ text, metadata }: Settled,
	removed: readonly (RemovedStatement & { layer?: ReferenceLayer | undefined })[],
): GuideText {
	const model =
		readInstructionLayout(text, 'reference.md', metadata)?.model ??
		readInstructionLayout(text, 'reference.md', { metadata: { ail: languageVersion } })?.model
	const twice = model ? repeatedIn(text, model) : new Set<string>()
	const found = (address: string, isPath: boolean): Place => {
		const one = model ? finderOf(model)(address) : undefined
		if (one?.status === 'ambiguous') return { status: 'several' }
		if (one?.status !== 'found' || (isPath && one.idPath !== address)) return { status: 'none' }
		return twice.has(one.idPath) ? { status: 'several' } : { status: 'found', path: one.idPath }
	}
	const names = (address: string, path: string) => {
		const one = found(address, false)
		return one.status === 'found' && one.path === path
	}
	return {
		name,
		files,
		keys: new Map(
			(model?.declarations ?? []).flatMap(({ key, target }) => (key === undefined ? [] : [[key, target] as const])),
		),
		at: (path) => found(path, true),
		find: (address) => found(address, false),
		names,
		shortest: (path) => {
			const parts = path.split('/')
			return parts.map((_, at) => parts.slice(parts.length - 1 - at).join('/')).find((one) => names(one, path)) ?? path
		},
		removalOf: (path) => {
			const parts = path.split('/')
			const id = parts.pop()
			const section = parts.at(-1)
			const same = removed.filter((one) => one.id === id)
			return same.filter((one) => section === undefined || sectionIdOf(one.path) === section).at(-1)
		},
	}
}

/** The id of the last section of a heading path: the bold ID its heading leads with, or its anchor. */
function sectionIdOf(path: string): string | undefined {
	const heading = path.split(' > ').at(-1) ?? ''
	const model = readInstructionLayout(`# ${heading}\n`, 'heading.md', { metadata: { ail: languageVersion } })?.model
	return model?.sections[0]?.id
}

/** The id paths a text declares more than once, whose second statement the model gives no id. */
function repeatedIn(text: string, model: InstructionModel): Set<string> {
	const paths = (model.entries ?? []).flatMap(({ id, section, range }) => {
		const own = text.slice(range.start, range.end).replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/, '')
		const label = id ?? boldIdentifierPattern.exec(own.trimStart())?.[1]
		const above = section === undefined ? undefined : model.sections[section]?.idPath
		return label === undefined ? [] : [above === undefined ? label : `${above}/${label}`]
	})
	return new Set(paths.filter((path, at) => paths.indexOf(path) !== at))
}

/** The text without the keys that say how a file is laid over another, and what those keys said, by section. */
function withoutOverrideKeys(
	held: string,
	front: Record<string, unknown>,
	kept: ReadonlySet<string>,
	model: InstructionModel,
): Omit<PreparedText, 'metadata'> {
	const read = readInstructionLayout(held, 'reference.md', front)
	const lines = held.split('\n')
	/** The lines the body lost, before the line it is asked for. */
	const lost: { line: number; count: number }[] = []
	const drop = (comment: InstructionLayoutComment) => {
		const keys = [
			...overrideKeys,
			...(comment.annotation?.version === undefined
				? []
				: [...kept].flatMap((key) => [`imports.${key}`, `implements.${key}`])),
		].filter((key) => comment.annotation?.keys.some((one) => one.key === key))
		if (!keys.length) return
		let text = comment.text
		for (const key of keys)
			for (let next = withoutKey(text, key); next !== text; next = withoutKey(text, key)) {
				text = next
				if (!text) break
			}
		const whole = lines.slice(comment.start, comment.end + 1).join('\n')
		const written = whole.replace(comment.text, () => text)
		if (written.trim()) {
			const next = written.split('\n')
			lines.splice(comment.start, comment.end - comment.start + 1, ...next)
			lost.push({ line: comment.end, count: comment.end - comment.start + 1 - next.length })
			return
		}
		const blankAround = !lines[comment.start - 1]?.trim() && lines[comment.end + 1]?.trim() === ''
		const count = comment.end - comment.start + 1 + (blankAround ? 1 : 0)
		lines.splice(comment.start, count)
		lost.push({ line: comment.end, count })
	}
	for (const comment of [...(read?.layout.comments ?? [])].sort((a, b) => b.start - a.start)) drop(comment)

	const lineOf = (section: number | undefined) => {
		if (section === undefined) return beforeHeadings
		const line = (model.sections[section]?.range.startLine ?? 1) - 1
		return line - lost.filter((one) => one.line < line).reduce((sum, { count }) => sum + count, 0)
	}
	const overrides = new Map<number, SectionOverride>()
	const at = (section: number | undefined) => {
		const line = lineOf(section)
		return { line, own: overrides.get(line) ?? { removes: [], overs: [] } }
	}
	for (const [index, { removes }] of model.sections.entries())
		if (removes) {
			const { line, own } = at(index)
			overrides.set(line, { ...own, removes: removes.map(({ id, over }) => ({ id, ...(over ? { over } : {}) })) })
		}
	for (const { id, over, section } of model.entries ?? [])
		if (id !== undefined && over !== undefined) {
			const { line, own } = at(section)
			overrides.set(line, { ...own, overs: [...own.overs, { id, over }] })
		}
	const sections = new Map(model.sections.map((_, index) => [lineOf(index), index]))
	return { body: lines.join('\n'), overrides, sections }
}
