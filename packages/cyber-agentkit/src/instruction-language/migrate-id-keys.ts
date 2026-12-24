import { type Annotation, type AnnotationKey, renderAnnotation } from './annotations.js'
import { isIdentifier } from './identifier.js'
import { type InstructionLayoutComment, readInstructionLayout } from './parse-instruction-file.js'
import { splitNamespace } from './section-address.js'

/** A replacement of the characters `start` to `end` of one line. */
type LineEdit = { line: number; start: number; end: number; text: string }

/** An `#address` another file may write that names nothing after a migration, and what names it now, if anything. */
export type RenamedAddress = { line: number; from: string; to: string | undefined }

/** What one section was named by the key `id`, and what names it now. */
type Former = { section: number; path: string[]; chain: number[] }

/**
 * Takes the key `id`, which the language no longer reads, out of a file and keeps what named its sections and entries
 * naming them: a plugin's `<plugin>:<id>` becomes its claim, an Identifier becomes a bold ID, and an address of the file
 * that used an id which was not the heading's anchor is rewritten to the anchor. A file that names another by a former
 * id is not rewritten. Takes and answers text whose line breaks are `\n`. Answers `undefined` when a paragraph's id is
 * named and is no Identifier, so nothing can take its place.
 */
export function migrateIdKeys(source: string, path: string): { text: string; renamed: RenamedAddress[] } | undefined {
	const read = readInstructionLayout(source, path)
	if (!read) return { text: source, renamed: [] }
	const { model, layout } = read
	const idOf = (comment: InstructionLayoutComment) => comment.annotation?.keys.find(({ key }) => key === 'id')?.items[0]
	const holding = layout.comments.filter((comment) => idOf(comment) !== undefined && comment.target)
	if (holding.length === 0) return { text: source, renamed: [] }

	const parentOf = (index: number) => {
		const level = model.sections[index]?.level ?? 1
		for (let i = index - 1; i >= 0; i--) if ((model.sections[i]?.level ?? level) < level) return i
		return undefined
	}
	const ancestry = (index: number) => {
		const chain: number[] = []
		for (let at: number | undefined = index; at !== undefined; at = parentOf(at)) chain.unshift(at)
		return chain
	}
	const written = new Map<number, string>()
	for (const comment of holding)
		if (comment.target?.kind === 'section') written.set(comment.target.section, idOf(comment) as string)

	const edits: LineEdit[] = []
	const insert = (line: number, at: number, text: string) => edits.push({ line, start: at, end: at, text })
	const claims = new Map<number, string>()
	const labelled = new Set<number>()
	const formers: Former[] = []
	// Outermost first, so a claim is known before the sections under it are read.
	for (const [section, value] of [...written].sort((a, b) => a[0] - b[0])) {
		const { namespace, rest } = splitNamespace(value)
		const anchor = model.sections[section]?.id
		const chain = ancestry(section).filter((one) => written.has(one))
		formers.push({
			section,
			chain,
			path: chain.map((one) => splitNamespace(written.get(one) as string).rest),
		})
		const above = ancestry(section)
			.map((one) => claims.get(one))
			.filter((one) => one !== undefined)
			.at(-1)
		if (namespace !== undefined) claims.set(section, value)
		else if (above !== undefined) {
			if (rest !== anchor) claims.set(section, `${above}/${rest}`)
		} else if (rest !== anchor && isIdentifier(rest)) {
			const heading = layout.headings[section]
			const at = /^ {0,3}(?:#{1,6}[ \t]+)?/.exec(layout.lines[heading?.line ?? 0] ?? '')
			if (heading && at) insert(heading.line, at[0].length, `**${rest}** `)
			labelled.add(section)
		}
	}
	const newId = (section: number) => {
		if (labelled.has(section)) return splitNamespace(written.get(section) as string).rest
		return model.sections[section]?.id ?? ''
	}

	const renamedOutside: RenamedAddress[] = []
	for (const [section, value] of written) {
		const { namespace, rest } = splitNamespace(value)
		// A claim keeps the address `plugin:id`.
		if (namespace !== undefined || claims.has(section)) continue
		if (rest !== newId(section))
			renamedOutside.push({ line: (layout.headings[section]?.line ?? 0) + 1, from: rest, to: newId(section) })
	}
	/** The address that names now what `address` named by ids, or `address` when it did not go through one. */
	const renamed = (address: string) => {
		const { namespace, rest } = splitNamespace(address)
		const ids = rest.split('/')
		const hits = formers.flatMap((former) => {
			const claimed = namespace === undefined ? undefined : written.get(former.chain[0] as number)
			if (namespace !== undefined && splitNamespace(claimed ?? '').namespace !== namespace) return []
			// An address ends at the section, or goes on to an entry in it.
			for (const tail of [0, 1]) {
				const head = ids.slice(0, ids.length - tail)
				const named = former.path.slice(former.path.length - head.length)
				if (head.length > 0 && head.length <= former.path.length && named.join('/') === head.join('/'))
					return [{ former, length: head.length, rest: ids.slice(head.length) }]
			}
			return []
		})
		const [hit] = hits.sort((a, b) => b.length - a.length)
		if (!hit || hits.filter((one) => one.length === hit.length).length > 1) return address
		const { former } = hit
		if (claims.has(former.section)) return address
		const from = former.chain[former.chain.length - hit.length] as number
		const full = ancestry(former.section)
		const now = [...full.slice(full.indexOf(from)).map(newId), ...hit.rest].join('/')
		return now === rest ? address : namespace === undefined ? now : `${namespace}:${now}`
	}
	const named = new Set(
		[...model.edges, ...(model.mentions ?? [])]
			.filter((one) => one.reference === undefined && one.path === model.path && one.id !== undefined)
			.map((one) => one.id as string),
	)
	const retargeted = (target: string) => {
		const at = target.indexOf('#')
		return at < 0 || !named.has(target.slice(at + 1))
			? target
			: `${target.slice(0, at + 1)}${renamed(target.slice(at + 1))}`
	}

	// Paragraphs take their id as a bold ID; a list item's `id` had no effect.
	for (const comment of holding) {
		if (comment.target?.kind !== 'entry') continue
		const entry = model.entries?.[comment.target.entry]
		const value = idOf(comment) as string
		if (entry?.kind !== 'paragraph' || entry.id !== undefined) continue
		if (isIdentifier(value)) insert(entry.line - 1, 0, `**${value}** `)
		else if ([...named].some((address) => address === value || address.endsWith(`/${value}`))) return undefined
		else renamedOutside.push({ line: entry.line, from: value, to: undefined })
	}

	const lines = [...layout.lines]
	const replaced = new Set<number>()
	for (const comment of layout.comments) {
		const annotation = comment.annotation
		if (!annotation) continue
		const keys = annotation.keys.flatMap((key): AnnotationKey[] => {
			if (key.key === 'depends') return [{ key: key.key, items: key.items.map(retargeted) }]
			if (key.key !== 'id' || !comment.target || comment.target.kind === 'file') return [key]
			const claim = comment.target.kind === 'section' ? claims.get(comment.target.section) : undefined
			return claim === undefined ? [] : [{ key: 'plugin', items: [claim] }]
		})
		if (JSON.stringify(keys) === JSON.stringify(annotation.keys)) continue
		const next: Annotation = { ...annotation, keys }
		const indent = /^\s*/.exec(layout.lines[comment.start] as string)?.[0] ?? ''
		const kept = keys.length > 0 || next.version !== undefined
		const trailing = comment.trailing === undefined ? '' : ` ${comment.trailing}`
		lines[comment.start] = kept ? `${indent}${renderAnnotation([next])}${trailing}` : trailing.trim()
		for (let line = comment.start; line <= comment.end; line++) {
			if (line > comment.start || !kept) replaced.add(line)
		}
	}
	for (const mention of [...(model.mentions ?? [])].sort((a, b) => b.range.start - a.range.start)) {
		const next = mention.reference === undefined && mention.path === model.path ? retargeted(mention.target) : undefined
		if (next === undefined || next === mention.target || mention.group !== undefined) continue
		const line = mention.range.startLine - 1
		const before = layout.lines.slice(0, line).reduce((at, one) => at + one.length + 1, 0)
		edits.push({ line, start: mention.range.start - before, end: mention.range.end - before, text: next })
	}
	for (const edit of edits.sort((a, b) => b.line - a.line || b.start - a.start)) {
		const line = lines[edit.line] as string
		lines[edit.line] = `${line.slice(0, edit.start)}${edit.text}${line.slice(edit.end)}`
	}
	// The file's own edges in front matter.
	const front = lines
		.slice(0, layout.body)
		.map((line) =>
			/^\s+ail\.depends\s*:/.test(line)
				? [...named].reduce((next, address) => next.replace(`#${address}`, `#${renamed(address)}`), line)
				: line,
		)
	// A comment that goes from between two blank lines takes one of them with it.
	for (const line of [...replaced]) {
		let first = line
		while (replaced.has(first - 1)) first--
		const before = first === 0 || lines[first - 1]?.trim() === ''
		if (before && !replaced.has(line + 1) && lines[line + 1]?.trim() === '') replaced.add(line + 1)
	}
	return {
		text: [...front, ...lines.slice(layout.body)].filter((_, line) => !replaced.has(line)).join('\n'),
		renamed: renamedOutside.sort((a, b) => a.line - b.line),
	}
}
